import { describe, expect, it } from 'vitest';

import {
  parseApiEnvironment,
  parseDatabaseEnvironment,
  parseWebPublicEnvironment,
  parseWebServerEnvironment,
  parseWorkerEnvironment,
} from './environments';

const validApiEnvironment = {
  API_BODY_LIMIT_BYTES: '102400',
  PUBLIC_SURVEY_BASE_URL: 'http://localhost:3000',
  API_CORS_ORIGINS: 'http://localhost:3000, https://example.test/path',
  API_HOST: '127.0.0.1',
  API_PORT: '3001',
  AUTH_COOKIE_SAME_SITE: 'lax',
  AUTH_COOKIE_SECURE: 'false',
  AUTH_CSRF_COOKIE_NAME: 'm_c',
  AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS: '28800',
  AUTH_SESSION_COOKIE_NAME: 'm_s',
  AUTH_SESSION_IDLE_TIMEOUT_SECONDS: '1800',
  AUTH_SESSION_ROTATION_SECONDS: '900',
  AUTH_STEP_UP_FRESHNESS_SECONDS: '300',
  AUTH_STEP_UP_MAX_AGE_SECONDS: '300',
  AUTH_STEP_UP_TRANSACTION_TTL_SECONDS: '300',
  AUTH_TRANSACTION_ENCRYPTION_KEY: 'c3ludGhldGljLWRldmVsb3BtZW50LWtleS0zMmJ5dGU=',
  AUTH_TRANSACTION_TTL_SECONDS: '600',
  AUTH_TRUST_PROXY: 'false',
  DATABASE_URL: 'postgresql://synthetic:synthetic@127.0.0.1:5432/synthetic',
  ENTRA_ALLOWED_ISSUER:
    'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111/v2.0',
  ENTRA_AUTHORITY: 'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111',
  ENTRA_CLIENT_ID: '22222222-2222-4222-8222-222222222222',
  ENTRA_CLIENT_SECRET: 'synthetic-test-client-secret',
  ENTRA_POST_LOGOUT_REDIRECT_URI: 'http://localhost:3000/tr/staff/signed-out',
  ENTRA_REDIRECT_URI: 'http://127.0.0.1:3001/api/v1/auth/callback',
  ENTRA_STEP_UP_POLICY_HINT: 'synthetic-step-up-context',
  ENTRA_STEP_UP_REDIRECT_URI: 'http://127.0.0.1:3001/api/v1/auth/step-up/callback',
  ENTRA_TENANT_ID: '11111111-1111-4111-8111-111111111111',
  NODE_ENV: 'test',
  PUBLIC_SUBMISSION_COOLDOWN_SECONDS: '86400',
  STAFF_DEFAULT_RETURN_PATH: '/tr/staff',
  STAFF_WEB_ORIGIN: 'http://localhost:3000',
} as const;

describe('environment parsing', () => {
  it('normalizes and deduplicates API origins', () => {
    const parsed = parseApiEnvironment({
      ...validApiEnvironment,
      API_CORS_ORIGINS:
        'http://localhost:3000, https://example.test/path, https://example.test/other',
    });

    expect(parsed.API_CORS_ORIGINS).toEqual(['http://localhost:3000', 'https://example.test']);
  });

  it.each(['0', '65536', 'not-a-port', ''])('rejects malformed API port %s', (port) => {
    expect(() => parseApiEnvironment({ ...validApiEnvironment, API_PORT: port })).toThrow();
  });

  it('rejects non-PostgreSQL database URLs', () => {
    expect(() =>
      parseDatabaseEnvironment({ DATABASE_URL: 'https://database.example.test' }),
    ).toThrow();
  });

  it('fails fast when server-only values are missing', () => {
    expect(() => parseWorkerEnvironment({ NODE_ENV: 'production' })).toThrow();
  });

  it('returns only public web values', () => {
    expect(
      parseWebPublicEnvironment({
        DATABASE_URL: validApiEnvironment.DATABASE_URL,
        NEXT_PUBLIC_APP_ENV: 'staging',
        NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:3001',
        NODE_ENV: 'production',
      }),
    ).toEqual({
      NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:3001',
      NEXT_PUBLIC_APP_ENV: 'staging',
      NODE_ENV: 'production',
    });
  });

  it.each([undefined, ''])(
    'requires an explicit API URL for staging when the value is %s',
    (NEXT_PUBLIC_API_BASE_URL) => {
      expect(() =>
        parseWebPublicEnvironment({
          NEXT_PUBLIC_API_BASE_URL,
          NEXT_PUBLIC_APP_ENV: 'staging',
          NODE_ENV: 'production',
        }),
      ).toThrow('NEXT_PUBLIC_API_BASE_URL is required outside local development.');
    },
  );

  it('rejects a staging API URL without a scheme', () => {
    expect(() =>
      parseWebPublicEnvironment({
        NEXT_PUBLIC_API_BASE_URL: 'medar-api-pilot.example.com',
        NEXT_PUBLIC_APP_ENV: 'staging',
        NODE_ENV: 'production',
      }),
    ).toThrow();
  });

  it('limits the localhost API fallback to local development', () => {
    expect(
      parseWebPublicEnvironment({ NEXT_PUBLIC_APP_ENV: 'development', NODE_ENV: 'development' }),
    ).toMatchObject({ NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:3001' });
  });

  it('normalizes the canonical server-side staff web origin and requires HTTPS in production', () => {
    expect(
      parseWebServerEnvironment({
        NODE_ENV: 'production',
        STAFF_WEB_ORIGIN: 'https://medar.example.test/path',
      }),
    ).toEqual({ STAFF_WEB_ORIGIN: 'https://medar.example.test' });
    expect(() =>
      parseWebServerEnvironment({
        NODE_ENV: 'production',
        STAFF_WEB_ORIGIN: 'http://medar.example.test',
      }),
    ).toThrow('production staff web origin must use HTTPS');
  });

  it('rejects tenant and issuer confusion', () => {
    expect(() =>
      parseApiEnvironment({
        ...validApiEnvironment,
        ENTRA_ALLOWED_ISSUER:
          'https://login.microsoftonline.com/33333333-3333-4333-8333-333333333333/v2.0',
      }),
    ).toThrow();
  });

  it('requires secure HTTPS authentication configuration in production', () => {
    expect(() => parseApiEnvironment({ ...validApiEnvironment, NODE_ENV: 'production' })).toThrow();
  });

  it('accepts localhost HTTP only outside production and rejects unsafe public survey bases', () => {
    expect(parseApiEnvironment(validApiEnvironment).PUBLIC_SURVEY_BASE_URL).toBe(
      'http://localhost:3000',
    );
    for (const PUBLIC_SURVEY_BASE_URL of [
      'http://survey.example.test',
      'https://user:password@survey.example.test',
      'https://survey.example.test/path',
      'https://survey.example.test?redirect=https://evil.example',
    ]) {
      expect(() =>
        parseApiEnvironment({ ...validApiEnvironment, PUBLIC_SURVEY_BASE_URL }),
      ).toThrow();
    }
  });

  it('rejects invalid timeout ordering and encryption keys', () => {
    expect(() =>
      parseApiEnvironment({ ...validApiEnvironment, AUTH_SESSION_IDLE_TIMEOUT_SECONDS: '30000' }),
    ).toThrow();
    expect(() =>
      parseApiEnvironment({ ...validApiEnvironment, AUTH_TRANSACTION_ENCRYPTION_KEY: 'short' }),
    ).toThrow();
    expect(() =>
      parseApiEnvironment({
        ...validApiEnvironment,
        AUTH_STEP_UP_FRESHNESS_SECONDS: '2000',
      }),
    ).toThrow();
  });

  it('validates the public submission cooldown with a 24-hour default', () => {
    expect(
      parseApiEnvironment({
        ...validApiEnvironment,
        PUBLIC_SUBMISSION_COOLDOWN_SECONDS: undefined,
      }).PUBLIC_SUBMISSION_COOLDOWN_SECONDS,
    ).toBe(86_400);
    expect(
      parseApiEnvironment({
        ...validApiEnvironment,
        PUBLIC_SUBMISSION_COOLDOWN_SECONDS: '12',
      }).PUBLIC_SUBMISSION_COOLDOWN_SECONDS,
    ).toBe(12);
    for (const PUBLIC_SUBMISSION_COOLDOWN_SECONDS of ['0', '-1', '900.5', '86401', 'invalid']) {
      expect(() =>
        parseApiEnvironment({
          ...validApiEnvironment,
          PUBLIC_SUBMISSION_COOLDOWN_SECONDS,
        }),
      ).toThrow();
    }
  });
});
