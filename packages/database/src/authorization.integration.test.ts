import { randomUUID } from 'node:crypto';

import type { AuthorizationAuditInput } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaAuthorizationRepository } from './authorization.repository';
import { seedCanonicalAuthorization } from './canonical-seed';
import { createPrismaClient } from './prisma-client';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (integrationDatabaseUrl === undefined || !/phase3a|test/i.test(integrationDatabaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated Phase 3A test database.');
}

const client = createPrismaClient(integrationDatabaseUrl);
const repository = new PrismaAuthorizationRepository(client);

const audit = (
  action: string,
  targetId: string,
  eventId = randomUUID(),
): AuthorizationAuditInput => ({
  action,
  actorType: 'SYSTEM',
  correlationId: `correlation-${randomUUID()}`,
  eventId,
  occurredAtUtc: new Date(),
  outcome: 'SUCCESS',
  requestId: `request-${randomUUID()}`,
  safeMetadata: { state: 'ACTIVE' },
  sourceChannel: 'WORKER',
  targetId,
  targetType: 'integration_fixture',
});

describe('PostgreSQL identity, authorization, seed, and audit persistence', () => {
  beforeAll(async () => {
    await client.$connect();
  });

  afterAll(async () => {
    await client.$disconnect();
  });

  it('has the reviewed Phase 3A migration applied successfully', async () => {
    const migrations = await client.$queryRaw<
      readonly { finished_at: Date | null; migration_name: string }[]
    >`SELECT migration_name, finished_at FROM "_prisma_migrations" WHERE migration_name = '20260802123851_phase_3a_identity_authorization'`;
    expect(migrations).toHaveLength(1);
    expect(migrations[0]?.finished_at).not.toBeNull();
  });

  it('seeds the complete canonical catalog idempotently without a user', async () => {
    const usersBefore = await client.internalUser.count();
    const first = await seedCanonicalAuthorization(integrationDatabaseUrl);
    const second = await seedCanonicalAuthorization(integrationDatabaseUrl);
    expect(second).toEqual(first);
    expect(second).toEqual({ permissionCount: 37, roleCount: 5, rolePermissionCount: 59 });
    expect(await client.role.count({ where: { isSystem: true } })).toBe(5);
    expect(await client.permission.count({ where: { isSystem: true } })).toBe(37);
    expect(await client.internalUser.count()).toBe(usersBefore);
  });

  it('enforces role and permission code uniqueness', async () => {
    await expect(
      client.role.create({
        data: { code: 'SUPER_ADMIN', isSystem: false, name: 'Synthetic duplicate' },
      }),
    ).rejects.toThrow();
    await expect(
      client.permission.create({
        data: {
          code: 'department.read',
          dataClass: 'CONFIDENTIAL',
          description: 'Synthetic duplicate',
          isSystem: false,
        },
      }),
    ).rejects.toThrow();
  });

  it('atomically creates an internal user and unique immutable external identity link', async () => {
    const tenantId = randomUUID();
    const externalSubjectId = randomUUID();
    const firstUserId = randomUUID();
    await repository.createInternalUserWithIdentity({
      audit: audit('identity.user_provisioned', firstUserId),
      externalIdentityId: randomUUID(),
      externalSubjectId,
      internalUserId: firstUserId,
      tenantId,
    });

    const secondUserId = randomUUID();
    await expect(
      repository.createInternalUserWithIdentity({
        audit: audit('identity.user_provisioned', secondUserId),
        externalIdentityId: randomUUID(),
        externalSubjectId,
        internalUserId: secondUserId,
        tenantId,
      }),
    ).rejects.toThrow();
    expect(await client.internalUser.count({ where: { id: secondUserId } })).toBe(0);
    expect(
      await client.externalIdentity.count({
        where: { externalSubjectId, provider: 'MICROSOFT_ENTRA', tenantId },
      }),
    ).toBe(1);
  });

  it('retrieves active, expired, and revoked assignment state from persisted data', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    await client.internalUser.createMany({ data: [{ id: actorId }, { id: targetId }] });

    const activeId = randomUUID();
    await repository.grantAssignment({
      assignmentId: activeId,
      audit: audit('authorization.assignment_granted', activeId),
      createdById: actorId,
      directPermissionCodes: [],
      effectiveFrom: new Date(Date.now() - 60_000),
      internalUserId: targetId,
      roleCode: 'DEPARTMENT_MANAGER',
      scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
    });
    const revokedId = randomUUID();
    await repository.grantAssignment({
      assignmentId: revokedId,
      audit: audit('authorization.assignment_granted', revokedId),
      createdById: actorId,
      directPermissionCodes: [],
      effectiveFrom: new Date(Date.now() - 60_000),
      internalUserId: targetId,
      roleCode: 'DEPARTMENT_MANAGER',
      scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
    });
    await repository.revokeAssignment({
      assignmentId: revokedId,
      audit: audit('authorization.assignment_revoked', revokedId),
      reasonCode: 'SYNTHETIC_REVOCATION',
      revokedAt: new Date(),
      revokedById: actorId,
    });
    const expiredId = randomUUID();
    const expiredAt = new Date(Date.now() - 1_000);
    await repository.grantAssignment({
      assignmentId: expiredId,
      audit: audit('authorization.assignment_granted', expiredId),
      createdById: actorId,
      directPermissionCodes: [],
      effectiveFrom: new Date(Date.now() - 60_000),
      expiresAt: expiredAt,
      internalUserId: targetId,
      roleCode: 'DEPARTMENT_MANAGER',
      scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
    });
    await repository.expireAssignment({
      assignmentId: expiredId,
      audit: audit('authorization.assignment_expired', expiredId),
      expiredAt: new Date(),
    });

    const snapshot = await repository.findAuthorizationSnapshot(targetId);
    expect(snapshot?.assignments.find((entry) => entry.id === activeId)?.status).toBe('ACTIVE');
    expect(snapshot?.assignments.find((entry) => entry.id === revokedId)?.status).toBe('REVOKED');
    expect(snapshot?.assignments.find((entry) => entry.id === expiredId)?.status).toBe('EXPIRED');
  });

  it('persists scope-aware explicit deny and independent doctor eligibility', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    await client.internalUser.createMany({ data: [{ id: actorId }, { id: targetId }] });
    const departmentId = randomUUID();
    await repository.createExplicitDeny({
      audit: audit('authorization.deny_changed', targetId),
      createdById: actorId,
      denyId: randomUUID(),
      effectiveFrom: new Date(Date.now() - 1_000),
      internalUserId: targetId,
      permissionCode: 'response.read',
      reasonCode: 'SYNTHETIC_DENY',
      scope: { referenceId: departmentId, type: 'DEPARTMENT' },
    });
    await repository.createDoctorEligibility({
      audit: audit('authorization.doctor_eligibility_changed', targetId),
      createdById: actorId,
      effectiveFrom: new Date(Date.now() - 1_000),
      eligibilityId: randomUUID(),
      internalUserId: targetId,
      reasonCode: 'SYNTHETIC_ELIGIBILITY',
    });
    const snapshot = await repository.findAuthorizationSnapshot(targetId);
    expect(snapshot?.explicitDenies).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          permissionCode: 'response.read',
          scope: { referenceId: departmentId, type: 'DEPARTMENT' },
        }),
      ]),
    );
    expect(snapshot?.doctorEligibility).toHaveLength(1);
  });

  it('rolls back assignment mutation when required audit persistence fails', async () => {
    const actorId = randomUUID();
    const targetId = randomUUID();
    await client.internalUser.createMany({ data: [{ id: actorId }, { id: targetId }] });
    const duplicateAuditId = randomUUID();
    await repository.appendAuditEvent(
      audit('authorization.access_denied', targetId, duplicateAuditId),
    );
    const assignmentId = randomUUID();
    await expect(
      repository.grantAssignment({
        assignmentId,
        audit: audit('authorization.assignment_granted', assignmentId, duplicateAuditId),
        createdById: actorId,
        directPermissionCodes: [],
        effectiveFrom: new Date(),
        internalUserId: targetId,
        roleCode: 'DEPARTMENT_MANAGER',
        scopes: [{ referenceId: randomUUID(), type: 'DEPARTMENT' }],
      }),
    ).rejects.toThrow();
    expect(await client.userAssignment.count({ where: { id: assignmentId } })).toBe(0);
  });

  it('rejects prohibited audit metadata and database mutation of append-only events', async () => {
    const eventId = randomUUID();
    await expect(
      repository.appendAuditEvent({
        ...audit('authorization.access_denied', randomUUID(), eventId),
        safeMetadata: { token: 'synthetic-prohibited-value' },
      }),
    ).rejects.toThrow('prohibited');
    expect(await client.auditEvent.count({ where: { id: eventId } })).toBe(0);

    const persistedId = randomUUID();
    await repository.appendAuditEvent(
      audit('authorization.access_denied', randomUUID(), persistedId),
    );
    await expect(
      client.auditEvent.update({
        data: { reasonCode: 'MUTATION_NOT_ALLOWED' },
        where: { id: persistedId },
      }),
    ).rejects.toThrow('append-only');
  });
});
