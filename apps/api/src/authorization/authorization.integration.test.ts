import { randomUUID } from 'node:crypto';

import { DatabaseClient, seedCanonicalAuthorization } from '@medar/database';
import type { AuthorizationAuditInput, VerifiedRequestPrincipal } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AuthorizationAdministrationService } from '../users/authorization-administration.service';

import { AuthenticationStrengthPolicy } from './authentication-strength.policy';
import { AuthorizationService } from './authorization.service';
import { DoctorDataPolicy } from './doctor-data.policy';
import { PermissionPolicy } from './permission.policy';
import { ScopePolicy } from './scope.policy';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (integrationDatabaseUrl === undefined || !/phase3a|test/i.test(integrationDatabaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated Phase 3A test database.');
}

const database = new DatabaseClient(integrationDatabaseUrl);
const now = new Date('2026-08-02T12:00:00.000Z');
const administration = new AuthorizationAdministrationService(database);
const authorization = new AuthorizationService(
  database,
  { now: () => now },
  new PermissionPolicy(),
  new ScopePolicy(),
  new DoctorDataPolicy(),
  new AuthenticationStrengthPolicy(),
);

const identityAudit = (internalUserId: string): AuthorizationAuditInput => ({
  action: 'identity.user_provisioned',
  actorType: 'SYSTEM',
  correlationId: `correlation-${randomUUID()}`,
  eventId: randomUUID(),
  occurredAtUtc: now,
  outcome: 'SUCCESS',
  requestId: `request-${randomUUID()}`,
  safeMetadata: { state: 'ACTIVE' },
  sourceChannel: 'INTEGRATION',
  targetId: internalUserId,
  targetType: 'internal_user',
});

const provision = async (internalUserId: string): Promise<void> => {
  await database.createInternalUserWithIdentity({
    audit: identityAudit(internalUserId),
    externalIdentityId: randomUUID(),
    externalSubjectId: randomUUID(),
    internalUserId,
    tenantId: randomUUID(),
  });
};

const evaluation = (
  principal: VerifiedRequestPrincipal,
  permission: string,
  departmentId: string,
  doctorData = false,
): ReturnType<AuthorizationService['evaluate']> =>
  authorization.evaluate({
    correlationId: `correlation-${randomUUID()}`,
    principal,
    requestId: `request-${randomUUID()}`,
    requirement: { auditSuccess: true, doctorData, permission },
    resourceScope: { departmentId },
    sourceChannel: 'API',
  });

describe('PostgreSQL-backed authorization boundary', () => {
  beforeAll(async () => {
    await seedCanonicalAuthorization(integrationDatabaseUrl);
    await database.connect();
  });

  afterAll(async () => {
    await database.disconnect();
  });

  it('enforces persisted role, scope, explicit deny, and doctor eligibility together', async () => {
    const actorId = randomUUID();
    const userId = randomUUID();
    const departmentA = randomUUID();
    const departmentB = randomUUID();
    await provision(actorId);
    await provision(userId);

    const context = {
      actorInternalUserId: actorId,
      authenticationStrength: 'STEP_UP_VERIFIED' as const,
      correlationId: `correlation-${randomUUID()}`,
      requestId: `request-${randomUUID()}`,
    };
    await administration.grantAssignment(
      {
        assignmentId: randomUUID(),
        effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
        internalUserId: userId,
        reasonCode: 'APPROVED_DEPARTMENT_ACCESS',
        roleCode: 'GENERAL_MANAGER',
        scopes: [{ referenceId: departmentA, type: 'DEPARTMENT' }],
      },
      context,
    );

    const principal: VerifiedRequestPrincipal = {
      authenticationStrength: 'STEP_UP_VERIFIED',
      internalUserId: userId,
      kind: 'VERIFIED_INTERNAL',
    };
    expect((await evaluation(principal, 'department.read', departmentA)).code).toBe('ALLOW');
    expect((await evaluation(principal, 'department.read', departmentB)).code).toBe('DENY_SCOPE');
    expect((await evaluation(principal, 'doctor_response.read', departmentA, true)).code).toBe(
      'DENY_DOCTOR_ELIGIBILITY',
    );

    await administration.createDoctorEligibility(
      {
        effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
        eligibilityId: randomUUID(),
        internalUserId: userId,
        reasonCode: 'APPROVED_DOCTOR_DATA',
      },
      context,
    );
    expect((await evaluation(principal, 'doctor_response.read', departmentA, true)).code).toBe(
      'ALLOW',
    );

    await administration.createExplicitDeny(
      {
        denyId: randomUUID(),
        effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
        internalUserId: userId,
        permissionCode: 'response.read',
        reasonCode: 'APPROVED_RESTRICTION',
        scope: { referenceId: departmentA, type: 'DEPARTMENT' },
      },
      context,
    );
    expect((await evaluation(principal, 'response.read', departmentA)).code).toBe('DENY_EXPLICIT');
  });
});
