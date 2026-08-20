import { randomUUID } from 'node:crypto';

import type {
  AdminAssignmentSummary,
  AdminAuthorizationCatalog,
  AdminDenySummary,
  AdminDoctorEligibilitySummary,
  AdminEffectiveAccess,
  AdminIdentitySummary,
  AdministrationMutationResult,
  AdministrationPage,
  AdministrationPageQuery,
  AdministrationRepository,
  AdminSessionMutationInput,
  AdminSessionSummary,
  AdminUserDetail,
  AdminUserListQuery,
  AdminUserSummary,
  AuthorizationAuditInput,
  CreateAdminAssignmentInput,
  CreateAdminDenyInput,
  CreateAdminDoctorEligibilityInput,
  ReplaceAdminAssignmentScopesInput,
  RevokeAdminAssignmentInput,
  RevokeAdminDenyInput,
  RevokeAdminDoctorEligibilityInput,
  ScopeReference,
  SetIdentityStatusInput,
  SetUserStatusInput,
  UpdateAdminAssignmentPeriodInput,
} from '@medar/types';

import { appendAuditEvent } from './authorization.repository';
import { type Prisma, type PrismaClient } from './generated/prisma/client';

const administrationLockKey = 7_311_003;
const administrationTransactionAttempts = 3;
const criticalAdministrationPermissions = ['permission.assign', 'role.manage', 'user.manage'];

const isRetryableTransactionConflict = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'P2034';

const administrationTransaction = async <T>(
  client: PrismaClient,
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> => {
  for (let attempt = 1; attempt <= administrationTransactionAttempts; attempt += 1) {
    try {
      return await client.$transaction(operation, { isolationLevel: 'Serializable' });
    } catch (error: unknown) {
      if (!isRetryableTransactionConflict(error) || attempt === administrationTransactionAttempts) {
        throw error;
      }
    }
  }
  throw new Error('Administration transaction retry invariant failed.');
};

const toScope = (value: {
  readonly scopeReferenceId: string | null;
  readonly scopeType: ScopeReference['type'];
}): ScopeReference =>
  value.scopeReferenceId === null
    ? { type: value.scopeType }
    : { referenceId: value.scopeReferenceId, type: value.scopeType };

const contextTargetsValid = async (
  transaction: Prisma.TransactionClient,
  scopes: readonly ScopeReference[],
): Promise<boolean> => {
  const references = scopes.flatMap((scope) =>
    scope.type === 'CONTEXT' && scope.referenceId !== undefined ? [scope.referenceId] : [],
  );
  if (references.length === 0) return true;
  return (
    (await transaction.governedDistributionContext.count({
      where: {
        active: true,
        administrationReference: { in: references },
        type: { in: ['HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT'] },
      },
    })) === new Set(references).size
  );
};

const activeInterval = (
  now: Date,
): {
  effectiveFrom: { lte: Date };
  OR: ({ expiresAt: null } | { expiresAt: { gt: Date } })[];
} => ({
  effectiveFrom: { lte: now },
  OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
});

const page = <T extends { readonly reference: string }>(
  rows: readonly T[],
  limit: number,
): AdministrationPage<T> => {
  const hasNext = rows.length > limit;
  const items = hasNext ? rows.slice(0, limit) : rows;
  const last = items.at(-1);
  return {
    items,
    ...(hasNext && last !== undefined ? { nextCursor: last.reference } : {}),
  };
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

const appendMutationAudit = async (
  transaction: Prisma.TransactionClient,
  audit: AuthorizationAuditInput,
  internalUserId?: string,
  securityStampChanged = false,
): Promise<void> => {
  await appendAuditEvent(transaction, audit);
  if (internalUserId !== undefined) {
    await appendAuditEvent(transaction, freshnessAudit(audit, internalUserId));
    if (securityStampChanged) {
      await appendAuditEvent(
        transaction,
        freshnessAudit(audit, internalUserId, 'AUTH_SECURITY_STAMP_CHANGED'),
      );
    }
  }
};

const conflict = async (
  transaction: Prisma.TransactionClient,
  audit: AuthorizationAuditInput,
): Promise<AdministrationMutationResult> => {
  await appendAuditEvent(transaction, audit);
  return 'CONFLICT';
};

const lastSuperAdmin = async (
  transaction: Prisma.TransactionClient,
  audit: AuthorizationAuditInput,
): Promise<AdministrationMutationResult> => {
  await appendAuditEvent(transaction, audit);
  return 'LAST_SUPER_ADMIN';
};

const lockAdministration = async (transaction: Prisma.TransactionClient): Promise<void> => {
  await transaction.$queryRaw<readonly { acquired: number }[]>`
    WITH administration_lock AS (
      SELECT pg_advisory_xact_lock(${administrationLockKey})
    )
    SELECT 1::integer AS acquired FROM administration_lock
  `;
};

interface SuperAdminExclusions {
  readonly assignmentId?: string;
  readonly identityId?: string;
  readonly userId?: string;
}

const countSuperAdminPaths = async (
  transaction: Prisma.TransactionClient,
  now: Date,
  exclusions: SuperAdminExclusions = {},
): Promise<number> =>
  transaction.internalUser.count({
    where: {
      ...(exclusions.userId === undefined ? {} : { id: { not: exclusions.userId } }),
      status: 'ACTIVE',
      externalIdentities: {
        some: {
          ...(exclusions.identityId === undefined ? {} : { id: { not: exclusions.identityId } }),
          status: 'ACTIVE',
        },
      },
      assignments: {
        some: {
          ...activeInterval(now),
          ...(exclusions.assignmentId === undefined
            ? {}
            : { id: { not: exclusions.assignmentId } }),
          role: { code: 'SUPER_ADMIN', status: 'ACTIVE' },
          scopes: { some: { scopeReferenceId: null, scopeType: 'GLOBAL' } },
          status: 'ACTIVE',
        },
      },
      explicitDenies: {
        none: {
          ...activeInterval(now),
          permission: { code: { in: criticalAdministrationPermissions } },
          revokedAt: null,
          scopeReferenceId: null,
          scopeType: 'GLOBAL',
        },
      },
    },
  });

const incrementAuthorizationVersion = async (
  transaction: Prisma.TransactionClient,
  internalUserId: string,
): Promise<void> => {
  await transaction.internalUser.update({
    data: { authorizationVersion: { increment: 1 }, version: { increment: 1 } },
    where: { id: internalUserId },
  });
};

const scopeKey = (scope: ScopeReference): string => `${scope.type}:${scope.referenceId ?? ''}`;

export class PrismaAdministrationRepository implements AdministrationRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async listUsers(query: AdminUserListQuery): Promise<AdministrationPage<AdminUserSummary>> {
    const rows = await this.client.internalUser.findMany({
      orderBy: { administrationReference: 'asc' },
      select: {
        administrationReference: true,
        createdAt: true,
        status: true,
        updatedAt: true,
        version: true,
      },
      take: query.limit + 1,
      where: {
        ...(query.cursor === undefined ? {} : { administrationReference: { gt: query.cursor } }),
        ...(query.status === undefined ? {} : { status: query.status }),
      },
    });
    return page(
      rows.map((row) => ({
        createdAt: row.createdAt,
        reference: row.administrationReference,
        status: row.status,
        updatedAt: row.updatedAt,
        version: row.version,
      })),
      query.limit,
    );
  }

  public async getUser(userReference: string, now: Date): Promise<AdminUserDetail | undefined> {
    const user = await this.client.internalUser.findUnique({
      include: {
        assignments: {
          include: { role: true },
          where: { ...activeInterval(now), status: 'ACTIVE' },
        },
        externalIdentities: { where: { status: 'ACTIVE' } },
      },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    return {
      activeIdentityCount: user.externalIdentities.length,
      createdAt: user.createdAt,
      effectiveRoleCodes: [
        ...new Set(user.assignments.map((assignment) => assignment.role.code)),
      ].sort(),
      hasActiveAssignment: user.assignments.length > 0,
      reference: user.administrationReference,
      status: user.status,
      updatedAt: user.updatedAt,
      version: user.version,
    };
  }

  public async listIdentities(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminIdentitySummary> | undefined> {
    const user = await this.client.internalUser.findUnique({
      select: { id: true },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    const rows = await this.client.externalIdentity.findMany({
      orderBy: { administrationReference: 'asc' },
      take: query.limit + 1,
      where: {
        internalUserId: user.id,
        ...(query.cursor === undefined ? {} : { administrationReference: { gt: query.cursor } }),
      },
    });
    return page(
      rows.map((row) => ({
        createdAt: row.createdAt,
        ...(row.deactivatedAt === null ? {} : { deactivatedAt: row.deactivatedAt }),
        ...(row.lastObservedAt === null ? {} : { lastObservedAt: row.lastObservedAt }),
        provider: row.provider,
        reference: row.administrationReference,
        status: row.status,
        tenantClassification: 'CONFIGURED_TENANT',
        version: row.version,
      })),
      query.limit,
    );
  }

  public async listAssignments(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminAssignmentSummary> | undefined> {
    const user = await this.client.internalUser.findUnique({
      select: { id: true },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    const rows = await this.client.userAssignment.findMany({
      include: { permissionGrants: { include: { permission: true } }, role: true, scopes: true },
      orderBy: { administrationReference: 'asc' },
      take: query.limit + 1,
      where: {
        internalUserId: user.id,
        ...(query.cursor === undefined ? {} : { administrationReference: { gt: query.cursor } }),
      },
    });
    return page(
      rows.map((row) => ({
        directPermissionCodes: row.permissionGrants.map((grant) => grant.permission.code).sort(),
        effectiveFrom: row.effectiveFrom,
        ...(row.expiresAt === null ? {} : { expiresAt: row.expiresAt }),
        reference: row.administrationReference,
        roleCode: row.role.code,
        scopes: row.scopes
          .map(toScope)
          .sort((left, right) => scopeKey(left).localeCompare(scopeKey(right))),
        status: row.status,
        version: row.version,
      })),
      query.limit,
    );
  }

  public async listDenies(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDenySummary> | undefined> {
    const user = await this.client.internalUser.findUnique({
      select: { id: true },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    const rows = await this.client.explicitDeny.findMany({
      include: { permission: true },
      orderBy: { administrationReference: 'asc' },
      take: query.limit + 1,
      where: {
        internalUserId: user.id,
        ...(query.cursor === undefined ? {} : { administrationReference: { gt: query.cursor } }),
      },
    });
    return page(
      rows.map((row) => ({
        effectiveFrom: row.effectiveFrom,
        ...(row.expiresAt === null ? {} : { expiresAt: row.expiresAt }),
        permissionCode: row.permission.code,
        reasonCode: row.reasonCode,
        reference: row.administrationReference,
        ...(row.revokedAt === null ? {} : { revokedAt: row.revokedAt }),
        scope: toScope(row),
        version: row.version,
      })),
      query.limit,
    );
  }

  public async listDoctorEligibility(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDoctorEligibilitySummary> | undefined> {
    const user = await this.client.internalUser.findUnique({
      select: { id: true },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    const rows = await this.client.doctorDataEligibility.findMany({
      orderBy: { administrationReference: 'asc' },
      take: query.limit + 1,
      where: {
        internalUserId: user.id,
        ...(query.cursor === undefined ? {} : { administrationReference: { gt: query.cursor } }),
      },
    });
    return page(
      rows.map((row) => ({
        effectiveFrom: row.effectiveFrom,
        ...(row.expiresAt === null ? {} : { expiresAt: row.expiresAt }),
        reasonCode: row.reasonCode,
        reference: row.administrationReference,
        ...(row.revokedAt === null ? {} : { revokedAt: row.revokedAt }),
        status: row.status,
        version: row.version,
      })),
      query.limit,
    );
  }

  public async listSessions(
    userReference: string,
    query: AdministrationPageQuery,
    now: Date,
  ): Promise<AdministrationPage<AdminSessionSummary> | undefined> {
    const user = await this.client.internalUser.findUnique({
      select: { id: true },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    const rows = await this.client.authSession.findMany({
      orderBy: { sessionReference: 'asc' },
      take: query.limit + 1,
      where: {
        internalUserId: user.id,
        ...(query.cursor === undefined ? {} : { sessionReference: { gt: query.cursor } }),
      },
    });
    return page(
      rows.map((row) => ({
        absoluteExpiresAt: row.absoluteExpiresAt,
        authenticationStrength: row.authenticationStrength,
        baselineAuthenticationStrength:
          row.baselineAuthenticationStrength === 'MFA' ? 'MFA' : 'STANDARD',
        createdAt: row.createdAt,
        lastSeenAt: row.lastSeenAt,
        reference: row.sessionReference,
        revoked: row.revokedAt !== null,
        status:
          row.revokedAt !== null
            ? 'REVOKED'
            : row.absoluteExpiresAt <= now || row.idleExpiresAt <= now
              ? 'EXPIRED'
              : 'ACTIVE',
      })),
      query.limit,
    );
  }

  public async getAuthorizationCatalog(): Promise<AdminAuthorizationCatalog> {
    const [roles, permissions] = await Promise.all([
      this.client.role.findMany({
        include: { rolePermissions: { include: { permission: true } } },
        orderBy: { code: 'asc' },
        where: { isSystem: true, status: 'ACTIVE' },
      }),
      this.client.permission.findMany({
        orderBy: { code: 'asc' },
        where: { isSystem: true, status: 'ACTIVE' },
      }),
    ]);
    return {
      permissions: permissions.map((permission) => ({
        code: permission.code,
        dataClass: permission.dataClass,
        description: permission.description,
      })),
      roles: roles.map((role) => ({
        code: role.code,
        description: role.name,
        permissionCodes: role.rolePermissions.map((mapping) => mapping.permission.code).sort(),
      })),
    };
  }

  public async findEffectiveAccess(
    userReference: string,
    now: Date,
  ): Promise<AdminEffectiveAccess | undefined> {
    const user = await this.client.internalUser.findUnique({
      include: {
        assignments: {
          include: {
            permissionGrants: { include: { permission: true } },
            role: { include: { rolePermissions: { include: { permission: true } } } },
            scopes: true,
          },
          where: { ...activeInterval(now), status: 'ACTIVE' },
        },
        doctorEligibility: { where: { ...activeInterval(now), revokedAt: null, status: 'ACTIVE' } },
        explicitDenies: {
          include: { permission: true },
          where: { ...activeInterval(now), revokedAt: null },
        },
      },
      where: { administrationReference: userReference },
    });
    if (user === null) return undefined;
    const denies = user.explicitDenies.map((deny) => ({
      effectiveFrom: deny.effectiveFrom,
      ...(deny.expiresAt === null ? {} : { expiresAt: deny.expiresAt }),
      permissionCode: deny.permission.code,
      reasonCode: deny.reasonCode,
      reference: deny.administrationReference,
      scope: toScope(deny),
      version: deny.version,
    }));
    const roleCodes = user.assignments.map((assignment) => assignment.role.code);
    const permissionCodes = user.assignments.flatMap((assignment) => {
      const assignmentScopes = assignment.scopes.map(toScope);
      const grants = [
        ...assignment.role.rolePermissions.map((mapping) => mapping.permission.code),
        ...assignment.permissionGrants.map((grant) => grant.permission.code),
      ];
      return grants.filter((permissionCode) =>
        assignmentScopes.some(
          (scope) =>
            !denies.some(
              (deny) =>
                deny.permissionCode === permissionCode &&
                (deny.scope.type === 'GLOBAL' || scopeKey(deny.scope) === scopeKey(scope)),
            ),
        ),
      );
    });
    const scopes = user.assignments.flatMap((assignment) => assignment.scopes.map(toScope));
    return {
      applicableDenies: denies,
      doctorDataEligible:
        user.doctorEligibility.length > 0 &&
        roleCodes.some((role) =>
          ['SUPER_ADMIN', 'GENERAL_MANAGER', 'CHIEF_MEDICAL_OFFICER'].includes(role),
        ),
      effectivePermissionCodes:
        user.status === 'ACTIVE' ? [...new Set(permissionCodes)].sort() : [],
      effectiveRoleCodes: user.status === 'ACTIVE' ? [...new Set(roleCodes)].sort() : [],
      scopes:
        user.status === 'ACTIVE'
          ? [...new Map(scopes.map((scope) => [scopeKey(scope), scope])).values()].sort(
              (left, right) => scopeKey(left).localeCompare(scopeKey(right)),
            )
          : [],
      userReference: user.administrationReference,
    };
  }

  public async resolveInternalUserId(userReference: string): Promise<string | undefined> {
    const user = await this.client.internalUser.findUnique({
      select: { id: true },
      where: { administrationReference: userReference },
    });
    return user?.id;
  }

  public async setUserStatus(input: SetUserStatusInput): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const user = await transaction.internalUser.findUnique({
        where: { administrationReference: input.userReference },
      });
      if (user === null) return 'NOT_FOUND';
      if (user.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (user.status === input.status) return 'INVALID_STATE';
      if (
        input.status === 'DISABLED' &&
        (await countSuperAdminPaths(transaction, input.changedAt, { userId: user.id })) === 0 &&
        (await countSuperAdminPaths(transaction, input.changedAt)) > 0
      ) {
        return lastSuperAdmin(transaction, input.audit.lastSuperAdmin);
      }
      const disabling = input.status === 'DISABLED';
      await transaction.internalUser.update({
        data: {
          authorizationVersion: { increment: 1 },
          ...(disabling
            ? {
                disabledAt: input.changedAt,
                disabledReasonCode: input.reasonCode,
                sessionsValidAfter: input.changedAt,
              }
            : { disabledAt: null, disabledReasonCode: null }),
          securityStamp: { increment: 1 },
          status: input.status,
          version: { increment: 1 },
        },
        where: { id: user.id },
      });
      if (disabling) {
        await transaction.authSession.updateMany({
          data: { revocationReasonCode: 'USER_DISABLED_ADMIN', revokedAt: input.changedAt },
          where: { internalUserId: user.id, revokedAt: null },
        });
      }
      await appendMutationAudit(transaction, input.audit.success, user.id, true);
      return 'APPLIED';
    });
  }

  public async setIdentityStatus(
    input: SetIdentityStatusInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const identity = await transaction.externalIdentity.findUnique({
        where: { administrationReference: input.identityReference },
      });
      if (identity === null) return 'NOT_FOUND';
      if (identity.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (identity.status === input.status) return 'INVALID_STATE';
      if (
        input.status === 'INACTIVE' &&
        (await countSuperAdminPaths(transaction, input.changedAt, { identityId: identity.id })) ===
          0 &&
        (await countSuperAdminPaths(transaction, input.changedAt)) > 0
      ) {
        return lastSuperAdmin(transaction, input.audit.lastSuperAdmin);
      }
      const deactivating = input.status === 'INACTIVE';
      await transaction.externalIdentity.update({
        data: {
          deactivatedAt: deactivating ? input.changedAt : null,
          status: input.status,
          version: { increment: 1 },
        },
        where: { id: identity.id },
      });
      await transaction.internalUser.update({
        data: {
          authorizationVersion: { increment: 1 },
          securityStamp: { increment: 1 },
          ...(deactivating ? { sessionsValidAfter: input.changedAt } : {}),
          version: { increment: 1 },
        },
        where: { id: identity.internalUserId },
      });
      if (deactivating) {
        await transaction.authSession.updateMany({
          data: { revocationReasonCode: 'IDENTITY_DEACTIVATED_ADMIN', revokedAt: input.changedAt },
          where: { externalIdentityId: identity.id, revokedAt: null },
        });
      }
      await appendMutationAudit(transaction, input.audit.success, identity.internalUserId, true);
      return 'APPLIED';
    });
  }

  public async createAdminAssignment(
    input: CreateAdminAssignmentInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      if (!(await contextTargetsValid(transaction, input.scopes))) return 'INVALID_STATE';
      const user = await transaction.internalUser.findUnique({
        where: { administrationReference: input.userReference },
      });
      if (user === null) return 'NOT_FOUND';
      if (user.version !== input.expectedUserVersion)
        return conflict(transaction, input.audit.conflict);
      const role = await transaction.role.findFirst({
        where: { code: input.roleCode, status: 'ACTIVE' },
      });
      if (role === null) return 'NOT_FOUND';
      const candidates = await transaction.userAssignment.findMany({
        include: { scopes: true },
        where: { internalUserId: user.id, roleId: role.id, status: 'ACTIVE' },
      });
      const requestedScopes = input.scopes.map(scopeKey).sort().join('|');
      if (
        candidates.some(
          (candidate) =>
            candidate.scopes
              .map((scope) => scopeKey(toScope(scope)))
              .sort()
              .join('|') === requestedScopes,
        )
      ) {
        await appendAuditEvent(transaction, input.audit.conflict);
        return 'DUPLICATE';
      }
      const permissions = await transaction.permission.findMany({
        where: { code: { in: [...input.directPermissionCodes] }, status: 'ACTIVE' },
      });
      if (permissions.length !== input.directPermissionCodes.length) return 'NOT_FOUND';
      await transaction.userAssignment.create({
        data: {
          administrationReference: input.assignmentReference,
          createdById: input.createdById,
          effectiveFrom: input.effectiveFrom,
          ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
          internalUserId: user.id,
          permissionGrants: {
            create: permissions.map((permission) => ({
              createdById: input.createdById,
              permissionId: permission.id,
              reasonCode: input.reasonCode,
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
      await incrementAuthorizationVersion(transaction, user.id);
      await appendMutationAudit(transaction, input.audit.success, user.id);
      return 'APPLIED';
    });
  }

  public async revokeAdminAssignment(
    input: RevokeAdminAssignmentInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const assignment = await transaction.userAssignment.findUnique({
        where: { administrationReference: input.assignmentReference },
      });
      if (assignment === null) return 'NOT_FOUND';
      if (assignment.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (assignment.status !== 'ACTIVE') return 'INVALID_STATE';
      if (
        (await countSuperAdminPaths(transaction, input.revokedAt, {
          assignmentId: assignment.id,
        })) === 0 &&
        (await countSuperAdminPaths(transaction, input.revokedAt)) > 0
      ) {
        return lastSuperAdmin(transaction, input.audit.lastSuperAdmin);
      }
      await transaction.userAssignment.update({
        data: {
          revocationReasonCode: input.reasonCode,
          revokedAt: input.revokedAt,
          revokedById: input.revokedById,
          status: 'REVOKED',
          version: { increment: 1 },
        },
        where: { id: assignment.id },
      });
      await incrementAuthorizationVersion(transaction, assignment.internalUserId);
      await appendMutationAudit(transaction, input.audit.success, assignment.internalUserId);
      return 'APPLIED';
    });
  }

  public async replaceAdminAssignmentScopes(
    input: ReplaceAdminAssignmentScopesInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      if (!(await contextTargetsValid(transaction, input.scopes))) return 'INVALID_STATE';
      const assignment = await transaction.userAssignment.findUnique({
        include: { role: true },
        where: { administrationReference: input.assignmentReference },
      });
      if (assignment === null) return 'NOT_FOUND';
      if (assignment.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (assignment.status !== 'ACTIVE') return 'INVALID_STATE';
      const removesGlobal = !input.scopes.some((scope) => scope.type === 'GLOBAL');
      if (
        assignment.role.code === 'SUPER_ADMIN' &&
        removesGlobal &&
        (await countSuperAdminPaths(transaction, new Date(), { assignmentId: assignment.id })) ===
          0 &&
        (await countSuperAdminPaths(transaction, new Date())) > 0
      ) {
        return lastSuperAdmin(transaction, input.audit.lastSuperAdmin);
      }
      await transaction.assignmentScope.deleteMany({ where: { assignmentId: assignment.id } });
      await transaction.assignmentScope.createMany({
        data: input.scopes.map((scope) => ({
          assignmentId: assignment.id,
          ...(scope.referenceId === undefined ? {} : { scopeReferenceId: scope.referenceId }),
          scopeType: scope.type,
        })),
      });
      await transaction.userAssignment.update({
        data: { version: { increment: 1 } },
        where: { id: assignment.id },
      });
      await incrementAuthorizationVersion(transaction, assignment.internalUserId);
      await appendMutationAudit(transaction, input.audit.success, assignment.internalUserId);
      return 'APPLIED';
    });
  }

  public async updateAdminAssignmentPeriod(
    input: UpdateAdminAssignmentPeriodInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const now = new Date();
      const assignment = await transaction.userAssignment.findUnique({
        include: { role: true, scopes: true },
        where: { administrationReference: input.assignmentReference },
      });
      if (assignment === null) return 'NOT_FOUND';
      if (assignment.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (assignment.status !== 'ACTIVE') return 'INVALID_STATE';
      const remainsEffective =
        input.effectiveFrom <= now && (input.expiresAt === undefined || now < input.expiresAt);
      const remainsGlobal = assignment.scopes.some((scope) => scope.scopeType === 'GLOBAL');
      if (
        assignment.role.code === 'SUPER_ADMIN' &&
        (!remainsEffective || !remainsGlobal) &&
        (await countSuperAdminPaths(transaction, now, { assignmentId: assignment.id })) === 0 &&
        (await countSuperAdminPaths(transaction, now)) > 0
      ) {
        return lastSuperAdmin(transaction, input.audit.lastSuperAdmin);
      }
      await transaction.userAssignment.update({
        data: {
          effectiveFrom: input.effectiveFrom,
          expiresAt: input.expiresAt ?? null,
          version: { increment: 1 },
        },
        where: { id: assignment.id },
      });
      await incrementAuthorizationVersion(transaction, assignment.internalUserId);
      await appendMutationAudit(transaction, input.audit.success, assignment.internalUserId);
      return 'APPLIED';
    });
  }

  public async createAdminDeny(input: CreateAdminDenyInput): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      if (!(await contextTargetsValid(transaction, [input.scope]))) return 'INVALID_STATE';
      const user = await transaction.internalUser.findUnique({
        where: { administrationReference: input.userReference },
      });
      if (user === null) return 'NOT_FOUND';
      if (user.version !== input.expectedUserVersion)
        return conflict(transaction, input.audit.conflict);
      const permission = await transaction.permission.findFirst({
        where: { code: input.permissionCode, status: 'ACTIVE' },
      });
      if (permission === null) return 'NOT_FOUND';
      if (
        criticalAdministrationPermissions.includes(input.permissionCode) &&
        input.scope.type === 'GLOBAL' &&
        (await countSuperAdminPaths(transaction, input.effectiveFrom, { userId: user.id })) === 0 &&
        (await countSuperAdminPaths(transaction, input.effectiveFrom)) > 0
      ) {
        return lastSuperAdmin(transaction, input.audit.lastSuperAdmin);
      }
      await transaction.explicitDeny.create({
        data: {
          administrationReference: input.denyReference,
          createdById: input.createdById,
          effectiveFrom: input.effectiveFrom,
          ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
          internalUserId: user.id,
          permissionId: permission.id,
          reasonCode: input.reasonCode,
          ...(input.scope.referenceId === undefined
            ? {}
            : { scopeReferenceId: input.scope.referenceId }),
          scopeType: input.scope.type,
        },
      });
      await incrementAuthorizationVersion(transaction, user.id);
      await appendMutationAudit(transaction, input.audit.success, user.id);
      return 'APPLIED';
    });
  }

  public async revokeAdminDeny(input: RevokeAdminDenyInput): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const deny = await transaction.explicitDeny.findUnique({
        where: { administrationReference: input.denyReference },
      });
      if (deny === null) return 'NOT_FOUND';
      if (deny.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (deny.revokedAt !== null) return 'INVALID_STATE';
      await transaction.explicitDeny.update({
        data: {
          revocationReasonCode: input.reasonCode,
          revokedAt: input.revokedAt,
          revokedById: input.revokedById,
          version: { increment: 1 },
        },
        where: { id: deny.id },
      });
      await incrementAuthorizationVersion(transaction, deny.internalUserId);
      await appendMutationAudit(transaction, input.audit.success, deny.internalUserId);
      return 'APPLIED';
    });
  }

  public async createAdminDoctorEligibility(
    input: CreateAdminDoctorEligibilityInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const user = await transaction.internalUser.findUnique({
        where: { administrationReference: input.userReference },
      });
      if (user === null) return 'NOT_FOUND';
      if (user.version !== input.expectedUserVersion)
        return conflict(transaction, input.audit.conflict);
      const eligibleAssignment = await transaction.userAssignment.count({
        where: {
          ...activeInterval(input.effectiveFrom),
          internalUserId: user.id,
          role: {
            code: { in: ['SUPER_ADMIN', 'GENERAL_MANAGER', 'CHIEF_MEDICAL_OFFICER'] },
            status: 'ACTIVE',
          },
          status: 'ACTIVE',
        },
      });
      if (eligibleAssignment === 0) return 'INVALID_STATE';
      const duplicate = await transaction.doctorDataEligibility.count({
        where: {
          ...activeInterval(input.effectiveFrom),
          internalUserId: user.id,
          revokedAt: null,
          status: 'ACTIVE',
        },
      });
      if (duplicate > 0) {
        await appendAuditEvent(transaction, input.audit.conflict);
        return 'DUPLICATE';
      }
      await transaction.doctorDataEligibility.create({
        data: {
          administrationReference: input.eligibilityReference,
          createdById: input.createdById,
          effectiveFrom: input.effectiveFrom,
          ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
          internalUserId: user.id,
          reasonCode: input.reasonCode,
        },
      });
      await incrementAuthorizationVersion(transaction, user.id);
      await appendMutationAudit(transaction, input.audit.success, user.id);
      return 'APPLIED';
    });
  }

  public async revokeAdminDoctorEligibility(
    input: RevokeAdminDoctorEligibilityInput,
  ): Promise<AdministrationMutationResult> {
    return administrationTransaction(this.client, async (transaction) => {
      await lockAdministration(transaction);
      const eligibility = await transaction.doctorDataEligibility.findUnique({
        where: { administrationReference: input.eligibilityReference },
      });
      if (eligibility === null) return 'NOT_FOUND';
      if (eligibility.version !== input.expectedVersion)
        return conflict(transaction, input.audit.conflict);
      if (eligibility.status !== 'ACTIVE') return 'INVALID_STATE';
      await transaction.doctorDataEligibility.update({
        data: {
          revocationReasonCode: input.reasonCode,
          revokedAt: input.revokedAt,
          revokedById: input.revokedById,
          status: 'REVOKED',
          version: { increment: 1 },
        },
        where: { id: eligibility.id },
      });
      await incrementAuthorizationVersion(transaction, eligibility.internalUserId);
      await appendMutationAudit(transaction, input.audit.success, eligibility.internalUserId);
      return 'APPLIED';
    });
  }

  public async revokeAdminSession(input: AdminSessionMutationInput): Promise<boolean | undefined> {
    if (input.sessionReference === undefined) return undefined;
    const sessionReference = input.sessionReference;
    return this.client.$transaction(async (transaction) => {
      const session = await transaction.authSession.findUnique({
        where: { sessionReference },
      });
      if (session === null) return undefined;
      const result = await transaction.authSession.updateMany({
        data: { revocationReasonCode: input.reasonCode, revokedAt: input.revokedAt },
        where: { id: session.id, revokedAt: null },
      });
      await appendAuditEvent(transaction, input.audit);
      return result.count === 1;
    });
  }

  public async revokeAllAdminSessions(
    input: AdminSessionMutationInput,
  ): Promise<number | undefined> {
    if (input.userReference === undefined) return undefined;
    const userReference = input.userReference;
    return this.client.$transaction(async (transaction) => {
      const user = await transaction.internalUser.findUnique({
        select: { id: true },
        where: { administrationReference: userReference },
      });
      if (user === null) return undefined;
      const result = await transaction.authSession.updateMany({
        data: { revocationReasonCode: input.reasonCode, revokedAt: input.revokedAt },
        where: { internalUserId: user.id, revokedAt: null },
      });
      await appendAuditEvent(transaction, input.audit);
      return result.count;
    });
  }
}
