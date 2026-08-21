export type Locale = 'tr' | 'ar' | 'en';

export type TextDirection = 'ltr' | 'rtl';

export type ServiceHealthStatus = 'ok' | 'degraded' | 'unavailable';

declare const correlationIdBrand: unique symbol;

export type CorrelationId = string & { readonly [correlationIdBrand]: 'CorrelationId' };

export interface ApiSuccess<TData, TMeta = never> {
  readonly data: TData;
  readonly meta?: TMeta;
}

export interface ApiFieldError {
  readonly code: string;
  readonly field: string;
}

export interface ApiError {
  readonly error: {
    readonly code: string;
    readonly correlationId: CorrelationId;
    readonly fieldErrors?: readonly ApiFieldError[];
    readonly message: string;
  };
}

export * from './survey';
export * from './qr-source';
export * from './response';
export * from './case';
export * from './facility-issue';

export const authenticationStrengths = ['STANDARD', 'MFA', 'STEP_UP_VERIFIED'] as const;
export type AuthenticationStrength = (typeof authenticationStrengths)[number];

export const stepUpPurposes = [
  'PHONE_DECRYPT',
  'SECURITY_ADMINISTRATION',
  'SESSION_REVOCATION',
  'SENSITIVE_EXPORT',
  'OTHER_APPROVED_SENSITIVE_ACTION',
] as const;
export type StepUpPurpose = (typeof stepUpPurposes)[number];

export const authorizationScopeTypes = [
  'GLOBAL',
  'ORGANIZATION',
  'DEPARTMENT',
  'UNIT',
  'FLOOR',
  'LOCATION',
  'CONTEXT',
  'QR_SOURCE',
  'OBJECT',
] as const;
export type AuthorizationScopeType = (typeof authorizationScopeTypes)[number];

export interface ScopeReference {
  readonly referenceId?: string;
  readonly type: AuthorizationScopeType;
}

export interface AuthorizationResourceScope {
  readonly contextIds?: readonly string[];
  readonly departmentId?: string;
  readonly floorId?: string;
  readonly global?: boolean;
  readonly locationId?: string;
  readonly objectId?: string;
  readonly organizationId?: string;
  readonly qrSourceId?: string;
  readonly unitId?: string;
}

export interface VerifiedRequestPrincipal {
  readonly authenticationStrength: AuthenticationStrength;
  readonly externalIdentityId?: string;
  readonly internalUserId: string;
  readonly kind: 'VERIFIED_INTERNAL';
}

export const authorizationDecisionCodes = [
  'ALLOW',
  'DENY_NO_PRINCIPAL',
  'DENY_USER_NOT_FOUND',
  'DENY_USER_INACTIVE',
  'DENY_NO_ACTIVE_ASSIGNMENT',
  'DENY_EXPLICIT',
  'DENY_PERMISSION',
  'DENY_SCOPE',
  'DENY_DOCTOR_ELIGIBILITY',
  'DENY_STEP_UP_REQUIRED',
] as const;
export type AuthorizationDecisionCode = (typeof authorizationDecisionCodes)[number];

export interface AuthorizationDecision {
  readonly code: AuthorizationDecisionCode;
  readonly evaluatedAt: Date;
  readonly outcome: 'ALLOW' | 'DENY';
  readonly requiredPermission: string;
}

export interface AuthorizationRequirement {
  readonly auditSuccess?: boolean;
  readonly doctorData?: boolean;
  readonly minimumAuthenticationStrength?: AuthenticationStrength;
  readonly permission: string;
}

export interface AuthorizationAssignmentSnapshot {
  readonly directPermissionCodes: readonly string[];
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly id: string;
  readonly revokedAt?: Date;
  readonly roleCode: string;
  readonly rolePermissionCodes: readonly string[];
  readonly scopes: readonly ScopeReference[];
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
}

export interface ExplicitDenySnapshot {
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly permissionCode: string;
  readonly revokedAt?: Date;
  readonly scope: ScopeReference;
}

export interface DoctorEligibilitySnapshot {
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly revokedAt?: Date;
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
}

export interface AuthorizationSnapshot {
  readonly assignments: readonly AuthorizationAssignmentSnapshot[];
  readonly doctorEligibility: readonly DoctorEligibilitySnapshot[];
  readonly explicitDenies: readonly ExplicitDenySnapshot[];
  readonly internalUserId: string;
  readonly userStatus: 'ACTIVE' | 'DISABLED';
}

export interface AuthorizationAuditInput {
  readonly action: string;
  readonly actorId?: string;
  readonly actorType: 'PUBLIC' | 'STAFF' | 'SYSTEM' | 'WORKER' | 'INTEGRATION';
  readonly authenticationStrength?: AuthenticationStrength;
  readonly correlationId: string;
  readonly eventId: string;
  readonly occurredAtUtc: Date;
  readonly outcome: 'SUCCESS' | 'DENIED' | 'FAILED';
  readonly reasonCode?: string;
  readonly requestId: string;
  readonly safeMetadata: Readonly<Record<string, string | number | boolean | readonly string[]>>;
  readonly scope?: ScopeReference;
  readonly sourceChannel: 'PATIENT_WEB' | 'STAFF_WEB' | 'API' | 'WORKER' | 'INTEGRATION';
  readonly targetId?: string;
  readonly targetType: string;
}

export interface AuthorizationRepository {
  appendAuditEvent(input: AuthorizationAuditInput): Promise<void>;
  findAuthorizationSnapshot(internalUserId: string): Promise<AuthorizationSnapshot | undefined>;
}

export interface GrantAssignmentPersistenceInput {
  readonly assignmentId: string;
  readonly audit: AuthorizationAuditInput;
  readonly createdById: string;
  readonly directPermissionCodes: readonly string[];
  readonly directPermissionReasonCode?: string;
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly internalUserId: string;
  readonly roleCode: string;
  readonly scopes: readonly ScopeReference[];
}

export interface RevokeAssignmentPersistenceInput {
  readonly assignmentId: string;
  readonly audit: AuthorizationAuditInput;
  readonly reasonCode: string;
  readonly revokedAt: Date;
  readonly revokedById: string;
}

export interface ExpireAssignmentPersistenceInput {
  readonly assignmentId: string;
  readonly audit: AuthorizationAuditInput;
  readonly expiredAt: Date;
}

export interface CreateExplicitDenyPersistenceInput {
  readonly audit: AuthorizationAuditInput;
  readonly createdById: string;
  readonly denyId: string;
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly internalUserId: string;
  readonly permissionCode: string;
  readonly reasonCode: string;
  readonly scope: ScopeReference;
}

export interface CreateDoctorEligibilityPersistenceInput {
  readonly audit: AuthorizationAuditInput;
  readonly createdById: string;
  readonly effectiveFrom: Date;
  readonly eligibilityId: string;
  readonly expiresAt?: Date;
  readonly internalUserId: string;
  readonly reasonCode: string;
}

export interface DisableInternalUserPersistenceInput {
  readonly audit: AuthorizationAuditInput;
  readonly disabledAt: Date;
  readonly disabledById: string;
  readonly internalUserId: string;
  readonly reasonCode: string;
}

export interface CreateInternalUserIdentityPersistenceInput {
  readonly audit: AuthorizationAuditInput;
  readonly externalIdentityId: string;
  readonly externalSubjectId: string;
  readonly internalUserId: string;
  readonly tenantId: string;
}

export interface AuthorizationAdministrationRepository extends AuthorizationRepository {
  createDoctorEligibility(input: CreateDoctorEligibilityPersistenceInput): Promise<void>;
  createExplicitDeny(input: CreateExplicitDenyPersistenceInput): Promise<void>;
  createInternalUserWithIdentity(input: CreateInternalUserIdentityPersistenceInput): Promise<void>;
  disableInternalUser(input: DisableInternalUserPersistenceInput): Promise<void>;
  expireAssignment(input: ExpireAssignmentPersistenceInput): Promise<void>;
  grantAssignment(input: GrantAssignmentPersistenceInput): Promise<void>;
  revokeAssignment(input: RevokeAssignmentPersistenceInput): Promise<void>;
}

export interface CreateAuthTransactionInput {
  readonly audit: AuthorizationAuditInput;
  readonly correlationId: string;
  readonly expiresAt: Date;
  readonly id: string;
  readonly locale: Locale;
  readonly nonceHash: string;
  readonly pkceVerifierAuthTag: string;
  readonly pkceVerifierCiphertext: string;
  readonly pkceVerifierIv: string;
  readonly requestId: string;
  readonly returnPath: string;
  readonly stateHash: string;
}

export interface ConsumedAuthTransaction {
  readonly correlationId: string;
  readonly id: string;
  readonly locale: Locale;
  readonly nonceHash: string;
  readonly pkceVerifierAuthTag: string;
  readonly pkceVerifierCiphertext: string;
  readonly pkceVerifierIv: string;
  readonly requestId: string;
  readonly returnPath: string;
}

export interface JitIdentityInput {
  readonly auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]];
  readonly externalIdentityId: string;
  readonly externalSubjectId: string;
  readonly internalUserId: string;
  readonly observedAt: Date;
  readonly tenantId: string;
}

export interface JitIdentityResult {
  readonly authorizationVersion: number;
  readonly created: boolean;
  readonly externalIdentityId: string;
  readonly identityStatus: 'ACTIVE' | 'INACTIVE';
  readonly internalUserId: string;
  readonly securityStamp: number;
  readonly userStatus: 'ACTIVE' | 'DISABLED';
}

export interface CreateAuthSessionInput {
  readonly absoluteExpiresAt: Date;
  readonly auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]];
  readonly authenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly authorizationVersionAtIssue: number;
  readonly baselineAuthenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly createdAt: Date;
  readonly csrfTokenHash: string;
  readonly externalIdentityId: string;
  readonly id: string;
  readonly idleExpiresAt: Date;
  readonly internalUserId: string;
  readonly locale: Locale;
  readonly securityStampAtIssue: number;
  readonly sessionReference: string;
  readonly tokenHash: string;
}

export interface AuthenticatedSession {
  readonly absoluteExpiresAt: Date;
  readonly authenticationStrength: AuthenticationStrength;
  readonly authorizationVersion: number;
  readonly authorizationVersionAtIssue: number;
  readonly baselineAuthenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly csrfTokenHash: string;
  readonly createdAt: Date;
  readonly externalIdentityId: string;
  readonly identityStatus: 'ACTIVE' | 'INACTIVE';
  readonly idleExpiresAt: Date;
  readonly internalUserId: string;
  readonly lastSeenAt: Date;
  readonly locale: Locale;
  readonly rotatedAt: Date;
  readonly sessionId: string;
  readonly sessionReference: string;
  readonly securityStamp: number;
  readonly securityStampAtIssue: number;
  readonly sessionsValidAfter: Date;
  readonly stepUpExpiresAt?: Date;
  readonly stepUpPurpose?: StepUpPurpose;
  readonly stepUpVerifiedAt?: Date;
  readonly userStatus: 'ACTIVE' | 'DISABLED';
  readonly version: number;
}

export interface RotateAuthSessionInput {
  readonly audit: AuthorizationAuditInput;
  readonly csrfTokenHash: string;
  readonly idleExpiresAt: Date;
  readonly rotatedAt: Date;
  readonly sessionId: string;
  readonly tokenHash: string;
  readonly version: number;
}

export interface CreateStepUpTransactionInput {
  readonly audit: AuthorizationAuditInput;
  readonly correlationId: string;
  readonly expiresAt: Date;
  readonly externalIdentityId: string;
  readonly id: string;
  readonly internalUserId: string;
  readonly locale: Locale;
  readonly nonceHash: string;
  readonly pkceVerifierAuthTag: string;
  readonly pkceVerifierCiphertext: string;
  readonly pkceVerifierIv: string;
  readonly purpose: StepUpPurpose;
  readonly requestId: string;
  readonly returnPath: string;
  readonly sessionId: string;
  readonly stateHash: string;
}

export type ConsumedStepUpTransaction = Omit<
  CreateStepUpTransactionInput,
  'audit' | 'expiresAt' | 'stateHash'
>;

export interface ElevateSessionInput {
  readonly audit: AuthorizationAuditInput;
  readonly csrfTokenHash: string;
  readonly expiresAt: Date;
  readonly purpose: StepUpPurpose;
  readonly sessionId: string;
  readonly tokenHash: string;
  readonly verifiedAt: Date;
  readonly version: number;
}

export interface SessionSummary {
  readonly absoluteExpiresAt: Date;
  readonly authenticationStrength: AuthenticationStrength;
  readonly createdAt: Date;
  readonly lastSeenAt: Date;
  readonly reference: string;
  readonly revoked: boolean;
}

export interface RevokeAuthSessionInput {
  readonly auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]];
  readonly reasonCode: string;
  readonly revokedAt: Date;
  readonly sessionId: string;
}

export interface AuthenticationRepository {
  appendAuthenticationAuditEvent(input: AuthorizationAuditInput): Promise<void>;
  cleanupAuthenticationState(
    now: Date,
  ): Promise<{ readonly sessions: number; readonly transactions: number }>;
  consumeAuthTransaction(
    stateHash: string,
    consumedAt: Date,
  ): Promise<ConsumedAuthTransaction | undefined>;
  consumeStepUpTransaction(
    stateHash: string,
    sessionId: string,
    consumedAt: Date,
  ): Promise<ConsumedStepUpTransaction | undefined>;
  createAuthSession(input: CreateAuthSessionInput): Promise<void>;
  createAuthTransaction(input: CreateAuthTransactionInput): Promise<void>;
  createStepUpTransaction(input: CreateStepUpTransactionInput): Promise<void>;
  downgradeSessionStrength(
    sessionId: string,
    downgradedAt: Date,
    audit: AuthorizationAuditInput,
  ): Promise<boolean>;
  elevateSession(input: ElevateSessionInput): Promise<boolean>;
  findActiveSessionByTokenHash(tokenHash: string): Promise<AuthenticatedSession | undefined>;
  findExternalIdentityObjectId(externalIdentityId: string): Promise<string | undefined>;
  forceUserReauthentication(
    internalUserId: string,
    invalidAfter: Date,
    auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]],
  ): Promise<number>;
  hasActiveAssignment(internalUserId: string, now: Date): Promise<boolean>;
  jitResolveIdentity(input: JitIdentityInput): Promise<JitIdentityResult>;
  markAuthTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void>;
  markStepUpTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void>;
  listUserSessions(internalUserId: string): Promise<readonly SessionSummary[]>;
  replaceCsrfToken(sessionId: string, csrfTokenHash: string): Promise<boolean>;
  revokeAuthSession(input: RevokeAuthSessionInput): Promise<boolean>;
  revokeOtherUserSessions(
    internalUserId: string,
    currentSessionId: string,
    revokedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<number>;
  revokeUserSessionByReference(
    internalUserId: string,
    reference: string,
    revokedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<{ readonly current: boolean; readonly revoked: boolean }>;
  rotateAuthSession(input: RotateAuthSessionInput): Promise<boolean>;
  touchAuthSession(sessionId: string, lastSeenAt: Date, idleExpiresAt: Date): Promise<void>;
}

export type AdministrationMutationResult =
  'APPLIED' | 'CONFLICT' | 'DUPLICATE' | 'INVALID_STATE' | 'LAST_SUPER_ADMIN' | 'NOT_FOUND';

export interface AdministrationAuditSet {
  readonly conflict: AuthorizationAuditInput;
  readonly lastSuperAdmin: AuthorizationAuditInput;
  readonly success: AuthorizationAuditInput;
}

export interface AdministrationPageQuery {
  readonly cursor?: string;
  readonly limit: number;
}

export interface AdministrationPage<T> {
  readonly items: readonly T[];
  readonly nextCursor?: string;
}

export interface AdminUserSummary {
  readonly createdAt: Date;
  readonly reference: string;
  readonly status: 'ACTIVE' | 'DISABLED';
  readonly updatedAt: Date;
  readonly version: number;
}

export interface AdminUserDetail extends AdminUserSummary {
  readonly activeIdentityCount: number;
  readonly effectiveRoleCodes: readonly string[];
  readonly hasActiveAssignment: boolean;
}

export interface AdminIdentitySummary {
  readonly createdAt: Date;
  readonly deactivatedAt?: Date;
  readonly lastObservedAt?: Date;
  readonly provider: 'MICROSOFT_ENTRA';
  readonly reference: string;
  readonly status: 'ACTIVE' | 'INACTIVE';
  readonly tenantClassification: 'CONFIGURED_TENANT';
  readonly version: number;
}

export interface AdminAssignmentSummary {
  readonly directPermissionCodes: readonly string[];
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly reference: string;
  readonly roleCode: string;
  readonly scopes: readonly ScopeReference[];
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  readonly version: number;
}

export interface AdminDenySummary {
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly permissionCode: string;
  readonly reasonCode: string;
  readonly reference: string;
  readonly revokedAt?: Date;
  readonly scope: ScopeReference;
  readonly version: number;
}

export interface AdminDoctorEligibilitySummary {
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly reasonCode: string;
  readonly reference: string;
  readonly revokedAt?: Date;
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  readonly version: number;
}

export interface AdminSessionSummary extends SessionSummary {
  readonly baselineAuthenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
}

export interface AdminCatalogRole {
  readonly code: string;
  readonly description: string;
  readonly permissionCodes: readonly string[];
}

export interface AdminCatalogPermission {
  readonly code: string;
  readonly dataClass: 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED_SENSITIVE';
  readonly description: string;
}

export interface AdminAuthorizationCatalog {
  readonly permissions: readonly AdminCatalogPermission[];
  readonly roles: readonly AdminCatalogRole[];
}

export interface AdminEffectiveAccess {
  readonly applicableDenies: readonly AdminDenySummary[];
  readonly doctorDataEligible: boolean;
  readonly effectivePermissionCodes: readonly string[];
  readonly effectiveRoleCodes: readonly string[];
  readonly scopes: readonly ScopeReference[];
  readonly userReference: string;
}

export interface AdminUserListQuery extends AdministrationPageQuery {
  readonly status?: 'ACTIVE' | 'DISABLED';
}

export interface VersionedAdminMutationInput {
  readonly audit: AdministrationAuditSet;
  readonly expectedVersion: number;
}

export interface SetUserStatusInput extends VersionedAdminMutationInput {
  readonly actorInternalUserId: string;
  readonly changedAt: Date;
  readonly reasonCode: string;
  readonly status: 'ACTIVE' | 'DISABLED';
  readonly userReference: string;
}

export interface SetIdentityStatusInput extends VersionedAdminMutationInput {
  readonly actorInternalUserId: string;
  readonly changedAt: Date;
  readonly identityReference: string;
  readonly reasonCode: string;
  readonly status: 'ACTIVE' | 'INACTIVE';
}

export interface CreateAdminAssignmentInput {
  readonly assignmentReference: string;
  readonly audit: AdministrationAuditSet;
  readonly createdById: string;
  readonly directPermissionCodes: readonly string[];
  readonly effectiveFrom: Date;
  readonly expectedUserVersion: number;
  readonly expiresAt?: Date;
  readonly reasonCode: string;
  readonly roleCode: string;
  readonly scopes: readonly ScopeReference[];
  readonly userReference: string;
}

export interface RevokeAdminAssignmentInput extends VersionedAdminMutationInput {
  readonly assignmentReference: string;
  readonly reasonCode: string;
  readonly revokedAt: Date;
  readonly revokedById: string;
}

export interface ReplaceAdminAssignmentScopesInput extends VersionedAdminMutationInput {
  readonly assignmentReference: string;
  readonly changedById: string;
  readonly reasonCode: string;
  readonly scopes: readonly ScopeReference[];
}

export interface UpdateAdminAssignmentPeriodInput extends VersionedAdminMutationInput {
  readonly assignmentReference: string;
  readonly changedById: string;
  readonly effectiveFrom: Date;
  readonly expiresAt?: Date;
  readonly reasonCode: string;
}

export interface CreateAdminDenyInput {
  readonly audit: AdministrationAuditSet;
  readonly createdById: string;
  readonly denyReference: string;
  readonly effectiveFrom: Date;
  readonly expectedUserVersion: number;
  readonly expiresAt?: Date;
  readonly permissionCode: string;
  readonly reasonCode: string;
  readonly scope: ScopeReference;
  readonly userReference: string;
}

export interface RevokeAdminDenyInput extends VersionedAdminMutationInput {
  readonly denyReference: string;
  readonly reasonCode: string;
  readonly revokedAt: Date;
  readonly revokedById: string;
}

export interface CreateAdminDoctorEligibilityInput {
  readonly audit: AdministrationAuditSet;
  readonly createdById: string;
  readonly effectiveFrom: Date;
  readonly eligibilityReference: string;
  readonly expectedUserVersion: number;
  readonly expiresAt?: Date;
  readonly reasonCode: string;
  readonly userReference: string;
}

export interface RevokeAdminDoctorEligibilityInput extends VersionedAdminMutationInput {
  readonly eligibilityReference: string;
  readonly reasonCode: string;
  readonly revokedAt: Date;
  readonly revokedById: string;
}

export interface AdminSessionMutationInput {
  readonly audit: AuthorizationAuditInput;
  readonly reasonCode: string;
  readonly revokedAt: Date;
  readonly sessionReference?: string;
  readonly userReference?: string;
}

export interface AdministrationRepository {
  createAdminAssignment(input: CreateAdminAssignmentInput): Promise<AdministrationMutationResult>;
  createAdminDeny(input: CreateAdminDenyInput): Promise<AdministrationMutationResult>;
  createAdminDoctorEligibility(
    input: CreateAdminDoctorEligibilityInput,
  ): Promise<AdministrationMutationResult>;
  findEffectiveAccess(userReference: string, now: Date): Promise<AdminEffectiveAccess | undefined>;
  getAuthorizationCatalog(): Promise<AdminAuthorizationCatalog>;
  getUser(userReference: string, now: Date): Promise<AdminUserDetail | undefined>;
  listAssignments(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminAssignmentSummary> | undefined>;
  listDenies(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDenySummary> | undefined>;
  listDoctorEligibility(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDoctorEligibilitySummary> | undefined>;
  listIdentities(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminIdentitySummary> | undefined>;
  listSessions(
    userReference: string,
    query: AdministrationPageQuery,
    now: Date,
  ): Promise<AdministrationPage<AdminSessionSummary> | undefined>;
  listUsers(query: AdminUserListQuery): Promise<AdministrationPage<AdminUserSummary>>;
  replaceAdminAssignmentScopes(
    input: ReplaceAdminAssignmentScopesInput,
  ): Promise<AdministrationMutationResult>;
  resolveInternalUserId(userReference: string): Promise<string | undefined>;
  revokeAllAdminSessions(input: AdminSessionMutationInput): Promise<number | undefined>;
  revokeAdminAssignment(input: RevokeAdminAssignmentInput): Promise<AdministrationMutationResult>;
  revokeAdminDeny(input: RevokeAdminDenyInput): Promise<AdministrationMutationResult>;
  revokeAdminDoctorEligibility(
    input: RevokeAdminDoctorEligibilityInput,
  ): Promise<AdministrationMutationResult>;
  revokeAdminSession(input: AdminSessionMutationInput): Promise<boolean | undefined>;
  setIdentityStatus(input: SetIdentityStatusInput): Promise<AdministrationMutationResult>;
  setUserStatus(input: SetUserStatusInput): Promise<AdministrationMutationResult>;
  updateAdminAssignmentPeriod(
    input: UpdateAdminAssignmentPeriodInput,
  ): Promise<AdministrationMutationResult>;
}
