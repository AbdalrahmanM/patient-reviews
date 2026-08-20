import { randomUUID } from 'node:crypto';

import { assertSafeAuthorizationAuditMetadata } from '@medar/security';
import type {
  AuthorizationAdministrationRepository,
  AuthorizationAuditInput,
  AuthorizationSnapshot,
  CreateDoctorEligibilityPersistenceInput,
  CreateExplicitDenyPersistenceInput,
  CreateInternalUserIdentityPersistenceInput,
  DisableInternalUserPersistenceInput,
  ExpireAssignmentPersistenceInput,
  GrantAssignmentPersistenceInput,
  RevokeAssignmentPersistenceInput,
  ScopeReference,
} from '@medar/types';

import { type Prisma, type PrismaClient } from './generated/prisma/client';

const toScopeReference = (scope: {
  readonly scopeReferenceId: string | null;
  readonly scopeType: ScopeReference['type'];
}): ScopeReference =>
  scope.scopeReferenceId === null
    ? { type: scope.scopeType }
    : { referenceId: scope.scopeReferenceId, type: scope.scopeType };

export class PrismaAuthorizationRepository implements AuthorizationAdministrationRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async findAuthorizationSnapshot(
    internalUserId: string,
  ): Promise<AuthorizationSnapshot | undefined> {
    const user = await this.client.internalUser.findUnique({
      include: {
        assignments: {
          include: {
            permissionGrants: { include: { permission: true } },
            role: {
              include: {
                rolePermissions: { include: { permission: true } },
              },
            },
            scopes: true,
          },
        },
        doctorEligibility: true,
        explicitDenies: { include: { permission: true } },
      },
      where: { id: internalUserId },
    });

    if (user === null) {
      return undefined;
    }

    return {
      assignments: user.assignments.map((assignment) => ({
        directPermissionCodes: assignment.permissionGrants.map((grant) => grant.permission.code),
        effectiveFrom: assignment.effectiveFrom,
        ...(assignment.expiresAt === null ? {} : { expiresAt: assignment.expiresAt }),
        id: assignment.id,
        ...(assignment.revokedAt === null ? {} : { revokedAt: assignment.revokedAt }),
        roleCode: assignment.role.code,
        rolePermissionCodes: assignment.role.rolePermissions.map(
          (rolePermission) => rolePermission.permission.code,
        ),
        scopes: assignment.scopes.map(toScopeReference),
        status: assignment.status,
      })),
      doctorEligibility: user.doctorEligibility.map((eligibility) => ({
        effectiveFrom: eligibility.effectiveFrom,
        ...(eligibility.expiresAt === null ? {} : { expiresAt: eligibility.expiresAt }),
        ...(eligibility.revokedAt === null ? {} : { revokedAt: eligibility.revokedAt }),
        status: eligibility.status,
      })),
      explicitDenies: user.explicitDenies.map((deny) => ({
        effectiveFrom: deny.effectiveFrom,
        ...(deny.expiresAt === null ? {} : { expiresAt: deny.expiresAt }),
        permissionCode: deny.permission.code,
        ...(deny.revokedAt === null ? {} : { revokedAt: deny.revokedAt }),
        scope: toScopeReference(deny),
      })),
      internalUserId: user.id,
      userStatus: user.status,
    };
  }

  public async appendAuditEvent(input: AuthorizationAuditInput): Promise<void> {
    assertSafeAuthorizationAuditMetadata(input.safeMetadata);
    await this.client.$transaction(async (transaction) => {
      await appendAuditEvent(transaction, input);
    });
  }

  public async grantAssignment(input: GrantAssignmentPersistenceInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await validateContextTargets(transaction, input.scopes);
      const role = await transaction.role.findUniqueOrThrow({ where: { code: input.roleCode } });
      const permissions = await transaction.permission.findMany({
        where: { code: { in: [...input.directPermissionCodes] }, status: 'ACTIVE' },
      });
      if (permissions.length !== input.directPermissionCodes.length) {
        throw new Error('One or more direct permissions are not canonical active permissions.');
      }

      await transaction.userAssignment.create({
        data: {
          createdById: input.createdById,
          effectiveFrom: input.effectiveFrom,
          ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
          id: input.assignmentId,
          internalUserId: input.internalUserId,
          permissionGrants: {
            create: permissions.map((permission) => ({
              createdById: input.createdById,
              permissionId: permission.id,
              reasonCode: input.directPermissionReasonCode ?? 'EXPLICIT_ASSIGNMENT_GRANT',
            })),
          },
          roleId: role.id,
          scopes: {
            create: input.scopes.map((scope) => ({
              ...(scope.referenceId === undefined ? {} : { scopeReferenceId: scope.referenceId }),
              scopeType: scope.type,
            })),
          },
        },
      });
      await transaction.internalUser.update({
        data: { authorizationVersion: { increment: 1 } },
        where: { id: input.internalUserId },
      });
      await appendAuditEvent(transaction, input.audit);
      await appendAuditEvent(transaction, freshnessAudit(input.audit, input.internalUserId));
    });
  }

  public async revokeAssignment(input: RevokeAssignmentPersistenceInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      const assignment = await transaction.userAssignment.findUniqueOrThrow({
        select: { internalUserId: true },
        where: { id: input.assignmentId },
      });
      const result = await transaction.userAssignment.updateMany({
        data: {
          revocationReasonCode: input.reasonCode,
          revokedAt: input.revokedAt,
          revokedById: input.revokedById,
          status: 'REVOKED',
          version: { increment: 1 },
        },
        where: { id: input.assignmentId, status: 'ACTIVE' },
      });
      if (result.count !== 1) {
        throw new Error('Assignment is not active.');
      }
      await transaction.internalUser.update({
        data: { authorizationVersion: { increment: 1 } },
        where: { id: assignment.internalUserId },
      });
      await appendAuditEvent(transaction, input.audit);
      await appendAuditEvent(transaction, freshnessAudit(input.audit, assignment.internalUserId));
    });
  }

  public async expireAssignment(input: ExpireAssignmentPersistenceInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      const assignment = await transaction.userAssignment.findUniqueOrThrow({
        select: { internalUserId: true },
        where: { id: input.assignmentId },
      });
      const result = await transaction.userAssignment.updateMany({
        data: { status: 'EXPIRED', version: { increment: 1 } },
        where: {
          expiresAt: { lte: input.expiredAt },
          id: input.assignmentId,
          status: 'ACTIVE',
        },
      });
      if (result.count !== 1) {
        throw new Error('Assignment is not eligible for expiry reconciliation.');
      }
      await transaction.internalUser.update({
        data: { authorizationVersion: { increment: 1 } },
        where: { id: assignment.internalUserId },
      });
      await appendAuditEvent(transaction, input.audit);
      await appendAuditEvent(transaction, freshnessAudit(input.audit, assignment.internalUserId));
    });
  }

  public async createExplicitDeny(input: CreateExplicitDenyPersistenceInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await validateContextTargets(transaction, [input.scope]);
      const permission = await transaction.permission.findUniqueOrThrow({
        where: { code: input.permissionCode },
      });
      await transaction.explicitDeny.create({
        data: {
          createdById: input.createdById,
          effectiveFrom: input.effectiveFrom,
          ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
          id: input.denyId,
          internalUserId: input.internalUserId,
          permissionId: permission.id,
          reasonCode: input.reasonCode,
          ...(input.scope.referenceId === undefined
            ? {}
            : { scopeReferenceId: input.scope.referenceId }),
          scopeType: input.scope.type,
        },
      });
      await transaction.internalUser.update({
        data: { authorizationVersion: { increment: 1 } },
        where: { id: input.internalUserId },
      });
      await appendAuditEvent(transaction, input.audit);
      await appendAuditEvent(transaction, freshnessAudit(input.audit, input.internalUserId));
    });
  }

  public async createDoctorEligibility(
    input: CreateDoctorEligibilityPersistenceInput,
  ): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.doctorDataEligibility.create({
        data: {
          createdById: input.createdById,
          effectiveFrom: input.effectiveFrom,
          ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
          id: input.eligibilityId,
          internalUserId: input.internalUserId,
          reasonCode: input.reasonCode,
        },
      });
      await transaction.internalUser.update({
        data: { authorizationVersion: { increment: 1 } },
        where: { id: input.internalUserId },
      });
      await appendAuditEvent(transaction, input.audit);
      await appendAuditEvent(transaction, freshnessAudit(input.audit, input.internalUserId));
    });
  }

  public async disableInternalUser(input: DisableInternalUserPersistenceInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      const result = await transaction.internalUser.updateMany({
        data: {
          disabledAt: input.disabledAt,
          disabledReasonCode: input.reasonCode,
          status: 'DISABLED',
          authorizationVersion: { increment: 1 },
          securityStamp: { increment: 1 },
          sessionsValidAfter: input.disabledAt,
          version: { increment: 1 },
        },
        where: { id: input.internalUserId, status: 'ACTIVE' },
      });
      if (result.count !== 1) {
        throw new Error('Internal user is not active.');
      }
      await appendAuditEvent(transaction, input.audit);
      await appendAuditEvent(transaction, freshnessAudit(input.audit, input.internalUserId));
      await appendAuditEvent(
        transaction,
        freshnessAudit(input.audit, input.internalUserId, 'AUTH_SECURITY_STAMP_CHANGED'),
      );
    });
  }

  public async createInternalUserWithIdentity(
    input: CreateInternalUserIdentityPersistenceInput,
  ): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.internalUser.create({
        data: {
          externalIdentities: {
            create: {
              externalSubjectId: input.externalSubjectId,
              id: input.externalIdentityId,
              provider: 'MICROSOFT_ENTRA',
              tenantId: input.tenantId,
            },
          },
          id: input.internalUserId,
        },
      });
      await appendAuditEvent(transaction, input.audit);
    });
  }
}

const validateContextTargets = async (
  transaction: Prisma.TransactionClient,
  scopes: readonly ScopeReference[],
): Promise<void> => {
  const references = scopes.flatMap((scope) =>
    scope.type === 'CONTEXT' && scope.referenceId !== undefined ? [scope.referenceId] : [],
  );
  if (references.length === 0) return;
  const count = await transaction.governedDistributionContext.count({
    where: {
      active: true,
      administrationReference: { in: references },
      type: { in: ['HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT'] },
    },
  });
  if (count !== new Set(references).size) throw new Error('INVALID_CONTEXT_SCOPE_TARGET');
};

const freshnessAudit = (
  source: AuthorizationAuditInput,
  targetId: string,
  action = 'AUTH_AUTHORIZATION_VERSION_CHANGED',
): AuthorizationAuditInput => ({
  ...source,
  action,
  eventId: randomUUID(),
  safeMetadata: { state: 'FRESHNESS_CHANGED' },
  targetId,
  targetType: 'InternalUser',
});

export const appendAuditEvent = async (
  transaction: Prisma.TransactionClient,
  input: AuthorizationAuditInput,
): Promise<void> => {
  assertSafeAuthorizationAuditMetadata(input.safeMetadata);
  await transaction.auditEvent.create({
    data: {
      action: input.action,
      actorId: input.actorId ?? null,
      actorType: input.actorType,
      authenticationStrength: input.authenticationStrength ?? null,
      correlationId: input.correlationId,
      id: input.eventId,
      occurredAtUtc: input.occurredAtUtc,
      outcome: input.outcome,
      reasonCode: input.reasonCode ?? null,
      requestId: input.requestId,
      safeMetadata: input.safeMetadata,
      schemaVersion: 1,
      scopeId: input.scope?.referenceId ?? null,
      scopeType: input.scope?.type ?? null,
      sourceChannel: input.sourceChannel,
      targetId: input.targetId ?? null,
      targetType: input.targetType,
      outbox: {
        create: {
          availableAt: input.occurredAtUtc,
          destinationContract: 'audit-sink.v1',
        },
      },
    },
  });
};
