import type { ResponseRepository, ResponseSubmissionContext } from '@medar/types';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthenticationService } from '../src/authentication/authentication.service';
import { CsrfGuard } from '../src/authentication/csrf.guard';
import { configureApiApplication } from '../src/bootstrap';
import { RESPONSE_REPOSITORY } from '../src/database/database.constants';
import { PublicClientService } from '../src/responses/public-client.service';
import { ResponseController } from '../src/responses/response.controller';
import { ResponseService } from '../src/responses/response.service';

import { apiTestEnvironment } from './api-test-environment';

const source = 'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const version = '55555555-5555-4555-8555-555555555555';
const context: ResponseSubmissionContext = {
  bindingId: crypto.randomUUID(),
  sourceId: crypto.randomUUID(),
  surveyVersionId: crypto.randomUUID(),
  surveyVersionReference: version,
  questions: [
    {
      code: 'rating',
      id: crypto.randomUUID(),
      options: [],
      ratingValues: [1, 2, 3, 4, 5],
      required: true,
      type: 'RATING',
    },
  ],
};
const validBody = {
  answers: [{ questionCode: 'rating', ratingValue: 5, type: 'RATING' }],
  locale: 'en',
  surveyVersionReference: version,
};

describe('public response HTTP API', () => {
  let application: NestExpressApplication;
  let persistResponse: ReturnType<typeof vi.fn<ResponseRepository['persistResponse']>>;
  let repository: ResponseRepository;
  beforeEach(async () => {
    persistResponse = vi.fn(() =>
      Promise.resolve({
        cooldownExpiresAt: new Date('2026-08-07T08:15:00Z'),
        outcome: 'CREATED' as const,
        publicReference: crypto.randomUUID(),
        receivedAt: new Date('2026-08-07T08:00:00Z'),
      }),
    );
    repository = {
      findSubmissionAvailability: vi.fn(() => Promise.resolve({ status: 'AVAILABLE' as const })),
      findSubmissionContext: vi.fn(() => Promise.resolve(context)),
      persistResponse,
      findEvaluation: vi.fn(() => Promise.resolve(undefined)),
      listEvaluations: vi.fn(() => Promise.resolve({ items: [] })),
    };
    const module = await Test.createTestingModule({
      controllers: [ResponseController],
      providers: [
        ResponseService,
        PublicClientService,
        { provide: RESPONSE_REPOSITORY, useValue: repository },
        { provide: ConfigService, useValue: new ConfigService(apiTestEnvironment) },
      ],
    }).compile();
    application = module.createNestApplication<NestExpressApplication>();
    application.useGlobalGuards(
      new CsrfGuard(
        {
          auditCsrfRejected: vi.fn(() => Promise.resolve()),
          validateCsrfToken: vi.fn(() => false),
        } as unknown as AuthenticationService,
        module.get(Reflector),
      ),
    );
    configureApiApplication(application, apiTestEnvironment);
    await application.init();
  });
  afterEach(async () => application.close());

  it('accepts an anonymous JSON request and exposes no internal identifiers', async () => {
    const response = await request(application.getHttpServer())
      .post(`/api/v1/public/survey-sources/${source}/responses`)
      .set('content-type', 'application/json')
      .set('idempotency-key', crypto.randomUUID())
      .send(validBody)
      .expect(201);
    expect(response.body).toMatchObject({ data: { status: 'ACCEPTED' } });
    expect(JSON.stringify(response.body)).not.toMatch(/bindingId|sourceId|surveyVersionId/u);
    expect(response.headers['set-cookie']?.[0]).toContain('m_pc=');
    expect(response.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect(response.headers['set-cookie']?.[0]).toContain('SameSite=Lax');
    expect(response.headers['set-cookie']?.[0]).toContain('Path=/api/v1/public/survey-sources');
  });
  it('rejects missing idempotency, wrong content type, and unknown fields', async () => {
    await request(application.getHttpServer())
      .post(`/api/v1/public/survey-sources/${source}/responses`)
      .send(validBody)
      .expect(400);
    await request(application.getHttpServer())
      .post(`/api/v1/public/survey-sources/${source}/responses`)
      .set('content-type', 'text/plain')
      .set('idempotency-key', crypto.randomUUID())
      .send(JSON.stringify(validBody))
      .expect(415);
    await request(application.getHttpServer())
      .post(`/api/v1/public/survey-sources/${source}/responses`)
      .set('idempotency-key', crypto.randomUUID())
      .send({ ...validBody, qrSourceId: crypto.randomUUID() })
      .expect(400);
  });
  it('returns the typed duplicate-window conflict without exposing the anonymous identifier', async () => {
    persistResponse.mockResolvedValueOnce({
      cooldownExpiresAt: new Date(Date.now() + 300_000),
      outcome: 'COOLDOWN',
    });
    const rawClient = 'A'.repeat(43);
    const response = await request(application.getHttpServer())
      .post(`/api/v1/public/survey-sources/${source}/responses`)
      .set('Cookie', `m_pc=${rawClient}`)
      .set('idempotency-key', crypto.randomUUID())
      .send(validBody)
      .expect(409);
    expect(response.headers['retry-after']).toMatch(/^\d+$/u);
    expect(response.body).toMatchObject({ error: { code: 'DUPLICATE_RESPONSE_WINDOW' } });
    expect(JSON.stringify(response.body)).not.toContain(rawClient);
    const persisted = persistResponse.mock.calls[0]?.[0];
    expect(persisted?.anonymousClientHash).toMatch(/^[0-9a-f]{64}$/u);
  });
  it('has no public update or delete endpoint', async () => {
    await request(application.getHttpServer())
      .put(`/api/v1/public/survey-sources/${source}/responses/${crypto.randomUUID()}`)
      .send(validBody)
      .expect(404);
    await request(application.getHttpServer())
      .delete(`/api/v1/public/survey-sources/${source}/responses/${crypto.randomUUID()}`)
      .expect(404);
  });
});
