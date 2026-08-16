import type { ApiEnvironment } from '@medar/config';
import { protectValue } from '@medar/security';
import type {
  AuthenticatedSession,
  AuthenticationRepository,
  ConsumedAuthTransaction,
  JitIdentityResult,
} from '@medar/types';
import { ConfigService } from '@nestjs/config';
import { describe, expect, it, type Mock, vi } from 'vitest';

import { AuthenticationService } from './authentication.service';
import type { AuthenticationClock, OidcClientPort } from './authentication.types';

const now = new Date('2026-08-02T12:00:00.000Z');
const environment: ApiEnvironment = {
  API_BODY_LIMIT_BYTES: 16_384,
  PUBLIC_SURVEY_BASE_URL: 'http://localhost:3000',
  API_CORS_ORIGINS: ['http://localhost:3000'],
  API_HOST: '127.0.0.1',
  API_PORT: 3001,
  AUTH_COOKIE_SAME_SITE: 'lax',
  AUTH_COOKIE_SECURE: false,
  AUTH_CSRF_COOKIE_NAME: 'm_c',
  AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS: 28_800,
  AUTH_SESSION_COOKIE_NAME: 'm_s',
  AUTH_SESSION_IDLE_TIMEOUT_SECONDS: 1_800,
  AUTH_SESSION_ROTATION_SECONDS: 900,
  AUTH_STEP_UP_FRESHNESS_SECONDS: 300,
  AUTH_STEP_UP_MAX_AGE_SECONDS: 300,
  AUTH_STEP_UP_TRANSACTION_TTL_SECONDS: 300,
  AUTH_TRANSACTION_ENCRYPTION_KEY: 'c3ludGhldGljLWRldmVsb3BtZW50LWtleS0zMmJ5dGU=',
  AUTH_TRANSACTION_TTL_SECONDS: 600,
  AUTH_TRUST_PROXY: false,
  DATABASE_URL: 'postgresql://synthetic:synthetic@127.0.0.1:5432/synthetic',
  ENTRA_ALLOWED_ISSUER:
    'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111/v2.0',
  ENTRA_AUTHORITY: 'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111',
  ENTRA_CLIENT_ID: '22222222-2222-4222-8222-222222222222',
  ENTRA_CLIENT_SECRET: 'synthetic-test-client-secret',
  ENTRA_POST_LOGOUT_REDIRECT_URI: 'http://localhost:3000/tr/staff/signed-out',
  ENTRA_REDIRECT_URI: 'http://127.0.0.1:3001/api/v1/auth/callback',
  ENTRA_STEP_UP_POLICY_HINT: 'synthetic-step-up-context',
  ENTRA_STEP_UP_REDIRECT_URI: 'http://127.0.0.1:3001/api/v1/auth/step-up/callback',
  ENTRA_TENANT_ID: '11111111-1111-4111-8111-111111111111',
  NODE_ENV: 'test',
  PUBLIC_SUBMISSION_COOLDOWN_SECONDS: 86_400,
  STAFF_DEFAULT_RETURN_PATH: '/tr/staff',
  STAFF_WEB_ORIGIN: 'http://localhost:3000',
};

const transaction: ConsumedAuthTransaction = {
  correlationId: 'correlation-1234',
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  locale: 'en',
  nonceHash: 'a'.repeat(64),
  pkceVerifierAuthTag: 'tag',
  pkceVerifierCiphertext: 'ciphertext',
  pkceVerifierIv: 'iv',
  requestId: 'request-1234',
  returnPath: '/en/staff',
};

const activeIdentity: JitIdentityResult = {
  authorizationVersion: 1,
  created: true,
  externalIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  identityStatus: 'ACTIVE',
  internalUserId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  securityStamp: 1,
  userStatus: 'ACTIVE',
};

type MockedMethods<TObject> = {
  readonly [TKey in keyof TObject]: TObject[TKey] extends (
    ...arguments_: infer TArguments
  ) => infer TResult
    ? Mock<(...arguments_: TArguments) => TResult>
    : never;
};

type AuthenticationRepositoryDouble = MockedMethods<AuthenticationRepository>;
type OidcClientDouble = MockedMethods<OidcClientPort>;

const createRepository = (): AuthenticationRepositoryDouble => ({
  appendAuthenticationAuditEvent: vi.fn<AuthenticationRepository['appendAuthenticationAuditEvent']>(
    () => Promise.resolve(),
  ),
  cleanupAuthenticationState: vi.fn<AuthenticationRepository['cleanupAuthenticationState']>(() =>
    Promise.resolve({ sessions: 0, transactions: 0 }),
  ),
  consumeAuthTransaction: vi.fn<AuthenticationRepository['consumeAuthTransaction']>(() =>
    Promise.resolve(transaction),
  ),
  consumeStepUpTransaction: vi.fn<AuthenticationRepository['consumeStepUpTransaction']>(() =>
    Promise.resolve(undefined),
  ),
  createAuthSession: vi.fn<AuthenticationRepository['createAuthSession']>(() => Promise.resolve()),
  createAuthTransaction: vi.fn<AuthenticationRepository['createAuthTransaction']>(() =>
    Promise.resolve(),
  ),
  createStepUpTransaction: vi.fn<AuthenticationRepository['createStepUpTransaction']>(() =>
    Promise.resolve(),
  ),
  downgradeSessionStrength: vi.fn<AuthenticationRepository['downgradeSessionStrength']>(() =>
    Promise.resolve(true),
  ),
  elevateSession: vi.fn<AuthenticationRepository['elevateSession']>(() => Promise.resolve(true)),
  findActiveSessionByTokenHash: vi.fn<AuthenticationRepository['findActiveSessionByTokenHash']>(
    () => Promise.resolve(undefined),
  ),
  findExternalIdentityObjectId: vi.fn<AuthenticationRepository['findExternalIdentityObjectId']>(
    () => Promise.resolve('33333333-3333-4333-8333-333333333333'),
  ),
  forceUserReauthentication: vi.fn<AuthenticationRepository['forceUserReauthentication']>(() =>
    Promise.resolve(0),
  ),
  hasActiveAssignment: vi.fn<AuthenticationRepository['hasActiveAssignment']>(() =>
    Promise.resolve(false),
  ),
  jitResolveIdentity: vi.fn<AuthenticationRepository['jitResolveIdentity']>(() =>
    Promise.resolve(activeIdentity),
  ),
  markAuthTransactionFailed: vi.fn<AuthenticationRepository['markAuthTransactionFailed']>(() =>
    Promise.resolve(),
  ),
  markStepUpTransactionFailed: vi.fn<AuthenticationRepository['markStepUpTransactionFailed']>(() =>
    Promise.resolve(),
  ),
  listUserSessions: vi.fn<AuthenticationRepository['listUserSessions']>(() => Promise.resolve([])),
  replaceCsrfToken: vi.fn<AuthenticationRepository['replaceCsrfToken']>(() =>
    Promise.resolve(true),
  ),
  revokeAuthSession: vi.fn<AuthenticationRepository['revokeAuthSession']>(() =>
    Promise.resolve(true),
  ),
  revokeOtherUserSessions: vi.fn<AuthenticationRepository['revokeOtherUserSessions']>(() =>
    Promise.resolve(0),
  ),
  revokeUserSessionByReference: vi.fn<AuthenticationRepository['revokeUserSessionByReference']>(
    () => Promise.resolve({ current: false, revoked: true }),
  ),
  rotateAuthSession: vi.fn<AuthenticationRepository['rotateAuthSession']>(() =>
    Promise.resolve(true),
  ),
  touchAuthSession: vi.fn<AuthenticationRepository['touchAuthSession']>(() => Promise.resolve()),
});

const createOidc = (): OidcClientDouble => ({
  createAuthorizationUrl: vi.fn<OidcClientPort['createAuthorizationUrl']>(() =>
    Promise.resolve('https://login.example.test/authorize'),
  ),
  createStepUpAuthorizationUrl: vi.fn<OidcClientPort['createStepUpAuthorizationUrl']>(() =>
    Promise.resolve('https://login.example.test/authorize-step-up'),
  ),
  exchangeAndValidateCode: vi.fn<OidcClientPort['exchangeAndValidateCode']>(() =>
    Promise.resolve({
      authenticationStrength: 'MFA',
      objectId: '33333333-3333-4333-8333-333333333333',
      tenantId: environment.ENTRA_TENANT_ID,
    }),
  ),
  exchangeAndValidateStepUpCode: vi.fn<OidcClientPort['exchangeAndValidateStepUpCode']>(() =>
    Promise.resolve({
      authenticationStrength: 'MFA',
      objectId: '33333333-3333-4333-8333-333333333333',
      tenantId: environment.ENTRA_TENANT_ID,
    }),
  ),
  getProviderLogoutUrl: vi.fn<OidcClientPort['getProviderLogoutUrl']>(
    () => 'https://login.example.test/logout',
  ),
});

const createService = (
  repository = createRepository(),
  oidc = createOidc(),
  clock: AuthenticationClock = { now: () => now },
): AuthenticationService =>
  new AuthenticationService(
    repository,
    oidc,
    clock,
    new ConfigService<ApiEnvironment, true>(environment),
  );

const context = { correlationId: 'correlation-1234', requestId: 'request-1234' } as const;

describe('AuthenticationService', () => {
  it('creates random state, nonce, protected verifier, and S256 authorization request', async () => {
    const repository = createRepository();
    const oidc = createOidc();
    const result = await createService(repository, oidc).startLogin('en', '/en/staff', context);
    expect(result.authorizationUrl).toContain('https://');
    expect(repository.createAuthTransaction).toHaveBeenCalledOnce();
    const authorizationRequest = oidc.createAuthorizationUrl.mock.calls[0]?.[0];
    expect(authorizationRequest?.codeChallenge.length).toBeGreaterThan(30);
    expect(authorizationRequest?.nonce.length).toBeGreaterThan(30);
    expect(authorizationRequest?.state.length).toBeGreaterThan(30);
    const persisted = repository.createAuthTransaction.mock.calls[0]?.[0];
    expect(persisted?.stateHash).toHaveLength(64);
    expect(persisted?.nonceHash).toHaveLength(64);
    expect(persisted?.pkceVerifierCiphertext).not.toEqual(expect.stringContaining('verifier'));
  });

  it.each(['https://evil.example/path', '//evil.example', '/en/staff?next=evil', '/tr/staff'])(
    'rejects unsafe or locale-confused return path %s',
    async (returnPath) => {
      await expect(createService().startLogin('en', returnPath, context)).rejects.toMatchObject({
        reasonCode: 'AUTH_RETURN_PATH_REJECTED',
      });
    },
  );

  it('fails closed for missing, expired, consumed, or replayed state', async () => {
    const repository = createRepository();
    repository.consumeAuthTransaction.mockResolvedValue(undefined);
    await expect(
      createService(repository).completeCallback(
        { code: 'synthetic-code', state: 'replayed-state' },
        context,
      ),
    ).rejects.toMatchObject({ reasonCode: 'AUTH_CALLBACK_REJECTED' });
    expect(repository.jitResolveIdentity).not.toHaveBeenCalled();
    expect(repository.createAuthSession).not.toHaveBeenCalled();
  });

  it('JIT provisions by immutable identity and creates MFA session without assignments', async () => {
    const repository = createRepository();
    const oidc = createOidc();
    const protectedVerifier = protectValue(
      'synthetic-verifier',
      environment.AUTH_TRANSACTION_ENCRYPTION_KEY,
    );
    repository.consumeAuthTransaction.mockResolvedValue({
      ...transaction,
      pkceVerifierAuthTag: protectedVerifier.authTag,
      pkceVerifierCiphertext: protectedVerifier.ciphertext,
      pkceVerifierIv: protectedVerifier.iv,
    });
    oidc.exchangeAndValidateCode.mockResolvedValue({
      authenticationStrength: 'MFA',
      objectId: '33333333-3333-4333-8333-333333333333',
      tenantId: environment.ENTRA_TENANT_ID,
    });
    await expect(
      createService(repository, oidc).completeCallback(
        { code: 'synthetic-code', state: 'synthetic-state' },
        context,
      ),
    ).resolves.toMatchObject({ locale: 'en', returnPath: '/en/staff' });
    expect(repository.jitResolveIdentity).toHaveBeenCalledWith(
      expect.objectContaining({
        externalSubjectId: '33333333-3333-4333-8333-333333333333',
        tenantId: environment.ENTRA_TENANT_ID,
      }),
    );
    expect(repository.createAuthSession).toHaveBeenCalledWith(
      expect.objectContaining({ authenticationStrength: 'MFA', locale: 'en' }),
    );
    expect(repository.hasActiveAssignment).not.toHaveBeenCalled();
  });

  it('denies expired, disabled-user, and inactive-link session state', async () => {
    const base: AuthenticatedSession = {
      absoluteExpiresAt: new Date(now.getTime() + 3_600_000),
      authenticationStrength: 'STANDARD',
      authorizationVersion: 1,
      authorizationVersionAtIssue: 1,
      baselineAuthenticationStrength: 'STANDARD',
      csrfTokenHash: 'a'.repeat(64),
      createdAt: new Date(now.getTime() - 1_000),
      externalIdentityId: activeIdentity.externalIdentityId,
      identityStatus: 'ACTIVE',
      idleExpiresAt: new Date(now.getTime() - 1),
      internalUserId: activeIdentity.internalUserId,
      lastSeenAt: new Date(now.getTime() - 10_000),
      locale: 'tr',
      rotatedAt: now,
      sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      sessionReference: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      securityStamp: 1,
      securityStampAtIssue: 1,
      sessionsValidAfter: new Date(0),
      userStatus: 'ACTIVE',
      version: 1,
    };
    const repository = createRepository();
    repository.findActiveSessionByTokenHash.mockResolvedValue(base);
    await expect(
      createService(repository).authenticateSession('opaque', context),
    ).resolves.toBeUndefined();
    expect(repository.revokeAuthSession).toHaveBeenCalledOnce();

    repository.findActiveSessionByTokenHash.mockResolvedValue({
      ...base,
      idleExpiresAt: new Date(now.getTime() + 1_000),
      userStatus: 'DISABLED',
    });
    await expect(
      createService(repository).authenticateSession('opaque', context),
    ).resolves.toBeUndefined();

    repository.findActiveSessionByTokenHash.mockResolvedValue({
      ...base,
      identityStatus: 'INACTIVE',
      idleExpiresAt: new Date(now.getTime() + 1_000),
    });
    await expect(
      createService(repository).authenticateSession('opaque', context),
    ).resolves.toBeUndefined();
  });

  it('rotates the opaque token and invalidates a concurrent prior version', async () => {
    const repository = createRepository();
    repository.findActiveSessionByTokenHash.mockResolvedValue({
      absoluteExpiresAt: new Date(now.getTime() + 3_600_000),
      authenticationStrength: 'STANDARD',
      authorizationVersion: 1,
      authorizationVersionAtIssue: 1,
      baselineAuthenticationStrength: 'STANDARD',
      csrfTokenHash: 'a'.repeat(64),
      createdAt: new Date(now.getTime() - 1_000),
      externalIdentityId: activeIdentity.externalIdentityId,
      identityStatus: 'ACTIVE',
      idleExpiresAt: new Date(now.getTime() + 1_000),
      internalUserId: activeIdentity.internalUserId,
      lastSeenAt: new Date(now.getTime() - 1_000),
      locale: 'en',
      rotatedAt: new Date(now.getTime() - 901_000),
      sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      sessionReference: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      securityStamp: 1,
      securityStampAtIssue: 1,
      sessionsValidAfter: new Date(0),
      userStatus: 'ACTIVE',
      version: 7,
    });
    const result = await createService(repository).authenticateSession('opaque', context);
    expect(result?.replacementSessionToken).toBeDefined();
    expect(repository.rotateAuthSession).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', version: 7 }),
    );
  });

  it('validates and rotates session-bound CSRF tokens', async () => {
    const repository = createRepository();
    const service = createService(repository);
    const token = await service.issueCsrfToken('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    const storedHash = repository.replaceCsrfToken.mock.calls[0]?.[1];
    expect(storedHash).toHaveLength(64);
    expect(service.validateCsrfToken(token, storedHash ?? '')).toBe(true);
    expect(service.validateCsrfToken('wrong', storedHash ?? '')).toBe(false);
  });

  it('allowlists step-up purposes and binds fresh PKCE state to the current session', async () => {
    const repository = createRepository();
    const oidc = createOidc();
    const session = {
      absoluteExpiresAt: new Date(now.getTime() + 3_600_000),
      csrfTokenHash: 'a'.repeat(64),
      externalIdentityId: activeIdentity.externalIdentityId,
      locale: 'en' as const,
      principal: {
        authenticationStrength: 'MFA' as const,
        externalIdentityId: activeIdentity.externalIdentityId,
        internalUserId: activeIdentity.internalUserId,
        kind: 'VERIFIED_INTERNAL' as const,
      },
      sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      sessionReference: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      version: 2,
    };
    const result = await createService(repository, oidc).startStepUp(
      'PHONE_DECRYPT',
      '/en/staff',
      session,
      context,
    );
    expect(result.authorizationUrl).toContain('step-up');
    const persisted = repository.createStepUpTransaction.mock.calls[0]?.[0];
    expect(persisted?.externalIdentityId).toBe(activeIdentity.externalIdentityId);
    expect(persisted?.internalUserId).toBe(activeIdentity.internalUserId);
    expect(persisted?.purpose).toBe('PHONE_DECRYPT');
    expect(persisted?.sessionId).toBe(session.sessionId);
    const authorizationInput = oidc.createStepUpAuthorizationUrl.mock.calls[0]?.[0];
    expect(typeof authorizationInput?.codeChallenge).toBe('string');
    expect(typeof authorizationInput?.nonce).toBe('string');
    await expect(
      createService(repository, oidc).startStepUp('UNAPPROVED', '/en/staff', session, context),
    ).rejects.toMatchObject({ reasonCode: 'AUTH_STEP_UP_PURPOSE_REJECTED' });
    await expect(
      createService(repository, oidc).startStepUp('toString', '/en/staff', session, context),
    ).rejects.toMatchObject({ reasonCode: 'AUTH_STEP_UP_PURPOSE_REJECTED' });
    await expect(
      createService(repository, oidc).startStepUp(
        'PHONE_DECRYPT',
        'https://evil.example',
        session,
        context,
      ),
    ).rejects.toMatchObject({ reasonCode: 'AUTH_RETURN_PATH_REJECTED' });
  });

  it('elevates only the bound identity, rotates the token, and preserves absolute expiry', async () => {
    const repository = createRepository();
    const protectedVerifier = protectValue(
      'synthetic-verifier',
      environment.AUTH_TRANSACTION_ENCRYPTION_KEY,
    );
    repository.consumeStepUpTransaction.mockResolvedValue({
      correlationId: context.correlationId,
      externalIdentityId: activeIdentity.externalIdentityId,
      id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      internalUserId: activeIdentity.internalUserId,
      locale: 'en',
      nonceHash: 'a'.repeat(64),
      pkceVerifierAuthTag: protectedVerifier.authTag,
      pkceVerifierCiphertext: protectedVerifier.ciphertext,
      pkceVerifierIv: protectedVerifier.iv,
      purpose: 'PHONE_DECRYPT',
      requestId: context.requestId,
      returnPath: '/en/staff/step-up-complete',
      sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    });
    const session = {
      absoluteExpiresAt: new Date(now.getTime() + 120_000),
      csrfTokenHash: 'a'.repeat(64),
      externalIdentityId: activeIdentity.externalIdentityId,
      locale: 'en' as const,
      principal: {
        authenticationStrength: 'MFA' as const,
        externalIdentityId: activeIdentity.externalIdentityId,
        internalUserId: activeIdentity.internalUserId,
        kind: 'VERIFIED_INTERNAL' as const,
      },
      sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      sessionReference: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      version: 5,
    };
    const result = await createService(repository).completeStepUpCallback(
      { code: 'synthetic-code', state: 'synthetic-state' },
      session,
      context,
    );
    expect(result.absoluteExpiresAt).toEqual(session.absoluteExpiresAt);
    expect(repository.elevateSession).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresAt: session.absoluteExpiresAt,
        purpose: 'PHONE_DECRYPT',
        version: 5,
      }),
    );
    expect(result.sessionToken).not.toBe('synthetic-state');
  });

  it('downgrades expired elevation and rejects stale authorization versions', async () => {
    const repository = createRepository();
    const elevated: AuthenticatedSession = {
      absoluteExpiresAt: new Date(now.getTime() + 3_600_000),
      authenticationStrength: 'STEP_UP_VERIFIED',
      authorizationVersion: 1,
      authorizationVersionAtIssue: 1,
      baselineAuthenticationStrength: 'MFA',
      createdAt: new Date(now.getTime() - 60_000),
      csrfTokenHash: 'a'.repeat(64),
      externalIdentityId: activeIdentity.externalIdentityId,
      identityStatus: 'ACTIVE',
      idleExpiresAt: new Date(now.getTime() + 60_000),
      internalUserId: activeIdentity.internalUserId,
      lastSeenAt: now,
      locale: 'en',
      rotatedAt: now,
      securityStamp: 1,
      securityStampAtIssue: 1,
      sessionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      sessionReference: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      sessionsValidAfter: new Date(0),
      stepUpExpiresAt: new Date(now.getTime() - 1),
      stepUpPurpose: 'SENSITIVE_EXPORT',
      stepUpVerifiedAt: new Date(now.getTime() - 301_000),
      userStatus: 'ACTIVE',
      version: 3,
    };
    repository.findActiveSessionByTokenHash.mockResolvedValue(elevated);
    await expect(
      createService(repository).authenticateSession('opaque', context),
    ).resolves.toMatchObject({
      principal: { authenticationStrength: 'MFA' },
    });
    expect(repository.downgradeSessionStrength).toHaveBeenCalledOnce();

    repository.findActiveSessionByTokenHash.mockResolvedValue({
      ...elevated,
      authenticationStrength: 'MFA',
      authorizationVersion: 2,
    });
    await expect(
      createService(repository).authenticateSession('opaque', context),
    ).resolves.toBeUndefined();
    expect(repository.revokeAuthSession).toHaveBeenLastCalledWith(
      expect.objectContaining({ reasonCode: 'REAUTHENTICATION_REQUIRED' }),
    );
  });
});
