import { randomUUID } from 'node:crypto';

import { appendAuditEvent } from './authorization.repository';
import { createPrismaClient } from './prisma-client';

export interface PilotStaffProvisioningInput {
  readonly databaseUrl: string;
  readonly entraObjectId: string;
  readonly entraTenantId: string;
}

export type PilotStaffProvisioningResult = 'ALREADY_PROVISIONED' | 'PROVISIONED';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export const provisionFirstPilotStaff = async (
  input: PilotStaffProvisioningInput,
): Promise<PilotStaffProvisioningResult> => {
  if (!uuidPattern.test(input.entraTenantId) || !uuidPattern.test(input.entraObjectId)) {
    throw new Error('Entra tenant and object identifiers must be UUIDs.');
  }
  const client = createPrismaClient(input.databaseUrl);
  try {
    return await client.$transaction(
      async (transaction) => {
        await transaction.$executeRaw`SELECT pg_advisory_xact_lock(7311004)`;
        const identity = await transaction.externalIdentity.findUnique({
          include: { internalUser: true },
          where: {
            provider_tenantId_externalSubjectId: {
              externalSubjectId: input.entraObjectId,
              provider: 'MICROSOFT_ENTRA',
              tenantId: input.entraTenantId,
            },
          },
        });
        if (identity?.status !== 'ACTIVE' || identity.internalUser.status !== 'ACTIVE') {
          throw new Error(
            'No active JIT-provisioned Medar identity matches the supplied immutable Entra identifiers. Sign in once first.',
          );
        }
        const existing = await transaction.userAssignment.findFirst({
          include: { role: true, scopes: true },
          where: { internalUserId: identity.internalUserId, status: 'ACTIVE' },
        });
        if (existing !== null) {
          if (
            existing.role.code === 'SUPER_ADMIN' &&
            existing.scopes.some((scope) => scope.scopeType === 'GLOBAL')
          ) {
            return 'ALREADY_PROVISIONED';
          }
          throw new Error(
            'The target identity already has an assignment; use the authenticated administration workflow.',
          );
        }
        const activeAssignmentCount = await transaction.userAssignment.count({
          where: { status: 'ACTIVE' },
        });
        if (activeAssignmentCount !== 0) {
          throw new Error(
            'First-user provisioning is closed because an active staff assignment already exists.',
          );
        }
        const role = await transaction.role.findUnique({ where: { code: 'SUPER_ADMIN' } });
        if (role?.status !== 'ACTIVE') {
          throw new Error(
            'Canonical authorization seed is missing or inactive. Run the canonical seed first.',
          );
        }
        const now = new Date();
        await transaction.userAssignment.create({
          data: {
            administrationReference: randomUUID(),
            createdById: identity.internalUserId,
            effectiveFrom: now,
            internalUserId: identity.internalUserId,
            roleId: role.id,
            scopes: { create: { scopeType: 'GLOBAL' } },
          },
        });
        await transaction.internalUser.update({
          data: { authorizationVersion: { increment: 1 }, version: { increment: 1 } },
          where: { id: identity.internalUserId },
        });
        const eventId = randomUUID();
        await appendAuditEvent(transaction, {
          action: 'AUTH_FIRST_PILOT_STAFF_PROVISIONED',
          actorType: 'SYSTEM',
          authenticationStrength: 'STANDARD',
          correlationId: eventId,
          eventId,
          occurredAtUtc: now,
          outcome: 'SUCCESS',
          reasonCode: 'PILOT_FIRST_USER_BOOTSTRAP',
          requestId: eventId,
          safeMetadata: { roleCode: 'SUPER_ADMIN', scopeTypes: ['GLOBAL'], state: 'APPLIED' },
          sourceChannel: 'WORKER',
          targetId: identity.internalUserId,
          targetType: 'InternalUser',
        });
        return 'PROVISIONED';
      },
      { isolationLevel: 'Serializable' },
    );
  } finally {
    await client.$disconnect();
  }
};
