import { describe, expect, it } from 'vitest';

import {
  parseApiEnvironment,
  parseDatabaseEnvironment,
  parseWebPublicEnvironment,
  parseWorkerEnvironment,
} from './environments';

const validApiEnvironment = {
  API_BODY_LIMIT_BYTES: '102400',
  API_CORS_ORIGINS: 'http://localhost:3000, https://example.test/path',
  API_HOST: '127.0.0.1',
  API_PORT: '3001',
  DATABASE_URL: 'postgresql://synthetic:synthetic@127.0.0.1:5432/synthetic',
  NODE_ENV: 'test',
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
        NODE_ENV: 'production',
      }),
    ).toEqual({ NEXT_PUBLIC_APP_ENV: 'staging', NODE_ENV: 'production' });
  });
});
