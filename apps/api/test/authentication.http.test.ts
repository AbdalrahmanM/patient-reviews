import type { DatabasePort } from '@medar/database';
import type { VerifiedRequestPrincipal } from '@medar/types';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest';

import { AppModule } from '../src/app.module';
import {
  AuthenticationService,
  type SessionAuthenticationResult,
} from '../src/authentication/authentication.service';
import { AuthenticationBoundaryError } from '../src/authentication/authentication.types';
import { configureApiApplication } from '../src/bootstrap';
import { DATABASE_PORT } from '../src/database/database.constants';

import { apiTestEnvironment as environment } from './api-test-environment';

const principal: VerifiedRequestPrincipal = {
  authenticationStrength: 'MFA',
  externalIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  internalUserId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  kind: 'VERIFIED_INTERNAL',
};

const session: SessionAuthenticationResult = {
  absoluteExpiresAt: new Date('2026-08-02T20:00:00.000Z'),
  csrfTokenHash: 'synthetic-csrf-hash',
  externalIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  locale: 'en',
  principal,
  sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  sessionReference: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  version: 1,
};

interface AuthenticationDouble {
  readonly auditCsrfRejected: Mock<AuthenticationService['auditCsrfRejected']>;
  readonly authenticateSession: Mock<AuthenticationService['authenticateSession']>;
  readonly completeCallback: Mock<AuthenticationService['completeCallback']>;
  readonly completeStepUpCallback: Mock<AuthenticationService['completeStepUpCallback']>;
  readonly getSessionStatus: Mock<AuthenticationService['getSessionStatus']>;
  readonly issueCsrfToken: Mock<AuthenticationService['issueCsrfToken']>;
  readonly logout: Mock<AuthenticationService['logout']>;
  readonly listSessions: Mock<AuthenticationService['listSessions']>;
  readonly revokeOtherSessions: Mock<AuthenticationService['revokeOtherSessions']>;
  readonly revokeOwnSession: Mock<AuthenticationService['revokeOwnSession']>;
  readonly startLogin: Mock<AuthenticationService['startLogin']>;
  readonly startStepUp: Mock<AuthenticationService['startStepUp']>;
  readonly validateCsrfToken: Mock<AuthenticationService['validateCsrfToken']>;
}

const createAuthenticationDouble = (): AuthenticationDouble => ({
  auditCsrfRejected: vi.fn(() => Promise.resolve()),
  authenticateSession: vi.fn((token: string) =>
    Promise.resolve(token === 'valid-session' ? session : undefined),
  ),
  completeCallback: vi.fn(() =>
    Promise.resolve({
      absoluteExpiresAt: new Date('2026-08-02T20:00:00.000Z'),
      locale: 'en' as const,
      returnPath: '/en/staff',
      sessionToken: 'new-opaque-session-token',
    }),
  ),
  completeStepUpCallback: vi.fn(() =>
    Promise.resolve({
      absoluteExpiresAt: session.absoluteExpiresAt,
      locale: 'en' as const,
      returnPath: '/en/staff/step-up-complete',
      sessionToken: 'rotated-step-up-token',
    }),
  ),
  getSessionStatus: vi.fn(() =>
    Promise.resolve({
      accessStatus: 'NO_ASSIGNMENT',
      authenticated: true,
      authenticationStrength: 'MFA',
      locale: 'en',
    }),
  ),
  issueCsrfToken: vi.fn(() => Promise.resolve('synthetic-csrf-token')),
  listSessions: vi.fn(() =>
    Promise.resolve([
      {
        absoluteExpiresAt: session.absoluteExpiresAt,
        authenticationStrength: 'MFA',
        createdAt: new Date('2026-08-02T12:00:00.000Z'),
        current: true,
        lastSeenAt: new Date('2026-08-02T12:05:00.000Z'),
        reference: session.sessionReference,
        revoked: false,
      },
    ]),
  ),
  logout: vi.fn(() => Promise.resolve('https://login.example.test/logout')),
  revokeOtherSessions: vi.fn(() => Promise.resolve(1)),
  revokeOwnSession: vi.fn((reference: string) =>
    Promise.resolve({ current: reference === session.sessionReference, revoked: true }),
  ),
  startLogin: vi.fn(() =>
    Promise.resolve({ authorizationUrl: 'https://login.example.test/authorize?state=opaque' }),
  ),
  startStepUp: vi.fn(() =>
    Promise.resolve({ authorizationUrl: 'https://login.example.test/authorize-step-up' }),
  ),
  validateCsrfToken: vi.fn((token: string | undefined) => token === 'synthetic-csrf-token'),
});

const openApplications: NestExpressApplication[] = [];

const createApplication = async (
  authentication: ReturnType<typeof createAuthenticationDouble>,
): Promise<NestExpressApplication> => {
  const database: DatabasePort = {
    connect: () => Promise.resolve(),
    disconnect: () => Promise.resolve(),
    isReady: () => Promise.resolve(true),
  };
  const moduleReference = await Test.createTestingModule({
    imports: [AppModule.register(environment)],
  })
    .overrideProvider(DATABASE_PORT)
    .useValue(database)
    .overrideProvider(AuthenticationService)
    .useValue(authentication)
    .compile();
  const application = moduleReference.createNestApplication<NestExpressApplication>();
  configureApiApplication(application, environment);
  await application.init();
  openApplications.push(application);
  return application;
};

afterEach(async () => {
  await Promise.all(openApplications.splice(0).map(async (application) => application.close()));
});

describe('authentication HTTP boundary', () => {
  it('redirects login without exposing OIDC secrets', async () => {
    const authentication = createAuthenticationDouble();
    const application = await createApplication(authentication);
    const response = await request(application.getHttpServer())
      .get('/api/v1/auth/login?locale=en&returnPath=%2Fen%2Fstaff')
      .expect(302);
    expect(response.headers['location']).toBe('https://login.example.test/authorize?state=opaque');
    expect(JSON.stringify(response.headers)).not.toContain(environment.ENTRA_CLIENT_SECRET);
  });

  it('sets only an opaque HttpOnly SameSite session cookie on callback', async () => {
    const application = await createApplication(createAuthenticationDouble());
    const response = await request(application.getHttpServer())
      .get('/api/v1/auth/callback?code=synthetic-code&state=synthetic-state')
      .expect(302);
    const cookies = response.headers['set-cookie'] as unknown as readonly string[];
    expect(cookies[0]).toContain('m_s=new-opaque-session-token');
    expect(cookies[0]).toContain('HttpOnly');
    expect(cookies[0]).toContain('SameSite=Lax');
    expect(cookies[0]).toContain('Path=/');
    expect(response.headers['location']).toBe('http://localhost:3000/en/staff');
    expect(response.text).not.toContain('new-opaque-session-token');
  });

  it('returns unauthenticated for missing cookies and ignores identity headers', async () => {
    const application = await createApplication(createAuthenticationDouble());
    await request(application.getHttpServer())
      .get('/api/v1/auth/session')
      .set('x-user-id', principal.internalUserId)
      .set('x-role', 'SUPER_ADMIN')
      .expect(200, { data: { authenticated: false } });
  });

  it('returns authenticated-but-no-access without raw claims or tokens', async () => {
    const application = await createApplication(createAuthenticationDouble());
    const response = await request(application.getHttpServer())
      .get('/api/v1/auth/session')
      .set('Cookie', 'm_s=valid-session')
      .expect(200);
    expect(response.body).toMatchObject({
      data: { accessStatus: 'NO_ASSIGNMENT', authenticated: true, authenticationStrength: 'MFA' },
    });
    expect(JSON.stringify(response.body)).not.toContain('userReference');
    expect(JSON.stringify(response.body)).not.toMatch(/token|claim|tenant|objectId/iu);
  });

  it('clears an invalid cookie', async () => {
    const application = await createApplication(createAuthenticationDouble());
    const response = await request(application.getHttpServer())
      .get('/api/v1/auth/session')
      .set('Cookie', 'm_s=invalid-session')
      .expect(200);
    expect(response.headers['set-cookie']?.[0]).toContain('m_s=;');
  });

  it('requires session-bound CSRF and revokes logout with a valid token', async () => {
    const authentication = createAuthenticationDouble();
    const application = await createApplication(authentication);
    await request(application.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', 'm_s=valid-session')
      .expect(403);
    const response = await request(application.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', 'm_s=valid-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .expect(201);
    expect(authentication.logout).toHaveBeenCalledOnce();
    expect(response.body).toEqual({
      data: { providerLogoutUrl: 'https://login.example.test/logout' },
    });
    expect(response.headers['set-cookie']?.[0]).toContain('m_s=;');
  });

  it('maps provider callback failures to one privacy-safe localized page', async () => {
    const authentication = createAuthenticationDouble();
    authentication.completeCallback.mockRejectedValue(
      new AuthenticationBoundaryError('OIDC_TENANT_REJECTED', 'ar'),
    );
    const application = await createApplication(authentication);
    const response = await request(application.getHttpServer())
      .get('/api/v1/auth/callback?error=access_denied&error_description=secret-provider-detail')
      .expect(302);
    expect(response.headers['location']).toBe(
      'http://localhost:3000/ar/staff/authentication-error',
    );
    expect(response.headers['location']).not.toContain('secret-provider-detail');
  });

  it('requires an active session and CSRF before server-started step-up', async () => {
    const authentication = createAuthenticationDouble();
    const application = await createApplication(authentication);
    await request(application.getHttpServer())
      .post('/api/v1/auth/step-up')
      .send({ purpose: 'PHONE_DECRYPT', returnPath: '/en/staff' })
      .expect(403);
    await request(application.getHttpServer())
      .post('/api/v1/auth/step-up')
      .set('Cookie', 'm_s=valid-session')
      .send({ purpose: 'PHONE_DECRYPT', returnPath: '/en/staff' })
      .expect(403);
    const response = await request(application.getHttpServer())
      .post('/api/v1/auth/step-up')
      .set('Cookie', 'm_s=valid-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ purpose: 'PHONE_DECRYPT', returnPath: '/en/staff' })
      .expect(303);
    expect(response.headers['location']).toContain('authorize-step-up');
  });

  it('starts browser step-up only after API session and CSRF validation', async () => {
    const authentication = createAuthenticationDouble();
    const application = await createApplication(authentication);
    const body = { purpose: 'OTHER_APPROVED_SENSITIVE_ACTION', returnPath: '/en/staff' };
    await request(application.getHttpServer())
      .post('/api/v1/auth/step-up/browser')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send(body)
      .expect(403);
    await request(application.getHttpServer())
      .post('/api/v1/auth/step-up/browser')
      .set('Cookie', 'm_s=valid-session')
      .send(body)
      .expect(403);
    expect(authentication.startStepUp).not.toHaveBeenCalled();

    const response = await request(application.getHttpServer())
      .post('/api/v1/auth/step-up/browser')
      .set('Cookie', 'm_s=valid-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send(body)
      .expect(200);
    expect(response.body).toEqual({
      data: { authorizationUrl: 'https://login.example.test/authorize-step-up' },
    });
    expect(authentication.startStepUp).toHaveBeenCalledOnce();
    expect(authentication.startStepUp).toHaveBeenCalledWith(
      body.purpose,
      body.returnPath,
      session,
      expect.objectContaining({ authenticatedSession: session }),
    );
  });

  it('rotates the callback cookie without placing tokens in the callback URL', async () => {
    const application = await createApplication(createAuthenticationDouble());
    const response = await request(application.getHttpServer())
      .get('/api/v1/auth/step-up/callback?code=synthetic-code&state=synthetic-state')
      .set('Cookie', 'm_s=valid-session')
      .expect(302);
    expect(response.headers['set-cookie']?.[0]).toContain('m_s=rotated-step-up-token');
    expect(response.headers['location']).toBe('http://localhost:3000/en/staff/step-up-complete');
    expect(response.headers['location']).not.toContain('token');
  });

  it('lists only privacy-minimized opaque sessions and protects revocation with CSRF', async () => {
    const application = await createApplication(createAuthenticationDouble());
    const listed = await request(application.getHttpServer())
      .get('/api/v1/auth/sessions')
      .set('Cookie', 'm_s=valid-session')
      .expect(200);
    const body = listed.body as { readonly data: readonly Readonly<Record<string, unknown>>[] };
    expect(body.data[0]).toMatchObject({
      current: true,
      reference: session.sessionReference,
    });
    expect(JSON.stringify(body)).not.toMatch(/userAgent|ipAddress|sessionId|tokenHash/iu);
    await request(application.getHttpServer())
      .post('/api/v1/auth/sessions/revoke-others')
      .set('Cookie', 'm_s=valid-session')
      .expect(403);
    await request(application.getHttpServer())
      .post('/api/v1/auth/sessions/revoke-others')
      .set('Cookie', 'm_s=valid-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .expect(201, { data: { revoked: 1 } });
  });
});
