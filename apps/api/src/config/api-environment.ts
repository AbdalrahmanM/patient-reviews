import type { ApiEnvironment } from '@medar/config';
import { type ConfigService } from '@nestjs/config';

export const readApiEnvironment = (
  config: ConfigService<ApiEnvironment, true>,
): ApiEnvironment => ({
  API_BODY_LIMIT_BYTES: config.getOrThrow('API_BODY_LIMIT_BYTES', { infer: true }),
  API_CORS_ORIGINS: config.getOrThrow('API_CORS_ORIGINS', { infer: true }),
  API_HOST: config.getOrThrow('API_HOST', { infer: true }),
  API_PORT: config.getOrThrow('API_PORT', { infer: true }),
  AUTH_COOKIE_SAME_SITE: config.getOrThrow('AUTH_COOKIE_SAME_SITE', { infer: true }),
  AUTH_COOKIE_SECURE: config.getOrThrow('AUTH_COOKIE_SECURE', { infer: true }),
  AUTH_CSRF_COOKIE_NAME: config.getOrThrow('AUTH_CSRF_COOKIE_NAME', { infer: true }),
  AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS: config.getOrThrow(
    'AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS',
    { infer: true },
  ),
  AUTH_SESSION_COOKIE_NAME: config.getOrThrow('AUTH_SESSION_COOKIE_NAME', { infer: true }),
  AUTH_SESSION_IDLE_TIMEOUT_SECONDS: config.getOrThrow('AUTH_SESSION_IDLE_TIMEOUT_SECONDS', {
    infer: true,
  }),
  AUTH_SESSION_ROTATION_SECONDS: config.getOrThrow('AUTH_SESSION_ROTATION_SECONDS', {
    infer: true,
  }),
  AUTH_STEP_UP_FRESHNESS_SECONDS: config.getOrThrow('AUTH_STEP_UP_FRESHNESS_SECONDS', {
    infer: true,
  }),
  AUTH_STEP_UP_MAX_AGE_SECONDS: config.getOrThrow('AUTH_STEP_UP_MAX_AGE_SECONDS', {
    infer: true,
  }),
  AUTH_STEP_UP_TRANSACTION_TTL_SECONDS: config.getOrThrow('AUTH_STEP_UP_TRANSACTION_TTL_SECONDS', {
    infer: true,
  }),
  AUTH_TRANSACTION_ENCRYPTION_KEY: config.getOrThrow('AUTH_TRANSACTION_ENCRYPTION_KEY', {
    infer: true,
  }),
  AUTH_TRANSACTION_TTL_SECONDS: config.getOrThrow('AUTH_TRANSACTION_TTL_SECONDS', { infer: true }),
  AUTH_TRUST_PROXY: config.getOrThrow('AUTH_TRUST_PROXY', { infer: true }),
  DATABASE_URL: config.getOrThrow('DATABASE_URL', { infer: true }),
  ENTRA_ALLOWED_ISSUER: config.getOrThrow('ENTRA_ALLOWED_ISSUER', { infer: true }),
  ENTRA_AUTHORITY: config.getOrThrow('ENTRA_AUTHORITY', { infer: true }),
  ENTRA_CLIENT_ID: config.getOrThrow('ENTRA_CLIENT_ID', { infer: true }),
  ENTRA_CLIENT_SECRET: config.getOrThrow('ENTRA_CLIENT_SECRET', { infer: true }),
  ENTRA_POST_LOGOUT_REDIRECT_URI: config.getOrThrow('ENTRA_POST_LOGOUT_REDIRECT_URI', {
    infer: true,
  }),
  ENTRA_REDIRECT_URI: config.getOrThrow('ENTRA_REDIRECT_URI', { infer: true }),
  ENTRA_STEP_UP_POLICY_HINT: config.getOrThrow('ENTRA_STEP_UP_POLICY_HINT', { infer: true }),
  ENTRA_STEP_UP_REDIRECT_URI: config.getOrThrow('ENTRA_STEP_UP_REDIRECT_URI', { infer: true }),
  ENTRA_TENANT_ID: config.getOrThrow('ENTRA_TENANT_ID', { infer: true }),
  NODE_ENV: config.getOrThrow('NODE_ENV', { infer: true }),
  PUBLIC_SUBMISSION_COOLDOWN_SECONDS: config.getOrThrow('PUBLIC_SUBMISSION_COOLDOWN_SECONDS', {
    infer: true,
  }),
  PUBLIC_SURVEY_BASE_URL: config.getOrThrow('PUBLIC_SURVEY_BASE_URL', { infer: true }),
  STAFF_DEFAULT_RETURN_PATH: config.getOrThrow('STAFF_DEFAULT_RETURN_PATH', { infer: true }),
  STAFF_WEB_ORIGIN: config.getOrThrow('STAFF_WEB_ORIGIN', { infer: true }),
});
