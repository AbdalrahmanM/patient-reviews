import { describe, expect, it } from 'vitest';

import { provisionFirstPilotStaff } from './pilot-staff-provisioning';

describe('first pilot staff provisioning', () => {
  it('fails before database access when immutable Entra identifiers are invalid', async () => {
    await expect(
      provisionFirstPilotStaff({
        databaseUrl: 'postgresql://must-not-be-contacted.invalid/medar',
        entraObjectId: 'not-an-object-id',
        entraTenantId: 'not-a-tenant-id',
      }),
    ).rejects.toThrow('must be UUIDs');
  });
});
