import { URL } from 'node:url';

import { z } from 'zod';

const nodeEnvironmentSchema = z.enum(['development', 'test', 'production']);
const publicEnvironmentSchema = z.enum(['development', 'test', 'staging', 'production']);
const uuidSchema = z.uuid();

const numericStringSchema = z
  .string()
  .regex(/^\d+$/, 'must contain digits only')
  .transform((value) => Number(value));

const portSchema = numericStringSchema.pipe(z.number().int().min(1).max(65_535));
const byteLimitSchema = numericStringSchema.pipe(z.number().int().min(1_024).max(1_048_576));

const databaseUrlSchema = z.url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === 'postgresql:' || protocol === 'postgres:';
}, 'must be a PostgreSQL URL');

const httpOriginSchema = z
  .url()
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  }, 'must use http or https')
  .transform((value) => new URL(value).origin);

const publicSurveyBaseUrlSchema = z.url().transform((value, context) => {
  const url = new URL(value);
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== '' ||
    (url.pathname !== '' && url.pathname !== '/')
  ) {
    context.addIssue({ code: 'custom', message: 'must be a safe HTTP(S) origin' });
    return z.NEVER;
  }
  return url.origin;
});

const corsOriginsSchema = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
  )
  .pipe(z.array(httpOriginSchema).min(1))
  .transform((origins) => [...new Set(origins)]);

const booleanStringSchema = z.enum(['true', 'false']).transform((value) => value === 'true');

const positiveSecondsSchema = numericStringSchema.pipe(z.number().int().positive().max(31_536_000));
const publicSubmissionCooldownSchema = numericStringSchema.pipe(
  z.number().int().min(1).max(86_400),
);

const absoluteHttpUrlSchema = z.url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === 'http:' || protocol === 'https:';
}, 'must use http or https');

const localPathSchema = z
  .string()
  .startsWith('/')
  .max(512)
  .refine((value) => !value.startsWith('//') && !value.includes('\\'), 'must be a local path');

const base64KeySchema = z.string().refine((value) => {
  try {
    return Buffer.from(value, 'base64').byteLength === 32;
  } catch (_error: unknown) {
    return false;
  }
}, 'must be a base64-encoded 32-byte key');

const apiEnvironmentSchema = z
  .object({
    API_BODY_LIMIT_BYTES: byteLimitSchema,
    API_CORS_ORIGINS: corsOriginsSchema,
    API_HOST: z.string().trim().min(1).max(255),
    API_PORT: portSchema,
    AUTH_COOKIE_SAME_SITE: z.enum(['lax', 'strict']),
    AUTH_COOKIE_SECURE: booleanStringSchema,
    AUTH_CSRF_COOKIE_NAME: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
    AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS: positiveSecondsSchema,
    AUTH_SESSION_COOKIE_NAME: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
    AUTH_SESSION_IDLE_TIMEOUT_SECONDS: positiveSecondsSchema,
    AUTH_SESSION_ROTATION_SECONDS: positiveSecondsSchema,
    AUTH_STEP_UP_FRESHNESS_SECONDS: positiveSecondsSchema,
    AUTH_STEP_UP_MAX_AGE_SECONDS: positiveSecondsSchema,
    AUTH_STEP_UP_TRANSACTION_TTL_SECONDS: positiveSecondsSchema,
    AUTH_TRANSACTION_ENCRYPTION_KEY: base64KeySchema,
    AUTH_TRANSACTION_TTL_SECONDS: positiveSecondsSchema,
    AUTH_TRUST_PROXY: booleanStringSchema,
    DATABASE_URL: databaseUrlSchema,
    ENTRA_ALLOWED_ISSUER: absoluteHttpUrlSchema,
    ENTRA_AUTHORITY: absoluteHttpUrlSchema,
    ENTRA_CLIENT_ID: uuidSchema,
    ENTRA_CLIENT_SECRET: z.string().min(16).max(2048),
    ENTRA_POST_LOGOUT_REDIRECT_URI: absoluteHttpUrlSchema,
    ENTRA_REDIRECT_URI: absoluteHttpUrlSchema,
    ENTRA_STEP_UP_POLICY_HINT: z.string().regex(/^[A-Za-z0-9._:-]{1,200}$/),
    ENTRA_STEP_UP_REDIRECT_URI: absoluteHttpUrlSchema,
    ENTRA_TENANT_ID: uuidSchema,
    NODE_ENV: nodeEnvironmentSchema,
    PUBLIC_SUBMISSION_COOLDOWN_SECONDS: publicSubmissionCooldownSchema.default(86_400),
    PUBLIC_SURVEY_BASE_URL: publicSurveyBaseUrlSchema,
    STAFF_DEFAULT_RETURN_PATH: localPathSchema,
    STAFF_WEB_ORIGIN: httpOriginSchema,
  })
  .superRefine((value, context) => {
    const tenantAuthority = `https://login.microsoftonline.com/${value.ENTRA_TENANT_ID}`;
    const expectedIssuer = `${tenantAuthority}/v2.0`;
    if (new URL(value.ENTRA_AUTHORITY).href.replace(/\/$/, '') !== tenantAuthority) {
      context.addIssue({
        code: 'custom',
        message: 'ENTRA_AUTHORITY must use the configured tenant',
        path: ['ENTRA_AUTHORITY'],
      });
    }
    if (new URL(value.ENTRA_ALLOWED_ISSUER).href.replace(/\/$/, '') !== expectedIssuer) {
      context.addIssue({
        code: 'custom',
        message: 'ENTRA_ALLOWED_ISSUER must use the configured tenant v2 issuer',
        path: ['ENTRA_ALLOWED_ISSUER'],
      });
    }
    if (value.AUTH_SESSION_IDLE_TIMEOUT_SECONDS > value.AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS) {
      context.addIssue({
        code: 'custom',
        message: 'idle timeout cannot exceed absolute timeout',
        path: ['AUTH_SESSION_IDLE_TIMEOUT_SECONDS'],
      });
    }
    if (value.AUTH_SESSION_ROTATION_SECONDS > value.AUTH_SESSION_IDLE_TIMEOUT_SECONDS) {
      context.addIssue({
        code: 'custom',
        message: 'rotation interval cannot exceed idle timeout',
        path: ['AUTH_SESSION_ROTATION_SECONDS'],
      });
    }
    if (value.AUTH_STEP_UP_FRESHNESS_SECONDS > value.AUTH_SESSION_IDLE_TIMEOUT_SECONDS) {
      context.addIssue({
        code: 'custom',
        message: 'step-up freshness cannot exceed idle timeout',
        path: ['AUTH_STEP_UP_FRESHNESS_SECONDS'],
      });
    }
    if (value.AUTH_STEP_UP_TRANSACTION_TTL_SECONDS > value.AUTH_TRANSACTION_TTL_SECONDS) {
      context.addIssue({
        code: 'custom',
        message: 'step-up transaction TTL cannot exceed login transaction TTL',
        path: ['AUTH_STEP_UP_TRANSACTION_TTL_SECONDS'],
      });
    }
    const urls = [
      value.ENTRA_REDIRECT_URI,
      value.ENTRA_STEP_UP_REDIRECT_URI,
      value.ENTRA_POST_LOGOUT_REDIRECT_URI,
      value.STAFF_WEB_ORIGIN,
    ];
    if (value.NODE_ENV === 'production' && urls.some((url) => new URL(url).protocol !== 'https:')) {
      context.addIssue({
        code: 'custom',
        message: 'production authentication URLs must use HTTPS',
      });
    }
    const publicSurveyUrl = new URL(value.PUBLIC_SURVEY_BASE_URL);
    if (value.NODE_ENV === 'production' && publicSurveyUrl.protocol !== 'https:') {
      context.addIssue({
        code: 'custom',
        message: 'production public survey URL must use HTTPS',
        path: ['PUBLIC_SURVEY_BASE_URL'],
      });
    }
    if (
      value.NODE_ENV !== 'production' &&
      publicSurveyUrl.protocol === 'http:' &&
      publicSurveyUrl.hostname !== 'localhost' &&
      publicSurveyUrl.hostname !== '127.0.0.1' &&
      publicSurveyUrl.hostname !== '::1'
    ) {
      context.addIssue({
        code: 'custom',
        message: 'development HTTP public survey URL must use localhost',
        path: ['PUBLIC_SURVEY_BASE_URL'],
      });
    }
    if (value.NODE_ENV === 'production' && !value.AUTH_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        message: 'production session cookies must be Secure',
        path: ['AUTH_COOKIE_SECURE'],
      });
    }
    if (
      value.NODE_ENV === 'production' &&
      /synthetic|replace|example/i.test(value.ENTRA_CLIENT_SECRET)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'production client secret must not be an example value',
        path: ['ENTRA_CLIENT_SECRET'],
      });
    }
    if (new URL(value.ENTRA_POST_LOGOUT_REDIRECT_URI).origin !== value.STAFF_WEB_ORIGIN) {
      context.addIssue({
        code: 'custom',
        message: 'post-logout redirect must use STAFF_WEB_ORIGIN',
        path: ['ENTRA_POST_LOGOUT_REDIRECT_URI'],
      });
    }
  });

const workerEnvironmentSchema = z.object({
  DATABASE_URL: databaseUrlSchema,
  NODE_ENV: nodeEnvironmentSchema,
});

const databaseEnvironmentSchema = z.object({
  DATABASE_URL: databaseUrlSchema,
});

export type ApiEnvironment = z.output<typeof apiEnvironmentSchema>;
export type WorkerEnvironment = z.output<typeof workerEnvironmentSchema>;
export type DatabaseEnvironment = z.output<typeof databaseEnvironmentSchema>;

export interface WebPublicEnvironment {
  readonly NEXT_PUBLIC_API_BASE_URL: string;
  readonly NEXT_PUBLIC_APP_ENV: z.output<typeof publicEnvironmentSchema>;
  readonly NODE_ENV: z.output<typeof nodeEnvironmentSchema>;
}

export interface WebServerEnvironment {
  readonly STAFF_WEB_ORIGIN: string;
}

type EnvironmentSource = Readonly<Record<string, string | undefined>>;

const pickEnvironment = <const TKeys extends readonly string[]>(
  source: EnvironmentSource,
  keys: TKeys,
): Record<TKeys[number], string | undefined> => {
  const picked = {} as Record<TKeys[number], string | undefined>;

  for (const key of keys as readonly TKeys[number][]) {
    picked[key] = source[key];
  }

  return picked;
};

export const parseApiEnvironment = (source: EnvironmentSource): ApiEnvironment =>
  apiEnvironmentSchema.parse(
    pickEnvironment(source, [
      'API_BODY_LIMIT_BYTES',
      'API_CORS_ORIGINS',
      'API_HOST',
      'API_PORT',
      'AUTH_COOKIE_SAME_SITE',
      'AUTH_COOKIE_SECURE',
      'AUTH_CSRF_COOKIE_NAME',
      'AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS',
      'AUTH_SESSION_COOKIE_NAME',
      'AUTH_SESSION_IDLE_TIMEOUT_SECONDS',
      'AUTH_SESSION_ROTATION_SECONDS',
      'AUTH_STEP_UP_FRESHNESS_SECONDS',
      'AUTH_STEP_UP_MAX_AGE_SECONDS',
      'AUTH_STEP_UP_TRANSACTION_TTL_SECONDS',
      'AUTH_TRANSACTION_ENCRYPTION_KEY',
      'AUTH_TRANSACTION_TTL_SECONDS',
      'AUTH_TRUST_PROXY',
      'DATABASE_URL',
      'ENTRA_ALLOWED_ISSUER',
      'ENTRA_AUTHORITY',
      'ENTRA_CLIENT_ID',
      'ENTRA_CLIENT_SECRET',
      'ENTRA_POST_LOGOUT_REDIRECT_URI',
      'ENTRA_REDIRECT_URI',
      'ENTRA_STEP_UP_POLICY_HINT',
      'ENTRA_STEP_UP_REDIRECT_URI',
      'ENTRA_TENANT_ID',
      'NODE_ENV',
      'PUBLIC_SUBMISSION_COOLDOWN_SECONDS',
      'PUBLIC_SURVEY_BASE_URL',
      'STAFF_DEFAULT_RETURN_PATH',
      'STAFF_WEB_ORIGIN',
    ] as const),
  );

export const parseWorkerEnvironment = (source: EnvironmentSource): WorkerEnvironment =>
  workerEnvironmentSchema.parse(pickEnvironment(source, ['DATABASE_URL', 'NODE_ENV'] as const));

export const parseDatabaseEnvironment = (source: EnvironmentSource): DatabaseEnvironment =>
  databaseEnvironmentSchema.parse(pickEnvironment(source, ['DATABASE_URL'] as const));

export const parseWebPublicEnvironment = (source: EnvironmentSource): WebPublicEnvironment => {
  const nodeEnvironment = nodeEnvironmentSchema.parse(source['NODE_ENV'] ?? 'development');
  const publicEnvironment = publicEnvironmentSchema.parse(
    source['NEXT_PUBLIC_APP_ENV'] ?? nodeEnvironment,
  );
  const apiBaseUrl = source['NEXT_PUBLIC_API_BASE_URL'];
  if (publicEnvironment !== 'development' && (apiBaseUrl === undefined || apiBaseUrl === '')) {
    throw new Error('NEXT_PUBLIC_API_BASE_URL is required outside local development.');
  }

  return {
    NEXT_PUBLIC_API_BASE_URL: absoluteHttpUrlSchema.parse(apiBaseUrl ?? 'http://127.0.0.1:3001'),
    NEXT_PUBLIC_APP_ENV: publicEnvironment,
    NODE_ENV: nodeEnvironment,
  };
};

export const parseWebServerEnvironment = (source: EnvironmentSource): WebServerEnvironment => {
  const nodeEnvironment = nodeEnvironmentSchema.parse(source['NODE_ENV'] ?? 'development');
  const staffWebOrigin = httpOriginSchema.parse(source['STAFF_WEB_ORIGIN']);

  if (nodeEnvironment === 'production' && new URL(staffWebOrigin).protocol !== 'https:') {
    throw new Error('production staff web origin must use HTTPS');
  }

  return { STAFF_WEB_ORIGIN: staffWebOrigin };
};
