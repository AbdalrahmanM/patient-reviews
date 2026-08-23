import { execFileSync } from 'node:child_process';

import { describe, expect, it } from 'vitest';

type DeploymentEnvironment = 'development' | 'production' | 'staging';

const loadContentSecurityPolicy = (
  environment: DeploymentEnvironment,
  apiBaseUrl = 'http://localhost:4000',
): string => {
  const nodeEnvironment = environment === 'development' ? 'development' : 'production';
  const script = `
    const configuration = (await import('./apps/web/next.config.mjs')).default;
    const rules = await configuration.headers();
    const policy = rules[0].headers.find((header) => header.key === 'Content-Security-Policy');
    process.stdout.write(policy.value);
  `;
  return execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: {
      ...process.env,
      NEXT_PUBLIC_API_BASE_URL: apiBaseUrl,
      NEXT_PUBLIC_APP_ENV: environment,
      NODE_ENV: nodeEnvironment,
    },
  });
};

const requiredDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' http://localhost:4000",
  "font-src 'self' data:",
  "form-action 'self' https://login.microsoftonline.com",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob: http://localhost:4000",
  "object-src 'none'",
  "style-src 'self' 'unsafe-inline'",
] as const;

describe('web Content Security Policy', () => {
  it('compiles the Pilot API origin into staging CSP without a localhost fallback', () => {
    const pilotOrigin = 'https://medar-api-pilot.nicecliff-501f7c3c.eastasia.azurecontainerapps.io';
    const policy = loadContentSecurityPolicy('staging', pilotOrigin);
    expect(policy).toContain(`connect-src 'self' ${pilotOrigin}`);
    expect(policy).not.toContain('http://127.0.0.1:3001');
  });
  it('allows React and Next.js eval tooling only in development', () => {
    expect(loadContentSecurityPolicy('development')).toContain(
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    );
  });

  it.each(['staging', 'production'] as const)('excludes unsafe-eval in %s', (environment) => {
    expect(loadContentSecurityPolicy(environment)).not.toContain("'unsafe-eval'");
  });

  it.each(['development', 'staging', 'production'] as const)(
    'preserves all existing restrictive directives in %s',
    (environment) => {
      const policy = loadContentSecurityPolicy(environment);
      requiredDirectives.forEach((directive) => {
        expect(policy).toContain(directive);
      });
    },
  );
});
