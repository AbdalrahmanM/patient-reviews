'use client';

export type ApiErrorKind =
  | 'authentication'
  | 'denied'
  | 'duplicate'
  | 'invalid'
  | 'last-super-admin'
  | 'network'
  | 'not-found'
  | 'server'
  | 'stale'
  | 'step-up';

export class AdministrationApiError extends Error {
  public constructor(
    public readonly kind: ApiErrorKind,
    public readonly status?: number,
  ) {
    super(kind);
    this.name = 'AdministrationApiError';
  }
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly nextCursor?: string;
}
export interface Scope {
  readonly type: string;
  readonly referenceId?: string;
}
export interface UserSummary {
  readonly createdAt: string;
  readonly reference: string;
  readonly status: 'ACTIVE' | 'DISABLED';
  readonly updatedAt: string;
  readonly version: number;
}
export interface UserDetail extends UserSummary {
  readonly activeIdentityCount: number;
  readonly effectiveRoleCodes: readonly string[];
  readonly hasActiveAssignment: boolean;
}
export interface Identity {
  readonly createdAt: string;
  readonly deactivatedAt?: string | undefined;
  readonly lastObservedAt?: string | undefined;
  readonly provider: 'MICROSOFT_ENTRA';
  readonly reference: string;
  readonly status: 'ACTIVE' | 'INACTIVE';
  readonly tenantClassification: 'CONFIGURED_TENANT';
  readonly version: number;
}
export interface Assignment {
  readonly directPermissionCodes: readonly string[];
  readonly effectiveFrom: string;
  readonly expiresAt?: string | undefined;
  readonly reference: string;
  readonly roleCode: string;
  readonly scopes: readonly Scope[];
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  readonly version: number;
}
export interface Deny {
  readonly effectiveFrom: string;
  readonly expiresAt?: string | undefined;
  readonly permissionCode: string;
  readonly reasonCode: string;
  readonly reference: string;
  readonly revokedAt?: string | undefined;
  readonly scope: Scope;
  readonly version: number;
}
export interface Eligibility {
  readonly effectiveFrom: string;
  readonly expiresAt?: string | undefined;
  readonly reasonCode: string;
  readonly reference: string;
  readonly revokedAt?: string | undefined;
  readonly status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  readonly version: number;
}
export interface Session {
  readonly absoluteExpiresAt: string;
  readonly authenticationStrength: string;
  readonly baselineAuthenticationStrength?: string;
  readonly createdAt: string;
  readonly current?: boolean;
  readonly lastSeenAt: string;
  readonly reference: string;
  readonly revoked: boolean;
  readonly status?: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
}
export interface CatalogRole {
  readonly code: string;
  readonly description: string;
  readonly permissionCodes: readonly string[];
}
export interface CatalogPermission {
  readonly code: string;
  readonly dataClass: string;
  readonly description: string;
}
export interface Catalog {
  readonly administrationReasonCodes: readonly string[];
  readonly permissions: readonly CatalogPermission[];
  readonly rolePermissionMutation: 'READ_ONLY';
  readonly roles: readonly CatalogRole[];
  readonly stepUpRequiredForMutations: true;
  readonly supportedScopeTypes: readonly string[];
}
export interface EffectiveAccess {
  readonly applicableDenies: readonly Deny[];
  readonly doctorDataEligible: boolean;
  readonly effectivePermissionCodes: readonly string[];
  readonly effectiveRoleCodes: readonly string[];
  readonly scopes: readonly Scope[];
}
export interface SessionStatus {
  readonly accessStatus?: 'AUTHORIZED' | 'NO_ASSIGNMENT';
  readonly authenticated: boolean;
  readonly authenticationStrength?: string;
  readonly locale?: string;
}

type JsonRecord = Record<string, unknown>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const record = (value: unknown): JsonRecord => {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new AdministrationApiError('server');
  return value as JsonRecord;
};
const text = (value: unknown): string => {
  if (typeof value !== 'string') throw new AdministrationApiError('server');
  return value;
};
const reference = (value: unknown): string => {
  const parsed = text(value);
  if (!uuid.test(parsed)) throw new AdministrationApiError('server');
  return parsed;
};
const integer = (value: unknown): number => {
  if (!Number.isSafeInteger(value) || (value as number) < 0)
    throw new AdministrationApiError('server');
  return value as number;
};
const boolean = (value: unknown): boolean => {
  if (typeof value !== 'boolean') throw new AdministrationApiError('server');
  return value;
};
const timestamp = (value: unknown): string => {
  const parsed = text(value);
  if (Number.isNaN(Date.parse(parsed))) throw new AdministrationApiError('server');
  return parsed;
};
const optionalTimestamp = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : timestamp(value);
const strings = (value: unknown): readonly string[] => {
  if (!Array.isArray(value)) throw new AdministrationApiError('server');
  return value.map(text);
};
const oneOf = <T extends string>(value: unknown, values: readonly T[]): T => {
  const parsed = text(value);
  const match = values.find((candidate) => candidate === parsed);
  if (match === undefined) throw new AdministrationApiError('server');
  return match;
};
const scope = (value: unknown): Scope => {
  const row = record(value);
  return {
    type: text(row['type']),
    ...(row['referenceId'] === undefined ? {} : { referenceId: reference(row['referenceId']) }),
  };
};
const scopes = (value: unknown): readonly Scope[] => {
  if (!Array.isArray(value)) throw new AdministrationApiError('server');
  return value.map(scope);
};
const page = <T>(value: unknown, parser: (row: unknown) => T): Page<T> => {
  const body = record(value);
  if (!Array.isArray(body['items'])) throw new AdministrationApiError('server');
  return {
    items: body['items'].map(parser),
    ...(body['nextCursor'] === undefined ? {} : { nextCursor: reference(body['nextCursor']) }),
  };
};

export const parseUser = (value: unknown): UserSummary => {
  const row = record(value);
  return {
    createdAt: timestamp(row['createdAt']),
    reference: reference(row['reference']),
    status: oneOf(row['status'], ['ACTIVE', 'DISABLED']),
    updatedAt: timestamp(row['updatedAt']),
    version: integer(row['version']),
  };
};
export const parseUserDetail = (value: unknown): UserDetail => {
  const row = record(value);
  return {
    ...parseUser(row),
    activeIdentityCount: integer(row['activeIdentityCount']),
    effectiveRoleCodes: strings(row['effectiveRoleCodes']),
    hasActiveAssignment: boolean(row['hasActiveAssignment']),
  };
};
const parseIdentity = (value: unknown): Identity => {
  const row = record(value);
  return {
    createdAt: timestamp(row['createdAt']),
    ...(optionalTimestamp(row['deactivatedAt']) === undefined
      ? {}
      : { deactivatedAt: optionalTimestamp(row['deactivatedAt']) }),
    ...(optionalTimestamp(row['lastObservedAt']) === undefined
      ? {}
      : { lastObservedAt: optionalTimestamp(row['lastObservedAt']) }),
    provider: oneOf(row['provider'], ['MICROSOFT_ENTRA']),
    reference: reference(row['reference']),
    status: oneOf(row['status'], ['ACTIVE', 'INACTIVE']),
    tenantClassification: oneOf(row['tenantClassification'], ['CONFIGURED_TENANT']),
    version: integer(row['version']),
  };
};
const parseAssignment = (value: unknown): Assignment => {
  const row = record(value);
  return {
    directPermissionCodes: strings(row['directPermissionCodes']),
    effectiveFrom: timestamp(row['effectiveFrom']),
    ...(optionalTimestamp(row['expiresAt']) === undefined
      ? {}
      : { expiresAt: optionalTimestamp(row['expiresAt']) }),
    reference: reference(row['reference']),
    roleCode: text(row['roleCode']),
    scopes: scopes(row['scopes']),
    status: oneOf(row['status'], ['ACTIVE', 'EXPIRED', 'REVOKED']),
    version: integer(row['version']),
  };
};
const parseDeny = (value: unknown): Deny => {
  const row = record(value);
  return {
    effectiveFrom: timestamp(row['effectiveFrom']),
    ...(optionalTimestamp(row['expiresAt']) === undefined
      ? {}
      : { expiresAt: optionalTimestamp(row['expiresAt']) }),
    permissionCode: text(row['permissionCode']),
    reasonCode: text(row['reasonCode']),
    reference: reference(row['reference']),
    ...(optionalTimestamp(row['revokedAt']) === undefined
      ? {}
      : { revokedAt: optionalTimestamp(row['revokedAt']) }),
    scope: scope(row['scope']),
    version: integer(row['version']),
  };
};
const parseEligibility = (value: unknown): Eligibility => {
  const row = record(value);
  return {
    effectiveFrom: timestamp(row['effectiveFrom']),
    ...(optionalTimestamp(row['expiresAt']) === undefined
      ? {}
      : { expiresAt: optionalTimestamp(row['expiresAt']) }),
    reasonCode: text(row['reasonCode']),
    reference: reference(row['reference']),
    ...(optionalTimestamp(row['revokedAt']) === undefined
      ? {}
      : { revokedAt: optionalTimestamp(row['revokedAt']) }),
    status: oneOf(row['status'], ['ACTIVE', 'EXPIRED', 'REVOKED']),
    version: integer(row['version']),
  };
};
const parseSession = (value: unknown): Session => {
  const row = record(value);
  return {
    absoluteExpiresAt: timestamp(row['absoluteExpiresAt']),
    authenticationStrength: text(row['authenticationStrength']),
    ...(row['baselineAuthenticationStrength'] === undefined
      ? {}
      : { baselineAuthenticationStrength: text(row['baselineAuthenticationStrength']) }),
    createdAt: timestamp(row['createdAt']),
    ...(row['current'] === undefined ? {} : { current: boolean(row['current']) }),
    lastSeenAt: timestamp(row['lastSeenAt']),
    reference: reference(row['reference']),
    revoked: boolean(row['revoked']),
    ...(row['status'] === undefined
      ? {}
      : { status: oneOf(row['status'], ['ACTIVE', 'EXPIRED', 'REVOKED']) }),
  };
};
const parseCatalog = (value: unknown): Catalog => {
  const body = record(value);
  if (!Array.isArray(body['roles']) || !Array.isArray(body['permissions']))
    throw new AdministrationApiError('server');
  return {
    administrationReasonCodes: strings(body['administrationReasonCodes']),
    permissions: body['permissions'].map((value) => {
      const row = record(value);
      return {
        code: text(row['code']),
        dataClass: text(row['dataClass']),
        description: text(row['description']),
      };
    }),
    rolePermissionMutation: oneOf(body['rolePermissionMutation'], ['READ_ONLY']),
    roles: body['roles'].map((value) => {
      const row = record(value);
      return {
        code: text(row['code']),
        description: text(row['description']),
        permissionCodes: strings(row['permissionCodes']),
      };
    }),
    stepUpRequiredForMutations:
      body['stepUpRequiredForMutations'] === true
        ? true
        : (() => {
            throw new AdministrationApiError('server');
          })(),
    supportedScopeTypes: strings(body['supportedScopeTypes']),
  };
};
const parseEffectiveAccess = (value: unknown): EffectiveAccess => {
  const body = record(value);
  if (!Array.isArray(body['applicableDenies'])) throw new AdministrationApiError('server');
  return {
    applicableDenies: body['applicableDenies'].map(parseDeny),
    doctorDataEligible: boolean(body['doctorDataEligible']),
    effectivePermissionCodes: strings(body['effectivePermissionCodes']),
    effectiveRoleCodes: strings(body['effectiveRoleCodes']),
    scopes: scopes(body['scopes']),
  };
};
const parseSessionStatus = (value: unknown): SessionStatus => {
  const body = record(value);
  const authenticated = boolean(body['authenticated']);
  return {
    authenticated,
    ...(body['accessStatus'] === undefined
      ? {}
      : { accessStatus: oneOf(body['accessStatus'], ['AUTHORIZED', 'NO_ASSIGNMENT']) }),
    ...(body['authenticationStrength'] === undefined
      ? {}
      : { authenticationStrength: text(body['authenticationStrength']) }),
    ...(body['locale'] === undefined ? {} : { locale: text(body['locale']) }),
  };
};

const authorizationUrl = (value: unknown): string => {
  const parsed = new URL(text(record(value)['authorizationUrl']));
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
    throw new AdministrationApiError('server');
  return parsed.toString();
};

const errorKind = (status: number, code: string | undefined): ApiErrorKind => {
  if (status === 401) return 'authentication';
  if (code === 'STEP_UP_AUTHENTICATION_REQUIRED') return 'step-up';
  if (code === 'ADMINISTRATION_LAST_SUPER_ADMIN') return 'last-super-admin';
  if (code === 'ADMINISTRATION_DUPLICATE') return 'duplicate';
  if (code === 'ADMINISTRATION_STALE_WRITE' || status === 409) return 'stale';
  if (status === 403) return 'denied';
  if (status === 404) return 'not-found';
  if (status === 400) return 'invalid';
  return 'server';
};

export class AdministrationApi {
  public constructor(private readonly baseUrl: string) {}

  private async request<T>(
    path: string,
    parser: (value: unknown) => T,
    init?: RequestInit,
  ): Promise<T> {
    const unsafe = init?.method !== undefined && init.method !== 'GET' && init.method !== 'HEAD';
    try {
      const headers = new Headers(init?.headers);
      if (unsafe) {
        const csrf = await this.request('/api/v1/auth/csrf', (value) =>
          text(record(value)['csrfToken']),
        );
        headers.set('content-type', 'application/json');
        headers.set('x-csrf-token', csrf);
      }
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        cache: 'no-store',
        credentials: 'include',
        headers,
      });
      const payload: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        const envelope = payload === undefined ? undefined : record(payload);
        const error = envelope === undefined ? undefined : record(envelope['error']);
        throw new AdministrationApiError(
          errorKind(response.status, error === undefined ? undefined : text(error['code'])),
          response.status,
        );
      }
      return parser(record(payload)['data']);
    } catch (error: unknown) {
      if (error instanceof AdministrationApiError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new AdministrationApiError('network');
    }
  }

  public session(signal?: AbortSignal): Promise<SessionStatus> {
    return this.request(
      '/api/v1/auth/session',
      parseSessionStatus,
      signal === undefined ? undefined : { signal },
    );
  }
  public users(query = '', signal?: AbortSignal): Promise<Page<UserSummary>> {
    return this.request(
      `/api/v1/admin/users${query}`,
      (value) => page(value, parseUser),
      signal === undefined ? undefined : { signal },
    );
  }
  public user(userReference: string, signal?: AbortSignal): Promise<UserDetail> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}`,
      parseUserDetail,
      signal === undefined ? undefined : { signal },
    );
  }
  public identities(userReference: string): Promise<Page<Identity>> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}/identities`,
      (value) => page(value, parseIdentity),
    );
  }
  public assignments(userReference: string): Promise<Page<Assignment>> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}/assignments`,
      (value) => page(value, parseAssignment),
    );
  }
  public denies(userReference: string): Promise<Page<Deny>> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}/denies`,
      (value) => page(value, parseDeny),
    );
  }
  public eligibility(userReference: string): Promise<Page<Eligibility>> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}/doctor-data-eligibility`,
      (value) => page(value, parseEligibility),
    );
  }
  public sessions(userReference: string): Promise<Page<Session>> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}/sessions`,
      (value) => page(value, parseSession),
    );
  }
  public ownSessions(): Promise<readonly Session[]> {
    return this.request('/api/v1/auth/sessions', (value) => {
      if (!Array.isArray(value)) throw new AdministrationApiError('server');
      return value.map(parseSession);
    });
  }
  public catalog(signal?: AbortSignal): Promise<Catalog> {
    return this.request(
      '/api/v1/admin/authorization/catalog',
      parseCatalog,
      signal === undefined ? undefined : { signal },
    );
  }
  public effectiveAccess(userReference: string): Promise<EffectiveAccess> {
    return this.request(
      `/api/v1/admin/users/${encodeURIComponent(reference(userReference))}/effective-access`,
      parseEffectiveAccess,
    );
  }
  public mutate(path: string, body: Readonly<Record<string, unknown>>): Promise<unknown> {
    return this.request(path, (value) => value, { body: JSON.stringify(body), method: 'POST' });
  }
  public patch(path: string, body: Readonly<Record<string, unknown>>): Promise<unknown> {
    return this.request(path, (value) => value, { body: JSON.stringify(body), method: 'PATCH' });
  }
  public csrf(): Promise<string> {
    return this.request('/api/v1/auth/csrf', (value) => text(record(value)['csrfToken']));
  }
  public startStepUp(purpose: string, returnPath: string): Promise<string> {
    return this.request('/api/v1/auth/step-up/browser', authorizationUrl, {
      body: JSON.stringify({ purpose, returnPath }),
      method: 'POST',
    });
  }
}

export const shortReference = (value: string): string => `${value.slice(0, 8)}…`;
