import { randomUUID } from 'node:crypto';

import type { AuthorizationAuditInput, JitIdentityInput } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaAuthenticationRepository } from './authentication.repository';
import { createPrismaClient } from './prisma-client';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (
  integrationDatabaseUrl === undefined ||
  !/phase3a|phase3b|test/iu.test(integrationDatabaseUrl)
) {
  throw new Error(
    'INTEGRATION_DATABASE_URL must identify an isolated Phase 3 authentication test database.',
  );
}

const client = createPrismaClient(integrationDatabaseUrl);
const repository = new PrismaAuthenticationRepository(client);
const randomHash = (): string => randomUUID().replaceAll('-', '').padEnd(64, '0');

const audit = (
  action: string,
  targetId?: string,
  eventId = randomUUID(),
): AuthorizationAuditInput => ({
  action,
  ...(targetId === undefined ? {} : { actorId: targetId, targetId }),
  actorType: targetId === undefined ? 'PUBLIC' : 'STAFF',
  correlationId: `correlation-${randomUUID()}`,
  eventId,
  occurredAtUtc: new Date(),
  outcome: 'SUCCESS',
  requestId: `request-${randomUUID()}`,
  safeMetadata: { state: 'SYNTHETIC' },
  sourceChannel: 'STAFF_WEB',
  targetType: targetId === undefined ? 'Authentication' : 'InternalUser',
});

describe('PostgreSQL authentication transaction, JIT, session, and cleanup persistence', () => {
  beforeAll(async () => client.$connect());
  afterAll(async () => client.$disconnect());

  it('has the reviewed Phase 3B1 migration applied', async () => {
    const rows = await client.$queryRaw<readonly { finished_at: Date | null }[]>`
      SELECT finished_at FROM "_prisma_migrations"
      WHERE migration_name = '20260802190000_phase_3b1_authentication_sessions'
    `;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.finished_at).not.toBeNull();
  });

  it('persists protected authorization transactions and consumes exactly once under concurrency', async () => {
    const stateHash = randomUUID().replaceAll('-', '').padEnd(64, '0');
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + 60_000);
    await repository.createAuthTransaction({
      audit: audit('AUTH_LOGIN_STARTED'),
      correlationId: `correlation-${randomUUID()}`,
      expiresAt,
      id,
      locale: 'tr',
      nonceHash: 'a'.repeat(64),
      pkceVerifierAuthTag: 'synthetic-tag',
      pkceVerifierCiphertext: 'synthetic-ciphertext',
      pkceVerifierIv: 'synthetic-iv',
      requestId: `request-${randomUUID()}`,
      returnPath: '/tr/staff',
      stateHash,
    });
    const stored = await client.authTransaction.findUniqueOrThrow({ where: { id } });
    expect(stored).not.toHaveProperty('state');
    expect(stored).not.toHaveProperty('nonce');
    expect(stored).not.toHaveProperty('pkceVerifier');

    const [first, second] = await Promise.all([
      repository.consumeAuthTransaction(stateHash, new Date()),
      repository.consumeAuthTransaction(stateHash, new Date()),
    ]);
    expect([first, second].filter((value) => value !== undefined)).toHaveLength(1);
    await expect(repository.consumeAuthTransaction(stateHash, new Date())).resolves.toBeUndefined();
  });

  it('rejects expired authorization transactions', async () => {
    const createdAt = new Date(Date.now() - 60_000);
    const row = await client.authTransaction.create({
      data: {
        correlationId: `correlation-${randomUUID()}`,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + 1_000),
        locale: 'en',
        nonceHash: 'b'.repeat(64),
        pkceVerifierAuthTag: 'synthetic-tag',
        pkceVerifierCiphertext: 'synthetic-ciphertext',
        pkceVerifierIv: 'synthetic-iv',
        requestId: `request-${randomUUID()}`,
        returnPath: '/en/staff',
        stateHash: 'c'.repeat(64),
      },
    });
    await expect(
      repository.consumeAuthTransaction(row.stateHash, new Date()),
    ).resolves.toBeUndefined();
  });

  it('concurrent first sign-ins create one identity, no assignment, and transactional audit evidence', async () => {
    const tenantId = randomUUID();
    const externalSubjectId = randomUUID();
    const makeInput = (): JitIdentityInput => {
      const internalUserId = randomUUID();
      return {
        auditEvents: [
          audit('AUTH_JIT_USER_CREATED', internalUserId),
          audit('AUTH_EXTERNAL_IDENTITY_LINKED', internalUserId),
        ] as const,
        externalIdentityId: randomUUID(),
        externalSubjectId,
        internalUserId,
        observedAt: new Date(),
        tenantId,
      };
    };
    const [first, second] = await Promise.all([
      repository.jitResolveIdentity(makeInput()),
      repository.jitResolveIdentity(makeInput()),
    ]);
    expect(first.internalUserId).toBe(second.internalUserId);
    expect([first.created, second.created].filter(Boolean)).toHaveLength(1);
    expect(await client.externalIdentity.count({ where: { externalSubjectId, tenantId } })).toBe(1);
    expect(
      await client.userAssignment.count({ where: { internalUserId: first.internalUserId } }),
    ).toBe(0);
    expect(await client.assignmentScope.count()).toBeGreaterThanOrEqual(0);
    expect(
      await client.auditEvent.count({
        where: {
          actorId: first.internalUserId,
          action: { in: ['AUTH_JIT_USER_CREATED', 'AUTH_EXTERNAL_IDENTITY_LINKED'] },
        },
      }),
    ).toBe(2);
  });

  it('creates, resolves, rotates, revokes, and invalidates opaque hashed sessions', async () => {
    const tenantId = randomUUID();
    const externalSubjectId = randomUUID();
    const identity = await repository.jitResolveIdentity({
      auditEvents: [audit('AUTH_JIT_USER_CREATED'), audit('AUTH_EXTERNAL_IDENTITY_LINKED')],
      externalIdentityId: randomUUID(),
      externalSubjectId,
      internalUserId: randomUUID(),
      observedAt: new Date(),
      tenantId,
    });
    const createdAt = new Date();
    const sessionId = randomUUID();
    const oldHash = randomHash();
    await repository.createAuthSession({
      absoluteExpiresAt: new Date(createdAt.getTime() + 60_000),
      auditEvents: [
        audit('AUTH_SESSION_CREATED', identity.internalUserId),
        audit('AUTH_LOGIN_SUCCEEDED', identity.internalUserId),
      ],
      authenticationStrength: 'STANDARD',
      authorizationVersionAtIssue: identity.authorizationVersion,
      baselineAuthenticationStrength: 'STANDARD',
      createdAt,
      csrfTokenHash: 'e'.repeat(64),
      externalIdentityId: identity.externalIdentityId,
      id: sessionId,
      idleExpiresAt: new Date(createdAt.getTime() + 30_000),
      internalUserId: identity.internalUserId,
      locale: 'ar',
      securityStampAtIssue: identity.securityStamp,
      sessionReference: randomUUID(),
      tokenHash: oldHash,
    });
    const active = await repository.findActiveSessionByTokenHash(oldHash);
    expect(active).toMatchObject({ locale: 'ar', sessionId, userStatus: 'ACTIVE' });
    const newHash = randomHash();
    await expect(
      repository.rotateAuthSession({
        audit: audit('AUTH_SESSION_ROTATED', identity.internalUserId),
        csrfTokenHash: '1'.repeat(64),
        idleExpiresAt: new Date(createdAt.getTime() + 40_000),
        rotatedAt: new Date(createdAt.getTime() + 1_000),
        sessionId,
        tokenHash: newHash,
        version: active?.version ?? 0,
      }),
    ).resolves.toBe(true);
    await expect(repository.findActiveSessionByTokenHash(oldHash)).resolves.toBeUndefined();
    await expect(repository.findActiveSessionByTokenHash(newHash)).resolves.toBeDefined();
    await expect(
      repository.revokeAuthSession({
        auditEvents: [
          audit('AUTH_SESSION_REVOKED', identity.internalUserId),
          audit('AUTH_LOGOUT_SUCCEEDED', identity.internalUserId),
        ],
        reasonCode: 'LOGOUT',
        revokedAt: new Date(),
        sessionId,
      }),
    ).resolves.toBe(true);
    await expect(repository.findActiveSessionByTokenHash(newHash)).resolves.toBeUndefined();
  });

  it('rolls back session creation when required audit persistence fails', async () => {
    const identity = await repository.jitResolveIdentity({
      auditEvents: [audit('AUTH_JIT_USER_CREATED'), audit('AUTH_EXTERNAL_IDENTITY_LINKED')],
      externalIdentityId: randomUUID(),
      externalSubjectId: randomUUID(),
      internalUserId: randomUUID(),
      observedAt: new Date(),
      tenantId: randomUUID(),
    });
    const duplicateEventId = randomUUID();
    const sessionId = randomUUID();
    const createdAt = new Date();
    await expect(
      repository.createAuthSession({
        absoluteExpiresAt: new Date(createdAt.getTime() + 60_000),
        auditEvents: [
          audit('AUTH_SESSION_CREATED', identity.internalUserId, duplicateEventId),
          audit('AUTH_LOGIN_SUCCEEDED', identity.internalUserId, duplicateEventId),
        ],
        authenticationStrength: 'STANDARD',
        authorizationVersionAtIssue: identity.authorizationVersion,
        baselineAuthenticationStrength: 'STANDARD',
        createdAt,
        csrfTokenHash: '2'.repeat(64),
        externalIdentityId: identity.externalIdentityId,
        id: sessionId,
        idleExpiresAt: new Date(createdAt.getTime() + 30_000),
        internalUserId: identity.internalUserId,
        locale: 'en',
        securityStampAtIssue: identity.securityStamp,
        sessionReference: randomUUID(),
        tokenHash: randomHash(),
      }),
    ).rejects.toThrow();
    expect(await client.authSession.count({ where: { id: sessionId } })).toBe(0);
    expect(await client.auditEvent.count({ where: { id: duplicateEventId } })).toBe(0);
  });

  it('persists a session-bound single-use step-up and atomically rotates elevation', async () => {
    const identity = await repository.jitResolveIdentity({
      auditEvents: [audit('AUTH_JIT_USER_CREATED'), audit('AUTH_EXTERNAL_IDENTITY_LINKED')],
      externalIdentityId: randomUUID(),
      externalSubjectId: randomUUID(),
      internalUserId: randomUUID(),
      observedAt: new Date(),
      tenantId: randomUUID(),
    });
    const createdAt = new Date();
    const sessionId = randomUUID();
    const sessionReference = randomUUID();
    const oldHash = randomHash();
    await repository.createAuthSession({
      absoluteExpiresAt: new Date(createdAt.getTime() + 600_000),
      auditEvents: [
        audit('AUTH_SESSION_CREATED', identity.internalUserId),
        audit('AUTH_LOGIN_SUCCEEDED', identity.internalUserId),
      ],
      authenticationStrength: 'MFA',
      authorizationVersionAtIssue: identity.authorizationVersion,
      baselineAuthenticationStrength: 'MFA',
      createdAt,
      csrfTokenHash: '5'.repeat(64),
      externalIdentityId: identity.externalIdentityId,
      id: sessionId,
      idleExpiresAt: new Date(createdAt.getTime() + 300_000),
      internalUserId: identity.internalUserId,
      locale: 'en',
      securityStampAtIssue: identity.securityStamp,
      sessionReference,
      tokenHash: oldHash,
    });
    const stateHash = randomUUID().replaceAll('-', '').padEnd(64, '6');
    await repository.createStepUpTransaction({
      audit: audit('AUTH_STEP_UP_STARTED', identity.internalUserId),
      correlationId: 'correlation-step-up',
      expiresAt: new Date(createdAt.getTime() + 60_000),
      externalIdentityId: identity.externalIdentityId,
      id: randomUUID(),
      internalUserId: identity.internalUserId,
      locale: 'en',
      nonceHash: '7'.repeat(64),
      pkceVerifierAuthTag: 'tag',
      pkceVerifierCiphertext: 'ciphertext',
      pkceVerifierIv: 'iv',
      purpose: 'PHONE_DECRYPT',
      requestId: 'request-step-up',
      returnPath: '/en/staff/step-up-complete',
      sessionId,
      stateHash,
    });
    await expect(
      repository.consumeStepUpTransaction(stateHash, randomUUID(), new Date()),
    ).resolves.toBeUndefined();
    await expect(
      repository.consumeStepUpTransaction(stateHash, sessionId, new Date()),
    ).resolves.toMatchObject({ purpose: 'PHONE_DECRYPT', sessionId });
    await expect(
      repository.consumeStepUpTransaction(stateHash, sessionId, new Date()),
    ).resolves.toBeUndefined();

    const active = await repository.findActiveSessionByTokenHash(oldHash);
    const newHash = randomHash();
    const verifiedAt = new Date(createdAt.getTime() + 1_000);
    await expect(
      repository.elevateSession({
        audit: audit('AUTH_STEP_UP_SUCCEEDED', identity.internalUserId),
        csrfTokenHash: '9'.repeat(64),
        expiresAt: new Date(verifiedAt.getTime() + 60_000),
        purpose: 'PHONE_DECRYPT',
        sessionId,
        tokenHash: newHash,
        verifiedAt,
        version: active?.version ?? 0,
      }),
    ).resolves.toBe(true);
    await expect(repository.findActiveSessionByTokenHash(oldHash)).resolves.toBeUndefined();
    await expect(repository.findActiveSessionByTokenHash(newHash)).resolves.toMatchObject({
      absoluteExpiresAt: new Date(createdAt.getTime() + 600_000),
      authenticationStrength: 'STEP_UP_VERIFIED',
      baselineAuthenticationStrength: 'MFA',
      sessionReference,
    });
  });

  it('performs bounded cleanup of expired transactions and revoked sessions', async () => {
    const result = await repository.cleanupAuthenticationState(new Date(Date.now() + 120_000));
    expect(result.transactions).toBeGreaterThan(0);
    expect(result.sessions).toBeGreaterThan(0);
    expect(result.transactions).toBeLessThanOrEqual(500);
    expect(result.sessions).toBeLessThanOrEqual(500);
  });
});
