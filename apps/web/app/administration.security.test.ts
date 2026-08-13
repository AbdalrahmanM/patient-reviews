import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '[locale]/staff');
const files = [
  'admin/administration-api.ts',
  'admin/admin-ui.tsx',
  'admin/admin-shell.tsx',
  'admin/users/[userReference]/user-detail.tsx',
  'security/sessions/session-manager.tsx',
]
  .map((file) => readFileSync(path.join(root, file), 'utf8'))
  .join('\n');
const qrStepUpFiles = [
  path.join(root, 'qr-sources/qr-list.tsx'),
  path.join(root, 'admin/admin-ui.tsx'),
  path.join(root, 'admin/administration-api.ts'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');
const nextConfiguration = readFileSync(
  path.resolve(import.meta.dirname, '../next.config.mjs'),
  'utf8',
);

describe('administration browser security boundary', () => {
  it('does not persist tokens, mutation payloads, identity claims, or authorization assertions', () => {
    expect(files).not.toMatch(
      /localStorage|document\.cookie|x-user-id|x-role|x-authentication-strength/iu,
    );
    expect(files).not.toMatch(
      /sessionStorage\.(?:setItem|getItem)\([^)]*(?:token|payload|claim|assertion)/iu,
    );
    expect(files).not.toMatch(/tokenHash|securityStamp|authorizationVersion|objectId|tenantId/iu);
  });

  it('does not import persistence or expose mutable canonical catalog controls', () => {
    expect(files).not.toContain('@medar/database');
    expect(files).not.toContain('@prisma/client');
    expect(files).not.toMatch(
      /admin\/authorization\/(?:roles|permissions).*(?:post|patch|delete)/iu,
    );
  });

  it('never automatically replays an unsafe mutation after step-up', () => {
    expect(files).toContain("sessionStorage.setItem(stepUpCompleteStorageKey, 'true')");
    expect(files).not.toMatch(/stepUp.*(?:mutate|patch)|(?:mutate|patch).*stepUp/iu);
  });

  it('routes QR mutations through the approved retry-required step-up purpose', () => {
    expect(qrStepUpFiles).toContain("kind === 'step-up'");
    expect(qrStepUpFiles).toContain('OTHER_APPROVED_SENSITIVE_ACTION');
    expect(qrStepUpFiles).toContain('/api/v1/auth/step-up/browser');
    expect(qrStepUpFiles).toContain('returnPath={`/${locale}/staff/qr-sources`}');
    expect(qrStepUpFiles).not.toMatch(/if\s*\(stepUpComplete\)[^{]*\{[^}]*createQr/su);
  });

  it('keeps the browser Step-up handoff API-owned and credentialed', () => {
    expect(qrStepUpFiles).toContain("credentials: 'include'");
    expect(qrStepUpFiles).toContain("headers.set('x-csrf-token', csrf)");
    expect(nextConfiguration).toContain(`form-action 'self' https://login.microsoftonline.com`);
  });

  it('keeps all browser Step-up return paths path-only', () => {
    expect(files).toContain('returnPath ?? window.location.pathname');
    expect(files).not.toContain('?stepUp=complete');
    expect(qrStepUpFiles).not.toContain('?stepUp=complete');
  });
});
