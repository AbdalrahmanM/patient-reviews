import type { ResponseRepository, ResponseSubmissionContext } from '@medar/types';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiTestEnvironment } from '../../test/api-test-environment';

import { PublicSubmissionDuplicateWindowException } from './response.exception';
import { ResponseService } from './response.service';

const versionReference = '55555555-5555-4555-8555-555555555555';
const context: ResponseSubmissionContext = {
  bindingId: crypto.randomUUID(),
  sourceId: crypto.randomUUID(),
  surveyVersionId: crypto.randomUUID(),
  surveyVersionReference: versionReference,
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
const body = {
  answers: [{ questionCode: 'rating', ratingValue: 5, type: 'RATING' as const }],
  locale: 'en' as const,
  surveyVersionReference: versionReference,
};

describe('ResponseService', () => {
  let findSubmissionContext: ReturnType<typeof vi.fn<ResponseRepository['findSubmissionContext']>>;
  let persistResponse: ReturnType<typeof vi.fn<ResponseRepository['persistResponse']>>;
  let repository: ResponseRepository;
  let service: ResponseService;
  beforeEach(() => {
    findSubmissionContext = vi.fn(() => Promise.resolve(context));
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
      findSubmissionContext,
      persistResponse,
      findEvaluation: vi.fn(() => Promise.resolve(undefined)),
      listEvaluations: vi.fn(() => Promise.resolve({ items: [] })),
    };
    service = new ResponseService(repository, new ConfigService(apiTestEnvironment));
  });
  it('returns only a safe acknowledgement for an anonymous accepted submission', async () => {
    await expect(
      service.submit(
        'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        crypto.randomUUID(),
        'a'.repeat(64),
        body,
      ),
    ).resolves.toMatchObject({ status: 'ACCEPTED' });
    expect(persistResponse).toHaveBeenCalledOnce();
    expect(persistResponse).toHaveBeenCalledWith(
      expect.objectContaining({ anonymousClientHash: 'a'.repeat(64), cooldownSeconds: 86_400 }),
    );
  });
  it('rejects missing/malformed idempotency before persistence', async () => {
    await expect(
      service.submit(
        'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        undefined,
        'a'.repeat(64),
        body,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findSubmissionContext).not.toHaveBeenCalled();
  });
  it('fails unavailable and stale source states safely', async () => {
    findSubmissionContext.mockResolvedValueOnce(undefined);
    await expect(
      service.submit(
        'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        crypto.randomUUID(),
        'a'.repeat(64),
        body,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.submit(
        'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        crypto.randomUUID(),
        'a'.repeat(64),
        { ...body, surveyVersionReference: crypto.randomUUID() },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it('maps changed-payload idempotency reuse to conflict', async () => {
    persistResponse.mockResolvedValueOnce({
      outcome: 'IDEMPOTENCY_CONFLICT',
    });
    await expect(
      service.submit(
        'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        crypto.randomUUID(),
        'a'.repeat(64),
        body,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it('maps a new operation during cooldown to the explicit domain exception', async () => {
    persistResponse.mockResolvedValueOnce({
      cooldownExpiresAt: new Date(Date.now() + 300_000),
      outcome: 'COOLDOWN',
    });
    await expect(
      service.submit(
        'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        crypto.randomUUID(),
        'a'.repeat(64),
        body,
      ),
    ).rejects.toBeInstanceOf(PublicSubmissionDuplicateWindowException);
  });
  it('returns the same accepted acknowledgement for an idempotent replay', async () => {
    const deterministic = {
      cooldownExpiresAt: new Date('2026-08-07T08:15:00Z'),
      outcome: 'REPLAY' as const,
      publicReference: '77777777-7777-4777-8777-777777777777',
      receivedAt: new Date('2026-08-07T08:00:00Z'),
    };
    persistResponse.mockResolvedValue(deterministic);
    const key = crypto.randomUUID();
    const first = await service.submit(
      'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      key,
      'a'.repeat(64),
      body,
    );
    const replay = await service.submit(
      'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      key,
      'a'.repeat(64),
      body,
    );
    expect(replay).toEqual(first);
  });
  it('passes a custom validated cooldown to persistence', async () => {
    const custom = new ResponseService(
      repository,
      new ConfigService({ ...apiTestEnvironment, PUBLIC_SUBMISSION_COOLDOWN_SECONDS: 12 }),
    );
    await custom.submit(
      'qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
      crypto.randomUUID(),
      'a'.repeat(64),
      body,
    );
    expect(persistResponse).toHaveBeenCalledWith(expect.objectContaining({ cooldownSeconds: 12 }));
  });
});
