import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const dockerignore = readFileSync('.dockerignore', 'utf8');
const dockerfile = readFileSync('packages/database/Dockerfile.provision', 'utf8');

describe('pilot provisioning image', () => {
  it('packages both controlled pilot provisioning commands', () => {
    expect(dockerignore).toContain('!scripts/provision-first-pilot-staff.ts');
    expect(dockerignore).toContain('!scripts/provision-pilot-context.ts');
    expect(dockerfile).toContain(
      'scripts/provision-first-pilot-staff.ts scripts/provision-first-pilot-staff.ts',
    );
    expect(dockerfile).toContain(
      'scripts/provision-pilot-context.ts scripts/provision-pilot-context.ts',
    );
  });
});
