import { URL } from 'node:url';

import { z } from 'zod';

const nodeEnvironmentSchema = z.enum(['development', 'test', 'production']);
const publicEnvironmentSchema = z.enum(['development', 'test', 'staging', 'production']);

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

const apiEnvironmentSchema = z.object({
  API_BODY_LIMIT_BYTES: byteLimitSchema,
  API_CORS_ORIGINS: corsOriginsSchema,
  API_HOST: z.string().trim().min(1).max(255),
  API_PORT: portSchema,
  DATABASE_URL: databaseUrlSchema,
  NODE_ENV: nodeEnvironmentSchema,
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
  readonly NEXT_PUBLIC_APP_ENV: z.output<typeof publicEnvironmentSchema>;
  readonly NODE_ENV: z.output<typeof nodeEnvironmentSchema>;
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
      'DATABASE_URL',
      'NODE_ENV',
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

  return {
    NEXT_PUBLIC_APP_ENV: publicEnvironment,
    NODE_ENV: nodeEnvironment,
  };
};
