import { randomUUID } from 'node:crypto';

import type {
  AdministrationAuditSet,
  AdministrationMutationResult,
  AuthorizationAuditInput,
} from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaAdministrationRepository } from './administration.repository';
import { seedCanonicalAuthorization } from './canonical-seed';
import { createPrismaClient } from './prisma-client';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (integrationDatabaseUrl === undefined || !/phase3|test/i.test(integrationDatabaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated Phase 3 test database.');
}

const client = createPrismaClient(integrationDatabaseUrl);
const repository = new PrismaAdministrationRepository(client);

const audit = (
  action: string,
  targetId: string,
  outcome: AuthorizationAuditInput['outcome'] = 'SUCCESS',
): AuthorizationAuditInput => ({
  action,
  actorType: 'STAFF',
  authenticationStrength: 'STEP_UP_VERIFIED',
  correlationId: `correlation-${randomUUID()}`,
  eventId: randomUUID(),
  occurredAtUtc: new Date(),
  outcome,
  requestId: `request-${randomUUID()}`,
  safeMetadata: { state: outcome === 'SUCCESS' ? 'CHANGED' : 'CONFLICT' },
  sourceChannel: 'API',
  targetId,
  targetType: 'integration_fixture',
});

const audits = (successAction: string, targetId: string): AdministrationAuditSet => ({
  conflict: audit('AUTH_ADMIN_CONFLICT_REJECTED', targetId, 'DENIED'),
  lastSuperAdmin: audit('AUTH_ADMIN_LAST_SUPER_ADMIN_PROTECTION_TRIGGERED', targetId, 'DENIED'),
  success: audit(successAction, targetId),
});

describe('PostgreSQL Phase 3C1 administration persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    await seedCanonicalAuthorization(integrationDatabaseUrl);
  });

  afterAll(async () => {
    await client.$disconnect();
  });

  it('applies the additive administration concurrency migration', async () => {
    const migrations = await client.$queryRaw<
      readonly { finished_at: Date | null; migration_name: string }[]
    >`SELECT migration_name, finished_at FROM "_prisma_migrations" WHERE migration_name = '20260803190000_phase_3c1_administration_concurrency'`;
    expect(migrations).toHaveLength(1);
    expect(migrations[0]?.finished_at).not.toBeNull();
  });

  it('creates an assignment atomically, paginates it, and rejects a stale update', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    const targetReference = randomUUID();
    await client.internalUser.createMany({
      data: [{ id: actorId }, { administrationReference: targetReference, id: targetId }],
    });
    const assignmentId = randomUUID();
    await expect(
      repository.createAdminAssignment({
        assignmentReference: assignmentId,
        audit: audits('AUTH_ADMIN_ASSIGNMENT_CREATED', assignmentId),
        createdById: actorId,
        directPermissionCodes: [],
        effectiveFrom: new Date(Date.now() - 1_000),
        expectedUserVersion: 1,
        reasonCode: 'ACCESS_APPROVED',
        roleCode: 'DEPARTMENT_MANAGER',
        scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
        userReference: targetReference,
      }),
    ).resolves.toBe('APPLIED');
    const target = await client.internalUser.findUniqueOrThrow({ where: { id: targetId } });
    expect(target.authorizationVersion).toBe(2);
    expect(target.version).toBe(2);
    const listed = await repository.listAssignments(targetReference, { limit: 1 });
    expect(listed?.items[0]?.reference).toBe(assignmentId);

    await expect(
      repository.replaceAdminAssignmentScopes({
        assignmentReference: assignmentId,
        audit: audits('AUTH_ADMIN_ASSIGNMENT_SCOPE_CHANGED', assignmentId),
        changedById: actorId,
        expectedVersion: 0,
        reasonCode: 'SCOPE_CORRECTION',
        scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
      }),
    ).resolves.toBe('CONFLICT');
    expect(
      await client.auditEvent.count({
        where: { action: 'AUTH_ADMIN_CONFLICT_REJECTED', targetId: assignmentId },
      }),
    ).toBe(1);
    expect(
      (
        await client.userAssignment.findUniqueOrThrow({
          where: { administrationReference: assignmentId },
        })
      ).version,
    ).toBe(1);
  });

  it('deactivates an identity and invalidates its active sessions transactionally', async () => {
    const userId = randomUUID();
    const identityId = randomUUID();
    const identityReference = randomUUID();
    await client.internalUser.create({
      data: {
        externalIdentities: {
          create: {
            administrationReference: identityReference,
            externalSubjectId: randomUUID(),
            id: identityId,
            provider: 'MICROSOFT_ENTRA',
            tenantId: randomUUID(),
          },
        },
        id: userId,
      },
    });
    const createdAt = new Date();
    const sessionId = randomUUID();
    await client.authSession.create({
      data: {
        absoluteExpiresAt: new Date(createdAt.getTime() + 3_600_000),
        authenticationStrength: 'MFA',
        authorizationVersionAtIssue: 1,
        baselineAuthenticationStrength: 'MFA',
        createdAt,
        createdCorrelationId: `correlation-${randomUUID()}`,
        createdRequestId: `request-${randomUUID()}`,
        csrfTokenHash: 'a'.repeat(64),
        externalIdentityId: identityId,
        id: sessionId,
        idleExpiresAt: new Date(createdAt.getTime() + 1_800_000),
        internalUserId: userId,
        lastSeenAt: createdAt,
        locale: 'en',
        rotatedAt: createdAt,
        securityStampAtIssue: 1,
        sessionReference: randomUUID(),
        tokenHash: randomUUID().replaceAll('-', '').padEnd(64, '0'),
      },
    });
    await expect(
      repository.setIdentityStatus({
        actorInternalUserId: userId,
        audit: audits('AUTH_ADMIN_IDENTITY_DEACTIVATED', identityReference),
        changedAt: new Date(),
        expectedVersion: 1,
        identityReference,
        reasonCode: 'SECURITY_RESPONSE',
        status: 'INACTIVE',
      }),
    ).resolves.toBe('APPLIED');
    expect(
      (await client.authSession.findUniqueOrThrow({ where: { id: sessionId } })).revokedAt,
    ).not.toBeNull();
    expect(
      (await client.externalIdentity.findUniqueOrThrow({ where: { id: identityId } })).version,
    ).toBe(2);
    expect(identityReference).not.toBe(identityId);
  });

  it('prevents removal of the final effective Super Admin path and audits the rejection', async () => {
    const userId = randomUUID();
    const userReference = randomUUID();
    const identityId = randomUUID();
    await client.internalUser.create({
      data: {
        administrationReference: userReference,
        externalIdentities: {
          create: {
            externalSubjectId: randomUUID(),
            id: identityId,
            provider: 'MICROSOFT_ENTRA',
            tenantId: randomUUID(),
          },
        },
        id: userId,
      },
    });
    const assignmentId = randomUUID();
    await expect(
      repository.createAdminAssignment({
        assignmentReference: assignmentId,
        audit: audits('AUTH_ADMIN_ASSIGNMENT_CREATED', assignmentId),
        createdById: userId,
        directPermissionCodes: [],
        effectiveFrom: new Date(Date.now() - 1_000),
        expectedUserVersion: 1,
        reasonCode: 'ACCESS_APPROVED',
        roleCode: 'SUPER_ADMIN',
        scopes: [{ type: 'GLOBAL' }],
        userReference,
      }),
    ).resolves.toBe('APPLIED');
    const competingAdministrators = await client.internalUser.findMany({
      select: { administrationReference: true, id: true, version: true },
      where: {
        id: { not: userId },
        status: 'ACTIVE',
        externalIdentities: { some: { status: 'ACTIVE' } },
        assignments: {
          some: {
            effectiveFrom: { lte: new Date() },
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            role: { code: 'SUPER_ADMIN', status: 'ACTIVE' },
            scopes: { some: { scopeReferenceId: null, scopeType: 'GLOBAL' } },
            status: 'ACTIVE',
          },
        },
        explicitDenies: {
          none: {
            effectiveFrom: { lte: new Date() },
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            permission: { code: { in: ['permission.assign', 'role.manage', 'user.manage'] } },
            revokedAt: null,
            scopeReferenceId: null,
            scopeType: 'GLOBAL',
          },
        },
      },
    });
    const isolationDenies: string[] = [];
    for (const administrator of competingAdministrators) {
      const denyId = randomUUID();
      await expect(
        repository.createAdminDeny({
          audit: audits('AUTH_ADMIN_EXPLICIT_DENY_CREATED', denyId),
          createdById: userId,
          denyReference: denyId,
          effectiveFrom: new Date(Date.now() - 1_000),
          expectedUserVersion: administrator.version,
          permissionCode: 'user.manage',
          reasonCode: 'POLICY_EXCEPTION',
          scope: { type: 'GLOBAL' },
          userReference: administrator.administrationReference,
        }),
      ).resolves.toBe('APPLIED');
      isolationDenies.push(denyId);
    }
    const current = await client.internalUser.findUniqueOrThrow({ where: { id: userId } });
    await expect(
      repository.setUserStatus({
        actorInternalUserId: userId,
        audit: audits('AUTH_ADMIN_USER_DISABLED', userReference),
        changedAt: new Date(),
        expectedVersion: current.version,
        reasonCode: 'EMPLOYMENT_ENDED',
        status: 'DISABLED',
        userReference,
      }),
    ).resolves.toBe('LAST_SUPER_ADMIN');
    expect((await client.internalUser.findUniqueOrThrow({ where: { id: userId } })).status).toBe(
      'ACTIVE',
    );
    expect(
      await client.auditEvent.count({
        where: {
          action: 'AUTH_ADMIN_LAST_SUPER_ADMIN_PROTECTION_TRIGGERED',
          targetId: userReference,
        },
      }),
    ).toBe(1);
    for (const denyId of isolationDenies) {
      await expect(
        repository.revokeAdminDeny({
          audit: audits('AUTH_ADMIN_EXPLICIT_DENY_REVOKED', denyId),
          denyReference: denyId,
          expectedVersion: 1,
          reasonCode: 'ACCESS_RESTORED',
          revokedAt: new Date(),
          revokedById: userId,
        }),
      ).resolves.toBe('APPLIED');
    }
  });

  it('paginates opaque user references without exposing identity attributes', async () => {
    const references = [randomUUID(), randomUUID(), randomUUID()].sort();
    const internalIds = [randomUUID(), randomUUID(), randomUUID()];
    const users = references.map((administrationReference, index) => {
      const id = internalIds[index];
      if (id === undefined) throw new Error('Expected a paired internal ID.');
      return {
        administrationReference,
        disabledAt: new Date(),
        disabledReasonCode: 'TEST_FIXTURE',
        id,
        status: 'DISABLED' as const,
      };
    });
    await client.internalUser.createMany({
      data: users,
    });

    const first = await repository.listUsers({ limit: 1, status: 'DISABLED' });
    expect(first.items).toHaveLength(1);
    expect(first.nextCursor).toBe(first.items[0]?.reference);
    expect(JSON.stringify(first)).not.toMatch(/email|externalSubjectId|tenantId|phone|token/iu);
    expect(internalIds).not.toContain(first.items[0]?.reference);
    if (first.nextCursor === undefined) throw new Error('Expected a next cursor.');

    const second = await repository.listUsers({
      cursor: first.nextCursor,
      limit: 1,
      status: 'DISABLED',
    });
    expect(second.items).toHaveLength(1);
    expect(second.items[0]?.reference).not.toBe(first.items[0]?.reference);
  });

  it('creates, evaluates, and revokes explicit deny and doctor eligibility records', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    const targetReference = randomUUID();
    await client.internalUser.createMany({
      data: [{ id: actorId }, { administrationReference: targetReference, id: targetId }],
    });
    const assignmentId = randomUUID();
    const effectiveFrom = new Date(Date.now() - 1_000);
    await expect(
      repository.createAdminAssignment({
        assignmentReference: assignmentId,
        audit: audits('AUTH_ADMIN_ASSIGNMENT_CREATED', assignmentId),
        createdById: actorId,
        directPermissionCodes: [],
        effectiveFrom,
        expectedUserVersion: 1,
        reasonCode: 'ACCESS_APPROVED',
        roleCode: 'GENERAL_MANAGER',
        scopes: [{ type: 'GLOBAL' }],
        userReference: targetReference,
      }),
    ).resolves.toBe('APPLIED');

    const eligibilityId = randomUUID();
    await expect(
      repository.createAdminDoctorEligibility({
        audit: audits('AUTH_ADMIN_DOCTOR_ELIGIBILITY_GRANTED', eligibilityId),
        createdById: actorId,
        effectiveFrom,
        eligibilityReference: eligibilityId,
        expectedUserVersion: 2,
        reasonCode: 'ACCESS_APPROVED',
        userReference: targetReference,
      }),
    ).resolves.toBe('APPLIED');

    const denyId = randomUUID();
    await expect(
      repository.createAdminDeny({
        audit: audits('AUTH_ADMIN_EXPLICIT_DENY_CREATED', denyId),
        createdById: actorId,
        denyReference: denyId,
        effectiveFrom,
        expectedUserVersion: 3,
        permissionCode: 'report.export',
        reasonCode: 'POLICY_EXCEPTION',
        scope: { type: 'GLOBAL' },
        userReference: targetReference,
      }),
    ).resolves.toBe('APPLIED');

    const effective = await repository.findEffectiveAccess(targetReference, new Date());
    expect(effective?.doctorDataEligible).toBe(true);
    expect(effective?.applicableDenies.map((deny) => deny.reference)).toContain(denyId);
    expect(effective?.effectivePermissionCodes).not.toContain('report.export');

    await expect(
      repository.revokeAdminDeny({
        audit: audits('AUTH_ADMIN_EXPLICIT_DENY_REVOKED', denyId),
        denyReference: denyId,
        expectedVersion: 1,
        reasonCode: 'ACCESS_RESTORED',
        revokedAt: new Date(),
        revokedById: actorId,
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.revokeAdminDoctorEligibility({
        audit: audits('AUTH_ADMIN_DOCTOR_ELIGIBILITY_REVOKED', eligibilityId),
        eligibilityReference: eligibilityId,
        expectedVersion: 1,
        reasonCode: 'ACCESS_REMOVED',
        revokedAt: new Date(),
        revokedById: actorId,
      }),
    ).resolves.toBe('APPLIED');

    expect(
      (
        await client.explicitDeny.findUniqueOrThrow({
          where: { administrationReference: denyId },
        })
      ).version,
    ).toBe(2);
    expect(
      (
        await client.doctorDataEligibility.findUniqueOrThrow({
          where: { administrationReference: eligibilityId },
        })
      ).status,
    ).toBe('REVOKED');
    expect(
      await client.auditEvent.count({
        where: {
          action: {
            in: [
              'AUTH_ADMIN_EXPLICIT_DENY_CREATED',
              'AUTH_ADMIN_EXPLICIT_DENY_REVOKED',
              'AUTH_ADMIN_DOCTOR_ELIGIBILITY_GRANTED',
              'AUTH_ADMIN_DOCTOR_ELIGIBILITY_REVOKED',
            ],
          },
        },
      }),
    ).toBeGreaterThanOrEqual(4);
  });

  it('serializes concurrent writes and accepts only one mutation at a user version', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    const targetReference = randomUUID();
    await client.internalUser.createMany({
      data: [{ id: actorId }, { administrationReference: targetReference, id: targetId }],
    });
    const create = (assignmentId: string): Promise<AdministrationMutationResult> =>
      repository.createAdminAssignment({
        assignmentReference: assignmentId,
        audit: audits('AUTH_ADMIN_ASSIGNMENT_CREATED', assignmentId),
        createdById: actorId,
        directPermissionCodes: [],
        effectiveFrom: new Date(Date.now() - 1_000),
        expectedUserVersion: 1,
        reasonCode: 'ACCESS_APPROVED',
        roleCode: 'DEPARTMENT_MANAGER',
        scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
        userReference: targetReference,
      });

    const results = await Promise.all([create(randomUUID()), create(randomUUID())]);
    expect(results.sort()).toEqual(['APPLIED', 'CONFLICT']);
    expect(await client.userAssignment.count({ where: { internalUserId: targetId } })).toBe(1);
    expect(
      await client.auditEvent.count({
        where: { action: 'AUTH_ADMIN_CONFLICT_REJECTED', outcome: 'DENIED' },
      }),
    ).toBeGreaterThanOrEqual(1);
  });

  it('rolls back the business mutation when its success audit cannot be persisted', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    const targetReference = randomUUID();
    const assignmentId = randomUUID();
    const duplicateEventId = randomUUID();
    await client.internalUser.createMany({
      data: [{ id: actorId }, { administrationReference: targetReference, id: targetId }],
    });
    await client.auditEvent.create({
      data: {
        action: 'AUTH_ADMIN_ASSIGNMENT_CREATED',
        actorType: 'STAFF',
        authenticationStrength: 'STEP_UP_VERIFIED',
        correlationId: `correlation-${randomUUID()}`,
        id: duplicateEventId,
        occurredAtUtc: new Date(),
        outcome: 'SUCCESS',
        requestId: `request-${randomUUID()}`,
        safeMetadata: { state: 'EXISTING' },
        schemaVersion: 1,
        sourceChannel: 'API',
        targetId: assignmentId,
        targetType: 'integration_fixture',
      },
    });
    const auditSet = audits('AUTH_ADMIN_ASSIGNMENT_CREATED', assignmentId);

    await expect(
      repository.createAdminAssignment({
        assignmentReference: assignmentId,
        audit: { ...auditSet, success: { ...auditSet.success, eventId: duplicateEventId } },
        createdById: actorId,
        directPermissionCodes: [],
        effectiveFrom: new Date(Date.now() - 1_000),
        expectedUserVersion: 1,
        reasonCode: 'ACCESS_APPROVED',
        roleCode: 'DEPARTMENT_MANAGER',
        scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
        userReference: targetReference,
      }),
    ).rejects.toThrow();

    expect(
      await client.userAssignment.count({
        where: { administrationReference: assignmentId },
      }),
    ).toBe(0);
    expect((await client.internalUser.findUniqueOrThrow({ where: { id: targetId } })).version).toBe(
      1,
    );
  });
});
