import { randomUUID } from 'node:crypto';

import {
  canonicalRoleCodes,
  doctorDataEligibleRoleCodes,
  isCanonicalPermissionCode,
  phoneDecryptEligibleRoleCodes,
  superAdminOnlyPermissionCodes,
} from '@medar/security';
import {
  authorizationScopeTypes,
  type AdminAssignmentSummary,
  type AdminAuthorizationCatalog,
  type AdminDenySummary,
  type AdminDoctorEligibilitySummary,
  type AdminEffectiveAccess,
  type AdminIdentitySummary,
  type AdministrationPage,
  type AdminSessionSummary,
  type AdminUserDetail,
  type AdminUserSummary,
  type AuthenticationRepository,
  type AdministrationAuditSet,
  type AdministrationMutationResult,
  type AdministrationPageQuery,
  type AdministrationRepository,
  type AdminUserListQuery,
  type AuthorizationAuditInput,
  type AuthorizationRepository,
  type ScopeReference,
  type VerifiedRequestPrincipal,
} from '@medar/types';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  ADMINISTRATION_REPOSITORY,
  AUTHENTICATION_REPOSITORY,
  AUTHORIZATION_REPOSITORY,
} from '../database/database.constants';

import type {
  CreateAssignmentDto,
  CreateDenyDto,
  CreateDoctorEligibilityDto,
  ReplaceScopesDto,
  UpdateEffectivePeriodDto,
  VersionedReasonDto,
} from './administration.dto';
import { AdministrationConflictException } from './administration.exception';

export const administrationReasonCodes = [
  'ACCESS_APPROVED',
  'ACCESS_REMOVED',
  'DUPLICATE_CORRECTION',
  'EMPLOYMENT_ENDED',
  'EMPLOYMENT_RESUMED',
  'PERIOD_CORRECTION',
  'POLICY_EXCEPTION',
  'SCOPE_CORRECTION',
  'SECURITY_RESPONSE',
  'SESSION_SECURITY',
  'TEMPORARY_ASSIGNMENT',
  'USER_REQUEST',
] as const;

const doctorEligibleRoles = ['CHIEF_MEDICAL_OFFICER', 'GENERAL_MANAGER', 'SUPER_ADMIN'] as const;

export interface AdministrationRequestContext {
  readonly correlationId: string;
  readonly principal: VerifiedRequestPrincipal;
  readonly requestId: string;
}

const toScope = (
  scope: Readonly<{ referenceId?: string; type: ScopeReference['type'] }>,
): ScopeReference =>
  scope.referenceId === undefined
    ? { type: scope.type }
    : { referenceId: scope.referenceId, type: scope.type };

const date = (value: string): Date => new Date(value);

@Injectable()
export class AdministrationService {
  public constructor(
    @Inject(ADMINISTRATION_REPOSITORY)
    private readonly repository: AdministrationRepository,
    @Inject(AUTHORIZATION_REPOSITORY)
    private readonly authorizationRepository: AuthorizationRepository,
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly authenticationRepository: AuthenticationRepository,
  ) {}

  public async listUsers(
    query: AdminUserListQuery,
    context: AdministrationRequestContext,
  ): Promise<AdministrationPage<AdminUserSummary>> {
    const result = await this.repository.listUsers(query);
    await this.recordView('AUTH_ADMIN_USER_VIEWED', undefined, 'internal_user_collection', context);
    return result;
  }

  public async getUser(
    userReference: string,
    context: AdministrationRequestContext,
  ): Promise<AdminUserDetail> {
    const result = await this.repository.getUser(userReference, new Date());
    if (result === undefined) throw new NotFoundException();
    await this.recordView('AUTH_ADMIN_USER_VIEWED', userReference, 'internal_user', context);
    return result;
  }

  public async listIdentities(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminIdentitySummary>> {
    return this.required(await this.repository.listIdentities(userReference, query));
  }

  public async setUserStatus(
    userReference: string,
    status: 'ACTIVE' | 'DISABLED',
    command: VersionedReasonDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    const action = status === 'ACTIVE' ? 'AUTH_ADMIN_USER_ENABLED' : 'AUTH_ADMIN_USER_DISABLED';
    const changedAt = new Date();
    const result = await this.repository.setUserStatus({
      actorInternalUserId: context.principal.internalUserId,
      audit: this.auditSet(action, userReference, 'internal_user', context),
      changedAt,
      expectedVersion: command.expectedVersion,
      userReference,
      reasonCode: command.reasonCode,
      status,
    });
    this.assertApplied(result);
  }

  public async setIdentityStatus(
    identityReference: string,
    status: 'ACTIVE' | 'INACTIVE',
    command: VersionedReasonDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    const action =
      status === 'ACTIVE' ? 'AUTH_ADMIN_IDENTITY_REACTIVATED' : 'AUTH_ADMIN_IDENTITY_DEACTIVATED';
    const result = await this.repository.setIdentityStatus({
      actorInternalUserId: context.principal.internalUserId,
      audit: this.auditSet(action, identityReference, 'external_identity', context),
      changedAt: new Date(),
      expectedVersion: command.expectedVersion,
      identityReference,
      reasonCode: command.reasonCode,
      status,
    });
    this.assertApplied(result);
  }

  public async listAssignments(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminAssignmentSummary>> {
    return this.required(await this.repository.listAssignments(userReference, query));
  }

  public async createAssignment(
    userReference: string,
    command: CreateAssignmentDto,
    context: AdministrationRequestContext,
  ): Promise<string> {
    this.assertReason(command.reasonCode);
    this.assertInterval(command.effectiveFrom, command.expiresAt);
    if (!canonicalRoleCodes.some((role) => role === command.roleCode)) {
      throw new BadRequestException('The role code is not canonical.');
    }
    for (const permissionCode of command.directPermissionCodes) {
      if (!isCanonicalPermissionCode(permissionCode)) {
        throw new BadRequestException('A direct permission code is not canonical.');
      }
      if (
        superAdminOnlyPermissionCodes.some((permission) => permission === permissionCode) &&
        command.roleCode !== 'SUPER_ADMIN'
      ) {
        throw new ForbiddenException('The role is not eligible for that permission.');
      }
      if (
        permissionCode === 'doctor_response.read' &&
        !doctorDataEligibleRoleCodes.some((role) => role === command.roleCode)
      ) {
        throw new ForbiddenException('The role is not eligible for doctor data.');
      }
      if (
        permissionCode === 'phone.decrypt' &&
        !phoneDecryptEligibleRoleCodes.some((role) => role === command.roleCode)
      ) {
        throw new ForbiddenException('The role is not eligible for phone decryption.');
      }
    }
    const scopes = command.scopes.map(toScope);
    this.assertScopes(scopes);
    const assignmentReference = randomUUID();
    const result = await this.repository.createAdminAssignment({
      assignmentReference,
      audit: this.auditSet(
        'AUTH_ADMIN_ASSIGNMENT_CREATED',
        assignmentReference,
        'user_assignment',
        context,
        { roleCode: command.roleCode, scopeTypes: scopes.map((scope) => scope.type) },
      ),
      createdById: context.principal.internalUserId,
      directPermissionCodes: command.directPermissionCodes,
      effectiveFrom: date(command.effectiveFrom),
      expectedUserVersion: command.expectedUserVersion,
      ...(command.expiresAt === undefined ? {} : { expiresAt: date(command.expiresAt) }),
      reasonCode: command.reasonCode,
      roleCode: command.roleCode,
      scopes,
      userReference,
    });
    this.assertApplied(result);
    return assignmentReference;
  }

  public async revokeAssignment(
    assignmentReference: string,
    command: VersionedReasonDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    const result = await this.repository.revokeAdminAssignment({
      assignmentReference,
      audit: this.auditSet(
        'AUTH_ADMIN_ASSIGNMENT_REVOKED',
        assignmentReference,
        'user_assignment',
        context,
      ),
      expectedVersion: command.expectedVersion,
      reasonCode: command.reasonCode,
      revokedAt: new Date(),
      revokedById: context.principal.internalUserId,
    });
    this.assertApplied(result);
  }

  public async replaceAssignmentScopes(
    assignmentReference: string,
    command: ReplaceScopesDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    const scopes = command.scopes.map(toScope);
    this.assertScopes(scopes);
    const result = await this.repository.replaceAdminAssignmentScopes({
      assignmentReference,
      audit: this.auditSet(
        'AUTH_ADMIN_ASSIGNMENT_SCOPE_CHANGED',
        assignmentReference,
        'user_assignment',
        context,
        { scopeTypes: scopes.map((scope) => scope.type) },
      ),
      changedById: context.principal.internalUserId,
      expectedVersion: command.expectedVersion,
      reasonCode: command.reasonCode,
      scopes,
    });
    this.assertApplied(result);
  }

  public async updateAssignmentPeriod(
    assignmentReference: string,
    command: UpdateEffectivePeriodDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    this.assertInterval(command.effectiveFrom, command.expiresAt);
    const result = await this.repository.updateAdminAssignmentPeriod({
      assignmentReference,
      audit: this.auditSet(
        'AUTH_ADMIN_ASSIGNMENT_PERIOD_CHANGED',
        assignmentReference,
        'user_assignment',
        context,
      ),
      changedById: context.principal.internalUserId,
      effectiveFrom: date(command.effectiveFrom),
      expectedVersion: command.expectedVersion,
      ...(command.expiresAt === undefined ? {} : { expiresAt: date(command.expiresAt) }),
      reasonCode: command.reasonCode,
    });
    this.assertApplied(result);
  }

  public async listDenies(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDenySummary>> {
    return this.required(await this.repository.listDenies(userReference, query));
  }

  public async createDeny(
    userReference: string,
    command: CreateDenyDto,
    context: AdministrationRequestContext,
  ): Promise<string> {
    this.assertReason(command.reasonCode);
    this.assertInterval(command.effectiveFrom, command.expiresAt);
    if (!isCanonicalPermissionCode(command.permissionCode)) {
      throw new BadRequestException('The permission code is not canonical.');
    }
    const scope = toScope(command.scope);
    this.assertScopes([scope]);
    const denyReference = randomUUID();
    const result = await this.repository.createAdminDeny({
      audit: this.auditSet('AUTH_ADMIN_DENY_CREATED', denyReference, 'explicit_deny', context, {
        permissionCode: command.permissionCode,
        scopeTypes: [scope.type],
      }),
      createdById: context.principal.internalUserId,
      denyReference,
      effectiveFrom: date(command.effectiveFrom),
      expectedUserVersion: command.expectedUserVersion,
      ...(command.expiresAt === undefined ? {} : { expiresAt: date(command.expiresAt) }),
      permissionCode: command.permissionCode,
      reasonCode: command.reasonCode,
      scope,
      userReference,
    });
    this.assertApplied(result);
    return denyReference;
  }

  public async revokeDeny(
    denyReference: string,
    command: VersionedReasonDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    const result = await this.repository.revokeAdminDeny({
      audit: this.auditSet('AUTH_ADMIN_DENY_REVOKED', denyReference, 'explicit_deny', context),
      denyReference,
      expectedVersion: command.expectedVersion,
      reasonCode: command.reasonCode,
      revokedAt: new Date(),
      revokedById: context.principal.internalUserId,
    });
    this.assertApplied(result);
  }

  public async listDoctorEligibility(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDoctorEligibilitySummary>> {
    return this.required(await this.repository.listDoctorEligibility(userReference, query));
  }

  public async createDoctorEligibility(
    userReference: string,
    command: CreateDoctorEligibilityDto,
    context: AdministrationRequestContext,
  ): Promise<string> {
    this.assertReason(command.reasonCode);
    this.assertInterval(command.effectiveFrom, command.expiresAt);
    const access = await this.repository.findEffectiveAccess(
      userReference,
      date(command.effectiveFrom),
    );
    if (access === undefined) throw new NotFoundException();
    if (
      !access.effectiveRoleCodes.some((role) =>
        doctorEligibleRoles.some((eligibleRole) => eligibleRole === role),
      )
    ) {
      throw new ForbiddenException('The user is not eligible for doctor data.');
    }
    const eligibilityReference = randomUUID();
    const result = await this.repository.createAdminDoctorEligibility({
      audit: this.auditSet(
        'AUTH_ADMIN_DOCTOR_ELIGIBILITY_GRANTED',
        eligibilityReference,
        'doctor_data_eligibility',
        context,
      ),
      createdById: context.principal.internalUserId,
      effectiveFrom: date(command.effectiveFrom),
      eligibilityReference,
      expectedUserVersion: command.expectedUserVersion,
      ...(command.expiresAt === undefined ? {} : { expiresAt: date(command.expiresAt) }),
      reasonCode: command.reasonCode,
      userReference,
    });
    this.assertApplied(result);
    return eligibilityReference;
  }

  public async revokeDoctorEligibility(
    eligibilityReference: string,
    command: VersionedReasonDto,
    context: AdministrationRequestContext,
  ): Promise<void> {
    this.assertReason(command.reasonCode);
    const result = await this.repository.revokeAdminDoctorEligibility({
      audit: this.auditSet(
        'AUTH_ADMIN_DOCTOR_ELIGIBILITY_REVOKED',
        eligibilityReference,
        'doctor_data_eligibility',
        context,
      ),
      eligibilityReference,
      expectedVersion: command.expectedVersion,
      reasonCode: command.reasonCode,
      revokedAt: new Date(),
      revokedById: context.principal.internalUserId,
    });
    this.assertApplied(result);
  }

  public async getCatalog(): Promise<
    AdminAuthorizationCatalog & {
      readonly administrationReasonCodes: typeof administrationReasonCodes;
      readonly rolePermissionMutation: 'READ_ONLY';
      readonly stepUpRequiredForMutations: true;
      readonly supportedScopeTypes: typeof authorizationScopeTypes;
    }
  > {
    const catalog = await this.repository.getAuthorizationCatalog();
    return {
      ...catalog,
      administrationReasonCodes,
      rolePermissionMutation: 'READ_ONLY' as const,
      stepUpRequiredForMutations: true,
      supportedScopeTypes: authorizationScopeTypes,
    };
  }

  public async getEffectiveAccess(
    userReference: string,
    context: AdministrationRequestContext,
  ): Promise<AdminEffectiveAccess> {
    const access = await this.repository.findEffectiveAccess(userReference, new Date());
    if (access === undefined) throw new NotFoundException();
    await this.recordView(
      'AUTH_ADMIN_EFFECTIVE_ACCESS_VIEWED',
      userReference,
      'internal_user',
      context,
    );
    return access;
  }

  public async listSessions(
    userReference: string,
    query: AdministrationPageQuery,
    context: AdministrationRequestContext,
  ): Promise<AdministrationPage<AdminSessionSummary>> {
    const sessions = this.required(
      await this.repository.listSessions(userReference, query, new Date()),
    );
    await this.recordView(
      'AUTH_ADMIN_SESSION_LIST_ACCESSED',
      userReference,
      'internal_user',
      context,
    );
    return sessions;
  }

  public async revokeSession(
    sessionReference: string,
    reasonCode: string,
    context: AdministrationRequestContext,
  ): Promise<boolean> {
    this.assertReason(reasonCode);
    const result = await this.repository.revokeAdminSession({
      audit: this.audit('AUTH_ADMIN_SESSION_REVOKED', sessionReference, 'auth_session', context),
      reasonCode,
      revokedAt: new Date(),
      sessionReference,
    });
    if (result === undefined) throw new NotFoundException();
    return result;
  }

  public async revokeAllSessions(
    userReference: string,
    reasonCode: string,
    context: AdministrationRequestContext,
  ): Promise<number> {
    this.assertReason(reasonCode);
    const result = await this.repository.revokeAllAdminSessions({
      audit: this.audit('AUTH_ADMIN_ALL_SESSIONS_REVOKED', userReference, 'internal_user', context),
      reasonCode,
      revokedAt: new Date(),
      userReference,
    });
    if (result === undefined) throw new NotFoundException();
    return result;
  }

  public async forceReauthentication(
    userReference: string,
    reasonCode: string,
    context: AdministrationRequestContext,
  ): Promise<number> {
    this.assertReason(reasonCode);
    const internalUserId = await this.repository.resolveInternalUserId(userReference);
    if (internalUserId === undefined) throw new NotFoundException();
    const now = new Date();
    return this.authenticationRepository.forceUserReauthentication(internalUserId, now, [
      this.audit('AUTH_ADMIN_FORCE_REAUTHENTICATION', userReference, 'internal_user', context),
      this.audit('AUTH_ADMIN_ALL_SESSIONS_REVOKED', userReference, 'internal_user', context),
    ]);
  }

  private required<T>(value: T | undefined): T {
    if (value === undefined) throw new NotFoundException();
    return value;
  }

  private assertReason(reasonCode: string): void {
    if (!administrationReasonCodes.some((allowed) => allowed === reasonCode)) {
      throw new BadRequestException('The reason code is not approved.');
    }
  }

  private assertInterval(effectiveFrom: string, expiresAt: string | undefined): void {
    const start = date(effectiveFrom);
    const end = expiresAt === undefined ? undefined : date(expiresAt);
    if (Number.isNaN(start.getTime()) || (end !== undefined && end <= start)) {
      throw new BadRequestException('The effective interval is invalid.');
    }
    if (end !== undefined && end <= new Date()) {
      throw new BadRequestException('An assignment or restriction cannot be expired at creation.');
    }
  }

  private assertScopes(scopes: readonly ScopeReference[]): void {
    const global = scopes.filter((scope) => scope.type === 'GLOBAL');
    if (global.length > 0 && scopes.length !== 1) {
      throw new BadRequestException('Global scope cannot be combined with another scope.');
    }
    for (const scope of scopes) {
      if (
        (scope.type === 'GLOBAL' && scope.referenceId !== undefined) ||
        (scope.type !== 'GLOBAL' && scope.referenceId === undefined)
      ) {
        throw new BadRequestException('The scope reference shape is invalid.');
      }
    }
    const physical = scopes.some((scope) => scope.type === 'FLOOR' || scope.type === 'LOCATION');
    const anchor = scopes.some(
      (scope) =>
        scope.type === 'ORGANIZATION' || scope.type === 'DEPARTMENT' || scope.type === 'UNIT',
    );
    if (physical && !anchor) {
      throw new BadRequestException('Physical scopes require an organization anchor.');
    }
  }

  private assertApplied(result: AdministrationMutationResult): void {
    if (result === 'APPLIED') return;
    if (result === 'NOT_FOUND') throw new NotFoundException();
    if (result === 'LAST_SUPER_ADMIN') {
      throw new AdministrationConflictException('ADMINISTRATION_LAST_SUPER_ADMIN');
    }
    if (result === 'DUPLICATE') {
      throw new AdministrationConflictException('ADMINISTRATION_DUPLICATE');
    }
    if (result === 'INVALID_STATE') {
      throw new AdministrationConflictException('ADMINISTRATION_INVALID_STATE');
    }
    throw new AdministrationConflictException('ADMINISTRATION_STALE_WRITE');
  }

  private auditSet(
    action: string,
    targetId: string,
    targetType: string,
    context: AdministrationRequestContext,
    metadata: AuthorizationAuditInput['safeMetadata'] = { state: 'CHANGED' },
  ): AdministrationAuditSet {
    return {
      conflict: this.audit(
        'AUTH_ADMIN_CONFLICT_REJECTED',
        targetId,
        targetType,
        context,
        'CONFLICT',
        'DENIED',
      ),
      lastSuperAdmin: this.audit(
        'AUTH_ADMIN_LAST_SUPER_ADMIN_PROTECTION_TRIGGERED',
        targetId,
        targetType,
        context,
        'LAST_SUPER_ADMIN',
        'DENIED',
      ),
      success: this.audit(action, targetId, targetType, context, undefined, 'SUCCESS', metadata),
    };
  }

  private audit(
    action: string,
    targetId: string | undefined,
    targetType: string,
    context: AdministrationRequestContext,
    reasonCode?: string,
    outcome: AuthorizationAuditInput['outcome'] = 'SUCCESS',
    safeMetadata: AuthorizationAuditInput['safeMetadata'] = { state: 'COMPLETED' },
  ): AuthorizationAuditInput {
    return {
      action,
      actorId: context.principal.internalUserId,
      actorType: 'STAFF',
      authenticationStrength: context.principal.authenticationStrength,
      correlationId: context.correlationId,
      eventId: randomUUID(),
      occurredAtUtc: new Date(),
      outcome,
      ...(reasonCode === undefined ? {} : { reasonCode }),
      requestId: context.requestId,
      safeMetadata,
      sourceChannel: 'API',
      ...(targetId === undefined ? {} : { targetId }),
      targetType,
    };
  }

  private async recordView(
    action: string,
    targetId: string | undefined,
    targetType: string,
    context: AdministrationRequestContext,
  ): Promise<void> {
    await this.authorizationRepository.appendAuditEvent(
      this.audit(action, targetId, targetType, context, undefined, 'SUCCESS', { state: 'VIEWED' }),
    );
  }
}
