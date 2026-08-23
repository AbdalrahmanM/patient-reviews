import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';

import type { CorrelationId } from '@medar/types';

export const REDACTED_VALUE = '[REDACTED]';

export const sensitiveKeyFragments = [
  'authorization',
  'cookie',
  'password',
  'phone',
  'secret',
  'session',
  'token',
] as const;

export const securityHeaders = {
  contentTypeOptions: 'nosniff',
  frameOptions: 'DENY',
  referrerPolicy: 'no-referrer',
} as const;

const correlationIdPattern = /^[A-Za-z0-9._-]{8,128}$/;

const isSensitiveKey = (key: string): boolean => {
  const normalized = key.toLowerCase().replaceAll(/[^a-z0-9]/g, '');
  return sensitiveKeyFragments.some((fragment) => normalized.includes(fragment));
};

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const redactSensitiveValues = (value: unknown, key = ''): unknown => {
  if (key.length > 0 && isSensitiveKey(key)) {
    return REDACTED_VALUE;
  }

  if (Array.isArray(value)) {
    return value.map((entry) => redactSensitiveValues(entry));
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([entryKey, entryValue]) => [
        entryKey,
        redactSensitiveValues(entryValue, entryKey),
      ]),
    );
  }

  return value;
};

export const createCorrelationId = (): CorrelationId => randomUUID() as CorrelationId;

export const createOpaqueToken = (byteLength = 32): string =>
  randomBytes(byteLength).toString('base64url');

export const hashOpaqueToken = (value: string): string =>
  createHash('sha256').update(value, 'utf8').digest('hex');

export const createPkceChallenge = (verifier: string): string =>
  createHash('sha256').update(verifier, 'ascii').digest('base64url');

const containsControlCharacter = (value: string): boolean => {
  for (let index = 0; index < value.length; index += 1) {
    const codeUnit = value.charCodeAt(index);
    if (codeUnit <= 31 || codeUnit === 127) {
      return true;
    }
  }
  return false;
};

export const isValidLocalReturnPath = (value: string): boolean => {
  if (
    value.length === 0 ||
    value.length > 512 ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.includes('?') ||
    value.includes('#') ||
    containsControlCharacter(value)
  ) {
    return false;
  }

  try {
    return new URL(value, 'https://local.invalid').origin === 'https://local.invalid';
  } catch (_error: unknown) {
    return false;
  }
};

export interface ProtectedValue {
  readonly authTag: string;
  readonly ciphertext: string;
  readonly iv: string;
}

export const protectValue = (plaintext: string, base64Key: string): ProtectedValue => {
  const key = Buffer.from(base64Key, 'base64');
  if (key.byteLength !== 32) {
    throw new Error('Protection key must be 32 bytes.');
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return {
    authTag: cipher.getAuthTag().toString('base64url'),
    ciphertext: ciphertext.toString('base64url'),
    iv: iv.toString('base64url'),
  };
};

export const unprotectValue = (value: ProtectedValue, base64Key: string): string => {
  const key = Buffer.from(base64Key, 'base64');
  if (key.byteLength !== 32) {
    throw new Error('Protection key must be 32 bytes.');
  }
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(value.iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(value.authTag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(value.ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
};

export const matchesOpaqueTokenHash = (value: string, expectedHexHash: string): boolean => {
  const actual = Buffer.from(hashOpaqueToken(value), 'hex');
  const expected = Buffer.from(expectedHexHash, 'hex');
  return actual.byteLength === expected.byteLength && timingSafeEqual(actual, expected);
};

export const authenticationStrengthFromClaims = (
  claims: Readonly<Record<string, unknown>>,
): 'STANDARD' | 'MFA' => {
  const methods = claims['amr'];
  return Array.isArray(methods) && methods.some((method) => method === 'mfa') ? 'MFA' : 'STANDARD';
};

export const parseCorrelationId = (value: string | undefined): CorrelationId | undefined =>
  value !== undefined && correlationIdPattern.test(value) ? (value as CorrelationId) : undefined;

export const getOrCreateCorrelationId = (value: string | undefined): CorrelationId =>
  parseCorrelationId(value) ?? createCorrelationId();

export const toSafeErrorMessage = (error: unknown): string =>
  error instanceof Error && error.name === 'ValidationError'
    ? 'The request could not be validated.'
    : 'The operation could not be completed.';

export const canonicalRoleCodes = [
  'SUPER_ADMIN',
  'GENERAL_MANAGER',
  'CHIEF_MEDICAL_OFFICER',
  'DEPARTMENT_MANAGER',
  'QUALITY_PATIENT_EXPERIENCE',
] as const;
export type CanonicalRoleCode = (typeof canonicalRoleCodes)[number];

export const canonicalPermissionCatalog = [
  ['department.read', 'Read department and approved child structure', 'CONFIDENTIAL'],
  ['department.manage', 'Manage departments, units, floors, and locations', 'RESTRICTED_SENSITIVE'],
  ['response.read', 'Read authorized survey responses', 'RESTRICTED_SENSITIVE'],
  [
    'historical_response.read',
    'Read historical responses for removed surveys',
    'RESTRICTED_SENSITIVE',
  ],
  ['response.export', 'Export or print authorized response records', 'RESTRICTED_SENSITIVE'],
  ['doctor_response.read', 'Read authorized doctor-evaluation details', 'RESTRICTED_SENSITIVE'],
  ['case.read', 'Read authorized follow-up cases', 'RESTRICTED_SENSITIVE'],
  ['case.assign', 'Assign or reassign an authorized case', 'RESTRICTED_SENSITIVE'],
  ['case.update_status', 'Execute authorized non-close case transitions', 'RESTRICTED_SENSITIVE'],
  ['case.add_internal_note', 'Add an authorized internal case note', 'RESTRICTED_SENSITIVE'],
  [
    'case.record_contact',
    'Record an authorized contact attempt or outcome',
    'RESTRICTED_SENSITIVE',
  ],
  ['case.close', 'Close an authorized case', 'RESTRICTED_SENSITIVE'],
  ['case.reopen', 'Reopen an authorized case', 'RESTRICTED_SENSITIVE'],
  ['facility_issue.read', 'Read authorized facility issues', 'CONFIDENTIAL'],
  [
    'facility_issue.update_status',
    'Update authorized facility issue status',
    'RESTRICTED_SENSITIVE',
  ],
  ['facility_issue.assign', 'Assign an authorized facility issue', 'RESTRICTED_SENSITIVE'],
  ['facility_issue.close', 'Close an authorized facility issue', 'RESTRICTED_SENSITIVE'],
  ['phone.masked_read', 'Read an authorized masked phone representation', 'RESTRICTED_SENSITIVE'],
  [
    'phone.decrypt',
    'Decrypt an authorized phone number for approved purpose',
    'RESTRICTED_SENSITIVE',
  ],
  ['survey.read', 'Read survey templates, versions, and content', 'CONFIDENTIAL'],
  ['survey.create', 'Create a survey template and initial draft', 'RESTRICTED_SENSITIVE'],
  ['survey.edit_draft', 'Edit draft survey content and rules', 'RESTRICTED_SENSITIVE'],
  ['survey.translation.manage', 'Manage draft survey translations', 'RESTRICTED_SENSITIVE'],
  ['survey.publish', 'Publish or withdraw survey versions', 'RESTRICTED_SENSITIVE'],
  ['qr_source.read', 'Read QR source inventory and assignments', 'CONFIDENTIAL'],
  ['qr_source.manage', 'Manage QR source lifecycle', 'RESTRICTED_SENSITIVE'],
  ['user.read', 'Read staff users and authorization assignments', 'RESTRICTED_SENSITIVE'],
  ['user.manage', 'Provision, disable, or update internal staff users', 'RESTRICTED_SENSITIVE'],
  ['role.manage', 'Manage role definitions where allowed', 'RESTRICTED_SENSITIVE'],
  [
    'permission.assign',
    'Grant or revoke permissions, scopes, or Super Admin',
    'RESTRICTED_SENSITIVE',
  ],
  ['audit.read', 'Read administrative and security audit events', 'RESTRICTED_SENSITIVE'],
  ['report.read', 'Read authorized reports and KPIs', 'CONFIDENTIAL'],
  ['report.export', 'Export authorized report artifacts', 'RESTRICTED_SENSITIVE'],
  ['report.print', 'Render or print authorized reports', 'CONFIDENTIAL'],
  ['notification.read', 'Read authorized in-app notifications', 'CONFIDENTIAL'],
  ['system_settings.manage', 'Manage non-retention system settings', 'RESTRICTED_SENSITIVE'],
  ['retention_settings.manage', 'Manage approved retention settings', 'RESTRICTED_SENSITIVE'],
] as const;
export type CanonicalPermissionCode = (typeof canonicalPermissionCatalog)[number][0];

export const canonicalRolePermissions = {
  SUPER_ADMIN: [
    'department.read',
    'department.manage',
    'response.read',
    'historical_response.read',
    'response.export',
    'doctor_response.read',
    'case.read',
    'facility_issue.read',
    'facility_issue.update_status',
    'facility_issue.assign',
    'facility_issue.close',
    'survey.read',
    'survey.create',
    'survey.edit_draft',
    'survey.translation.manage',
    'survey.publish',
    'qr_source.read',
    'qr_source.manage',
    'user.read',
    'user.manage',
    'role.manage',
    'permission.assign',
    'audit.read',
    'report.read',
    'report.export',
    'report.print',
    'notification.read',
    'system_settings.manage',
    'retention_settings.manage',
  ],
  GENERAL_MANAGER: [
    'department.read',
    'response.read',
    'response.export',
    'doctor_response.read',
    'case.read',
    'facility_issue.read',
    'report.read',
    'report.export',
    'report.print',
    'notification.read',
  ],
  CHIEF_MEDICAL_OFFICER: [
    'department.read',
    'doctor_response.read',
    'case.read',
    'report.read',
    'report.export',
    'report.print',
    'notification.read',
  ],
  DEPARTMENT_MANAGER: [
    'department.read',
    'response.read',
    'response.export',
    'case.read',
    'case.add_internal_note',
    'report.print',
    'notification.read',
  ],
  QUALITY_PATIENT_EXPERIENCE: [
    'historical_response.read',
    'case.read',
    'case.update_status',
    'case.add_internal_note',
    'report.read',
    'notification.read',
  ],
} as const satisfies Readonly<Record<CanonicalRoleCode, readonly CanonicalPermissionCode[]>>;

export const doctorDataEligibleRoleCodes = [
  'SUPER_ADMIN',
  'GENERAL_MANAGER',
  'CHIEF_MEDICAL_OFFICER',
] as const satisfies readonly CanonicalRoleCode[];

export const phoneDecryptEligibleRoleCodes = [
  'SUPER_ADMIN',
  'DEPARTMENT_MANAGER',
  'QUALITY_PATIENT_EXPERIENCE',
] as const satisfies readonly CanonicalRoleCode[];

export const superAdminOnlyPermissionCodes = [
  'department.manage',
  'survey.read',
  'survey.create',
  'survey.edit_draft',
  'survey.translation.manage',
  'survey.publish',
  'qr_source.read',
  'qr_source.manage',
  'user.read',
  'user.manage',
  'role.manage',
  'permission.assign',
  'audit.read',
  'system_settings.manage',
  'retention_settings.manage',
] as const satisfies readonly CanonicalPermissionCode[];

export const isCanonicalPermissionCode = (value: string): value is CanonicalPermissionCode =>
  canonicalPermissionCatalog.some(([code]) => code === value);

const authorizationAuditMetadataKeys = [
  'administrativeReason',
  'affectedQrSourceCount',
  'doctorData',
  'effectiveFrom',
  'expiresAt',
  'permissionCode',
  'newPurpose',
  'oldPurpose',
  'requiredPermission',
  'roleCode',
  'scopeTypes',
  'state',
] as const;

export const assertSafeAuthorizationAuditMetadata = (
  metadata: Readonly<Record<string, unknown>>,
): void => {
  for (const key of Object.keys(metadata)) {
    if (isSensitiveKey(key)) {
      throw new Error('Audit metadata contains a prohibited field.');
    }

    if (!authorizationAuditMetadataKeys.some((allowedKey) => allowedKey === key)) {
      throw new Error('Audit metadata contains a non-allowlisted field.');
    }
  }
};
