import { randomUUID } from 'node:crypto';

import {
  canonicalRoleCodes,
  doctorDataEligibleRoleCodes,
  isCanonicalPermissionCode,
  phoneDecryptEligibleRoleCodes,
  superAdminOnlyPermissionCodes,
  type CanonicalPermissionCode,
  type CanonicalRoleCode,
} from '@medar/security';
import type {
  AuthenticationStrength,
  AuthorizationAdministrationRepository,
  AuthorizationAuditInput,
  ScopeReference,
} from '@medar/types';
import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';

import { AUTHORIZATION_REPOSITORY } from '../database/database.constants';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reasonCodePattern = /^[A-Z][A-Z0-9_]{1,79}$/;

export interface AuthorizationAdministrationContext {
  readonly actorInternalUserId: string;
  readonly authenticationStrength: AuthenticationStrength;
  readonly correlationId: string;
  readonly requestId: string;
}

export interface SystemAuthorizationContext {
  readonly correlationId: string;
  readonly requestId: string;
}

export interface GrantAssignmentCommand {
  readonly assignmentId: string;
  readonly directPermissionCodes?: readonly string[];
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly internalUserId: string;
  readonly reasonCode: string;
  readonly roleCode: string;
  readonly scopes: readonly ScopeReference[];
}

export interface CreateExplicitDenyCommand {
  readonly denyId: string;
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly internalUserId: string;
  readonly permissionCode: string;
  readonly reasonCode: string;
  readonly scope: ScopeReference;
}

export interface CreateDoctorEligibilityCommand {
  readonly effectiveFrom: Date;
  readonly eligibilityId: string;
  readonly expiresAt?: Date;
  readonly internalUserId: string;
  readonly reasonCode: string;
}

const isCanonicalRole = (value: string): value is CanonicalRoleCode =>
  canonicalRoleCodes.some((role) => role === value);

const includesPermission = (
  values: readonly CanonicalPermissionCode[],
  permission: CanonicalPermissionCode,
): boolean => values.some((value) => value === permission);

const assertReasonCode = (reasonCode: string): void => {
  if (!reasonCodePattern.test(reasonCode)) {
    throw new BadRequestException('A governed reason code is required.');
  }
};

const assertInterval = (effectiveFrom: Date, expiresAt: Date | undefined): void => {
  if (
    Number.isNaN(effectiveFrom.getTime()) ||
    (expiresAt !== undefined && (Number.isNaN(expiresAt.getTime()) || expiresAt <= effectiveFrom))
  ) {
    throw new BadRequestException('The effective interval is invalid.');
  }
};

const assertUuid = (value: string): void => {
  if (!uuidPattern.test(value)) {
    throw new BadRequestException('An opaque identifier is invalid.');
  }
};

const assertScope = (scope: ScopeReference): void => {
  if (scope.type === 'GLOBAL') {
    if (scope.referenceId !== undefined) {
      throw new BadRequestException('A global scope cannot contain a reference.');
    }
    return;
  }

  if (scope.referenceId === undefined) {
    throw new BadRequestException('A typed scope requires an opaque reference.');
  }
  assertUuid(scope.referenceId);
};

const assertAssignmentScopes = (scopes: readonly ScopeReference[]): void => {
  if (scopes.length === 0) {
    throw new BadRequestException('At least one explicit scope is required.');
  }
  scopes.forEach(assertScope);

  const globalScopes = scopes.filter((scope) => scope.type === 'GLOBAL');
  if (globalScopes.length > 0 && scopes.length !== 1) {
    throw new BadRequestException('Global scope cannot be combined with another scope.');
  }

  const hasPhysicalScope = scopes.some((scope) => ['FLOOR', 'LOCATION'].includes(scope.type));
  const hasOrganizationAnchor = scopes.some((scope) =>
    ['ORGANIZATION', 'DEPARTMENT', 'UNIT'].includes(scope.type),
  );
  if (hasPhysicalScope && !hasOrganizationAnchor) {
    throw new BadRequestException(
      'Floor and location scopes require an organization, department, or unit anchor.',
    );
  }
};

const assertDirectPermissionEligibility = (
  roleCode: CanonicalRoleCode,
  permissions: readonly string[],
): readonly CanonicalPermissionCode[] =>
  permissions.map((permission) => {
    if (!isCanonicalPermissionCode(permission)) {
      throw new BadRequestException('A direct permission code is not canonical.');
    }
    if (
      includesPermission(superAdminOnlyPermissionCodes, permission) &&
      roleCode !== 'SUPER_ADMIN'
    ) {
      throw new ForbiddenException('The role is not eligible for the requested permission.');
    }
    if (
      permission === 'doctor_response.read' &&
      !doctorDataEligibleRoleCodes.some((role) => role === roleCode)
    ) {
      throw new ForbiddenException('The role is not eligible for doctor data.');
    }
    if (
      permission === 'phone.decrypt' &&
      !phoneDecryptEligibleRoleCodes.some((role) => role === roleCode)
    ) {
      throw new ForbiddenException('The role is not eligible for phone decryption.');
    }
    return permission;
  });

@Injectable()
export class AuthorizationAdministrationService {
  public constructor(
    @Inject(AUTHORIZATION_REPOSITORY)
    private readonly repository: AuthorizationAdministrationRepository,
  ) {}

  public async grantAssignment(
    command: GrantAssignmentCommand,
    context: AuthorizationAdministrationContext,
  ): Promise<void> {
    this.assertStepUp(context);
    [command.assignmentId, command.internalUserId, context.actorInternalUserId].forEach(assertUuid);
    assertReasonCode(command.reasonCode);
    assertInterval(command.effectiveFrom, command.expiresAt);
    assertAssignmentScopes(command.scopes);
    const auditScope = command.scopes[0];
    if (auditScope === undefined) {
      throw new BadRequestException('At least one explicit scope is required.');
    }
    if (!isCanonicalRole(command.roleCode)) {
      throw new BadRequestException('The role code is not canonical.');
    }
    const directPermissionCodes = assertDirectPermissionEligibility(
      command.roleCode,
      command.directPermissionCodes ?? [],
    );

    await this.repository.grantAssignment({
      assignmentId: command.assignmentId,
      audit: this.audit({
        action: 'authorization.assignment_granted',
        context,
        metadata: {
          effectiveFrom: command.effectiveFrom.toISOString(),
          ...(command.expiresAt === undefined
            ? {}
            : { expiresAt: command.expiresAt.toISOString() }),
          roleCode: command.roleCode,
          scopeTypes: command.scopes.map((scope) => scope.type),
        },
        scope: auditScope,
        targetId: command.assignmentId,
        targetType: 'user_assignment',
      }),
      createdById: context.actorInternalUserId,
      directPermissionCodes,
      directPermissionReasonCode: command.reasonCode,
      effectiveFrom: command.effectiveFrom,
      ...(command.expiresAt === undefined ? {} : { expiresAt: command.expiresAt }),
      internalUserId: command.internalUserId,
      roleCode: command.roleCode,
      scopes: command.scopes,
    });
  }

  public async revokeAssignment(
    assignmentId: string,
    reasonCode: string,
    context: AuthorizationAdministrationContext,
  ): Promise<void> {
    this.assertStepUp(context);
    [assignmentId, context.actorInternalUserId].forEach(assertUuid);
    assertReasonCode(reasonCode);
    const revokedAt = new Date();
    await this.repository.revokeAssignment({
      assignmentId,
      audit: this.audit({
        action: 'authorization.assignment_revoked',
        context,
        metadata: { state: 'REVOKED' },
        targetId: assignmentId,
        targetType: 'user_assignment',
      }),
      reasonCode,
      revokedAt,
      revokedById: context.actorInternalUserId,
    });
  }

  public async reconcileAssignmentExpiry(
    assignmentId: string,
    expiredAt: Date,
    context: SystemAuthorizationContext,
  ): Promise<void> {
    assertUuid(assignmentId);
    if (Number.isNaN(expiredAt.getTime())) {
      throw new BadRequestException('The expiry reconciliation time is invalid.');
    }
    await this.repository.expireAssignment({
      assignmentId,
      audit: this.systemAudit('authorization.assignment_expired', assignmentId, context),
      expiredAt,
    });
  }

  public async createExplicitDeny(
    command: CreateExplicitDenyCommand,
    context: AuthorizationAdministrationContext,
  ): Promise<void> {
    this.assertStepUp(context);
    [command.denyId, command.internalUserId, context.actorInternalUserId].forEach(assertUuid);
    assertReasonCode(command.reasonCode);
    assertInterval(command.effectiveFrom, command.expiresAt);
    assertScope(command.scope);
    if (!isCanonicalPermissionCode(command.permissionCode)) {
      throw new BadRequestException('The permission code is not canonical.');
    }
    await this.repository.createExplicitDeny({
      audit: this.audit({
        action: 'authorization.deny_changed',
        context,
        metadata: {
          effectiveFrom: command.effectiveFrom.toISOString(),
          ...(command.expiresAt === undefined
            ? {}
            : { expiresAt: command.expiresAt.toISOString() }),
          permissionCode: command.permissionCode,
          state: 'ACTIVE',
        },
        scope: command.scope,
        targetId: command.denyId,
        targetType: 'explicit_deny',
      }),
      createdById: context.actorInternalUserId,
      denyId: command.denyId,
      effectiveFrom: command.effectiveFrom,
      ...(command.expiresAt === undefined ? {} : { expiresAt: command.expiresAt }),
      internalUserId: command.internalUserId,
      permissionCode: command.permissionCode,
      reasonCode: command.reasonCode,
      scope: command.scope,
    });
  }

  public async createDoctorEligibility(
    command: CreateDoctorEligibilityCommand,
    context: AuthorizationAdministrationContext,
  ): Promise<void> {
    this.assertStepUp(context);
    [command.eligibilityId, command.internalUserId, context.actorInternalUserId].forEach(
      assertUuid,
    );
    assertReasonCode(command.reasonCode);
    assertInterval(command.effectiveFrom, command.expiresAt);
    const snapshot = await this.repository.findAuthorizationSnapshot(command.internalUserId);
    const eligibleRole = snapshot?.assignments.some((assignment) =>
      doctorDataEligibleRoleCodes.some((role) => role === assignment.roleCode),
    );
    if (eligibleRole !== true) {
      throw new ForbiddenException('The user has no doctor-data-eligible role assignment.');
    }

    await this.repository.createDoctorEligibility({
      audit: this.audit({
        action: 'authorization.doctor_eligibility_changed',
        context,
        metadata: {
          effectiveFrom: command.effectiveFrom.toISOString(),
          ...(command.expiresAt === undefined
            ? {}
            : { expiresAt: command.expiresAt.toISOString() }),
          state: 'ACTIVE',
        },
        targetId: command.eligibilityId,
        targetType: 'doctor_data_eligibility',
      }),
      createdById: context.actorInternalUserId,
      effectiveFrom: command.effectiveFrom,
      eligibilityId: command.eligibilityId,
      ...(command.expiresAt === undefined ? {} : { expiresAt: command.expiresAt }),
      internalUserId: command.internalUserId,
      reasonCode: command.reasonCode,
    });
  }

  public async disableInternalUser(
    internalUserId: string,
    reasonCode: string,
    context: AuthorizationAdministrationContext,
  ): Promise<void> {
    this.assertStepUp(context);
    [internalUserId, context.actorInternalUserId].forEach(assertUuid);
    assertReasonCode(reasonCode);
    const disabledAt = new Date();
    await this.repository.disableInternalUser({
      audit: this.audit({
        action: 'identity.user_disabled',
        context,
        metadata: { state: 'DISABLED' },
        targetId: internalUserId,
        targetType: 'internal_user',
      }),
      disabledAt,
      disabledById: context.actorInternalUserId,
      internalUserId,
      reasonCode,
    });
  }

  private assertStepUp(context: AuthorizationAdministrationContext): void {
    if (context.authenticationStrength !== 'STEP_UP_VERIFIED') {
      throw new ForbiddenException('Step-up authentication is required.');
    }
  }

  private audit(input: {
    readonly action: string;
    readonly context: AuthorizationAdministrationContext;
    readonly metadata: AuthorizationAuditInput['safeMetadata'];
    readonly scope?: ScopeReference;
    readonly targetId: string;
    readonly targetType: string;
  }): AuthorizationAuditInput {
    return {
      action: input.action,
      actorId: input.context.actorInternalUserId,
      actorType: 'STAFF',
      authenticationStrength: input.context.authenticationStrength,
      correlationId: input.context.correlationId,
      eventId: randomUUID(),
      occurredAtUtc: new Date(),
      outcome: 'SUCCESS',
      requestId: input.context.requestId,
      safeMetadata: input.metadata,
      ...(input.scope === undefined ? {} : { scope: input.scope }),
      sourceChannel: 'API',
      targetId: input.targetId,
      targetType: input.targetType,
    };
  }

  private systemAudit(
    action: string,
    targetId: string,
    context: SystemAuthorizationContext,
  ): AuthorizationAuditInput {
    return {
      action,
      actorType: 'SYSTEM',
      correlationId: context.correlationId,
      eventId: randomUUID(),
      occurredAtUtc: new Date(),
      outcome: 'SUCCESS',
      requestId: context.requestId,
      safeMetadata: { state: 'EXPIRED' },
      sourceChannel: 'WORKER',
      targetId,
      targetType: 'user_assignment',
    };
  }
}
