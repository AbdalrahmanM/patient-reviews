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

export const authenticationStrengths = ['STANDARD', 'MFA', 'STEP_UP_VERIFIED'] as const;
export type AuthenticationStrength = (typeof authenticationStrengths)[number];

export const authorizationScopeTypes = [
  'GLOBAL',
  'ORGANIZATION',
  'DEPARTMENT',
  'UNIT',
  'FLOOR',
  'LOCATION',
  'QR_SOURCE',
  'OBJECT',
] as const;
export type AuthorizationScopeType = (typeof authorizationScopeTypes)[number];

export interface ScopeReference {
  readonly referenceId?: string;
  readonly type: AuthorizationScopeType;
}

export interface AuthorizationResourceScope {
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
  readonly created: boolean;
  readonly externalIdentityId: string;
  readonly identityStatus: 'ACTIVE' | 'INACTIVE';
  readonly internalUserId: string;
  readonly userStatus: 'ACTIVE' | 'DISABLED';
}

export interface CreateAuthSessionInput {
  readonly absoluteExpiresAt: Date;
  readonly auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]];
  readonly authenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly createdAt: Date;
  readonly csrfTokenHash: string;
  readonly externalIdentityId: string;
  readonly id: string;
  readonly idleExpiresAt: Date;
  readonly internalUserId: string;
  readonly locale: Locale;
  readonly tokenHash: string;
}

export interface AuthenticatedSession {
  readonly absoluteExpiresAt: Date;
  readonly authenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly csrfTokenHash: string;
  readonly externalIdentityId: string;
  readonly identityStatus: 'ACTIVE' | 'INACTIVE';
  readonly idleExpiresAt: Date;
  readonly internalUserId: string;
  readonly lastSeenAt: Date;
  readonly locale: Locale;
  readonly rotatedAt: Date;
  readonly sessionId: string;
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
  createAuthSession(input: CreateAuthSessionInput): Promise<void>;
  createAuthTransaction(input: CreateAuthTransactionInput): Promise<void>;
  findActiveSessionByTokenHash(tokenHash: string): Promise<AuthenticatedSession | undefined>;
  hasActiveAssignment(internalUserId: string, now: Date): Promise<boolean>;
  jitResolveIdentity(input: JitIdentityInput): Promise<JitIdentityResult>;
  markAuthTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void>;
  replaceCsrfToken(sessionId: string, csrfTokenHash: string): Promise<boolean>;
  revokeAuthSession(input: RevokeAuthSessionInput): Promise<boolean>;
  rotateAuthSession(input: RotateAuthSessionInput): Promise<boolean>;
  touchAuthSession(sessionId: string, lastSeenAt: Date, idleExpiresAt: Date): Promise<void>;
}
