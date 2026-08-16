import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { provisionPilotContext } from './pilot-context-provisioning';
import { provisionFirstPilotStaff } from './pilot-staff-provisioning';
import { createPrismaClient } from './prisma-client';
import { PrismaQrSourceRepository } from './qr-source.repository';

const databaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (databaseUrl === undefined || !/test/iu.test(databaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated test database.');
}
const client = createPrismaClient(databaseUrl);

describe('pilot operational provisioning', () => {
  beforeAll(async () => client.$connect());
  afterAll(async () => client.$disconnect());

  it('provisions the first immutable Entra identity exactly once with audit/outbox evidence', async () => {
    await client.assignmentScope.deleteMany();
    await client.assignmentPermission.deleteMany();
    await client.userAssignment.deleteMany();
    const tenantId = randomUUID();
    const objectId = randomUUID();
    const user = await client.internalUser.create({ data: {} });
    await client.externalIdentity.create({
      data: {
        externalSubjectId: objectId,
        internalUserId: user.id,
        provider: 'MICROSOFT_ENTRA',
        tenantId,
      },
    });
    await expect(
      provisionFirstPilotStaff({ databaseUrl, entraObjectId: objectId, entraTenantId: tenantId }),
    ).resolves.toBe('PROVISIONED');
    await expect(
      provisionFirstPilotStaff({ databaseUrl, entraObjectId: objectId, entraTenantId: tenantId }),
    ).resolves.toBe('ALREADY_PROVISIONED');
    const assignment = await client.userAssignment.findFirstOrThrow({
      include: { role: true, scopes: true },
      where: { internalUserId: user.id },
    });
    expect(assignment.role.code).toBe('SUPER_ADMIN');
    expect(assignment.scopes).toMatchObject([{ scopeReferenceId: null, scopeType: 'GLOBAL' }]);
    const audit = await client.auditEvent.findFirstOrThrow({
      include: { outbox: true },
      where: { action: 'AUTH_FIRST_PILOT_STAFF_PROVISIONED', targetId: user.id },
    });
    expect(audit.outbox).not.toBeNull();
  });

  it('persists localized contexts idempotently and projects only the requested label', async () => {
    const machineCode = `cardiology_${randomUUID().slice(0, 8)}`;
    const first = await provisionPilotContext({
      databaseUrl,
      machineCode,
      nameAr: 'أمراض القلب',
      nameEn: 'Cardiology',
      nameTr: 'Kardiyoloji',
      type: 'DEPARTMENT',
    });
    expect(first.created).toBe(true);
    await expect(
      provisionPilotContext({
        databaseUrl,
        machineCode,
        nameAr: 'أمراض القلب',
        nameEn: 'Cardiology',
        nameTr: 'Kardiyoloji',
        type: 'DEPARTMENT',
      }),
    ).resolves.toEqual({ created: false, reference: first.reference });
    const repository = new PrismaQrSourceRepository(client);
    expect(await repository.listGovernedContexts('ar')).toContainEqual(
      expect.objectContaining({
        active: true,
        code: machineCode,
        label: 'أمراض القلب',
        path: 'أمراض القلب',
        reference: first.reference,
        type: 'DEPARTMENT',
        version: 1,
      }),
    );
  });
});
