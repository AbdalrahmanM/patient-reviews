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

describe('administration browser security boundary', () => {
  it('does not persist tokens, mutation payloads, identity claims, or authorization assertions', () => {
    expect(files).not.toMatch(
      /localStorage|sessionStorage|document\.cookie|x-user-id|x-role|x-authentication-strength/iu,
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
    expect(files).toContain('?stepUp=complete');
    expect(files).not.toMatch(/stepUp.*(?:mutate|patch)|(?:mutate|patch).*stepUp/iu);
  });
});
