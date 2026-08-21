import { randomUUID } from 'node:crypto';

import type { QrSourceMutationResult, SurveyAuditInput } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPrismaClient } from './prisma-client';
import { PrismaQrSourceRepository } from './qr-source.repository';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (integrationDatabaseUrl === undefined || !/phase4|test/i.test(integrationDatabaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated Phase 4 test database.');
}

const client = createPrismaClient(integrationDatabaseUrl);
const repository = new PrismaQrSourceRepository(client);
let actorId: string;

const audit = (action: string, targetId: string, eventId = randomUUID()): SurveyAuditInput => ({
  action,
  actorId,
  actorType: 'STAFF',
  authenticationStrength: 'STEP_UP_VERIFIED',
  correlationId: `correlation-${randomUUID()}`,
  eventId,
  occurredAtUtc: new Date(),
  outcome: 'SUCCESS',
  requestId: `request-${randomUUID()}`,
  safeMetadata: { state: 'APPLIED' },
  sourceChannel: 'API',
  targetId,
  targetType: 'QrSource',
});

const createPublishedVersion = async (): Promise<string> => {
  const surveyReference = randomUUID();
  const versionReference = randomUUID();
  const template = await client.surveyTemplate.create({
    data: {
      administrationReference: surveyReference,
      category: 'NURSING',
      createdById: actorId,
      machineCode: `survey_${randomUUID().replaceAll('-', '')}`,
    },
  });
  const version = await client.surveyVersion.create({
    data: {
      administrationReference: versionReference,
      createdById: actorId,
      surveyTemplateId: template.id,
      versionNumber: 1,
    },
  });
  await client.surveyTranslation.createMany({
    data: (['tr', 'ar', 'en'] as const).map((locale) => ({
      locale,
      lowRatingValidationMessage: `validation ${locale}`,
      surveyVersionId: version.id,
      thankYouMessage: `thanks ${locale}`,
      title: `title ${locale}`,
    })),
  });
  await client.surveyVersion.update({
    data: {
      contentHash: 'a'.repeat(64),
      publishedAt: new Date(),
      publishedById: actorId,
      status: 'PUBLISHED',
      version: 2,
    },
    where: { id: version.id },
  });
  return versionReference;
};

const createGovernedContext = async (type: 'DEPARTMENT' | 'LOCATION'): Promise<string> => {
  const reference = randomUUID();
  await client.governedDistributionContext.create({
    data: {
      administrationReference: reference,
      machineCode: `context_${randomUUID().replaceAll('-', '')}`,
      nameAr: 'سياق اختباري',
      nameEn: 'Test context',
      nameTr: 'Test bağlamı',
      type,
    },
  });
  return reference;
};

describe('PostgreSQL Phase 4B QR distribution persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    actorId = randomUUID();
    await client.internalUser.create({ data: { id: actorId } });
  });

  afterAll(async () => client.$disconnect());

  it('applies the additive Phase 4B migration and its reviewed constraints', async () => {
    const migrations = await client.$queryRaw<readonly { migration_name: string }[]>`
      SELECT migration_name FROM "_prisma_migrations"
      WHERE migration_name = '20260804190000_phase_4b_qr_distribution' AND finished_at IS NOT NULL
    `;
    expect(migrations).toHaveLength(1);
  });

  it('applies the independent placement migration', async () => {
    const migrations = await client.$queryRaw<readonly { migration_name: string }[]>`
      SELECT migration_name FROM "_prisma_migrations"
      WHERE migration_name = '20260821190000_separate_qr_room_placement' AND finished_at IS NOT NULL
    `;
    expect(migrations).toHaveLength(1);
  });

  it('resolves only an active governed Room hierarchy into a privacy-safe landing', async () => {
    const versionReference = await createPublishedVersion();
    const version = await client.surveyVersion.findUniqueOrThrow({
      where: { administrationReference: versionReference },
    });
    const createNode = async (
      type: 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM',
      displayCode: string,
      parent?: { readonly id: string },
    ): Promise<{ readonly id: string; readonly administrationReference: string }> => {
      const node = await client.governedDistributionContext.create({
        data: {
          displayCode,
          machineCode: `private_${type.toLowerCase()}_${randomUUID().replaceAll('-', '')}`,
          nameAr: `${type} ar`,
          nameEn: type === 'HOSPITAL' ? 'Medar Test Hospital' : `${type} en`,
          nameTr: `${type} tr`,
          ...(parent === undefined ? {} : { parentId: parent.id }),
          type,
        },
      });
      await client.governedContextRevision.create({
        data: {
          changeReason: 'CONTEXT_CREATED',
          contextId: node.id,
          displayCode,
          effectiveFrom: new Date(),
          nameAr: `${type} ar`,
          nameEn: type === 'HOSPITAL' ? 'Medar Test Hospital' : `${type} en`,
          nameTr: `${type} tr`,
          ...(parent === undefined ? {} : { physicalParentContextId: parent.id }),
          revision: 1,
        },
      });
      return node;
    };
    const hospital = await createNode('HOSPITAL', 'H');
    const building = await createNode('BUILDING', 'A', hospital);
    const floor = await createNode('FLOOR', '3', building);
    const room = await createNode('ROOM', '303', floor);
    const sourceTimestamp = new Date();
    const source = await client.qrSource.create({
      data: {
        activatedAt: sourceTimestamp,
        createdAt: sourceTimestamp,
        createdById: actorId,
        lastModifiedById: actorId,
        machineCode: `private_source_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'x')}`,
        status: 'ACTIVE',
        updatedAt: sourceTimestamp,
      },
    });
    await client.qrSourceBinding.create({
      data: {
        contextId: room.id,
        createdById: actorId,
        effectiveFrom: new Date(),
        qrSourceId: source.id,
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionId: version.id,
      },
    });
    await client.qrSourcePlacement.create({
      data: {
        contextId: room.id,
        createdById: actorId,
        effectiveFrom: new Date(),
        qrSourceId: source.id,
      },
    });

    const landing = await repository.findPublicRoomLanding(source.publicReference, 'en');
    expect(landing).toEqual({
      capabilities: {
        facilityIssue: { state: 'AVAILABLE' },
        survey: { state: 'AVAILABLE' },
      },
      direction: 'ltr',
      display: { building: 'A', floor: '3', hospital: 'Medar Test Hospital', room: '303' },
      kind: 'ROOM',
      locale: 'en',
      publicSourceReference: source.publicReference,
    });
    expect(JSON.stringify(landing)).not.toMatch(
      /private_|machineCode|administrationReference|owner|contextRevision|database|[0-9a-f]{8}-[0-9a-f-]{27}/iu,
    );
    await client.qrSourceBinding.deleteMany({ where: { qrSourceId: source.id } });
    await expect(
      repository.findPublicManifest(source.publicReference, 'en'),
    ).resolves.toBeUndefined();
    await expect(
      repository.findPublicRoomLanding(source.publicReference, 'en'),
    ).resolves.toMatchObject({
      capabilities: {
        facilityIssue: { state: 'AVAILABLE' },
        survey: { state: 'UNAVAILABLE' },
      },
    });

    await client.qrSource.update({
      data: { status: 'SUSPENDED', suspendedAt: new Date() },
      where: { id: source.id },
    });
    await expect(
      repository.findPublicRoomLanding(source.publicReference, 'en'),
    ).resolves.toBeUndefined();
    await client.qrSource.update({
      data: { status: 'ACTIVE', suspendedAt: null },
      where: { id: source.id },
    });
    await client.governedDistributionContext.update({
      data: { active: false },
      where: { id: room.id },
    });
    await expect(
      repository.findPublicRoomLanding(source.publicReference, 'en'),
    ).resolves.toBeUndefined();
    await client.governedDistributionContext.update({
      data: { active: true },
      where: { id: room.id },
    });
    await client.surveyVersion.update({
      data: { status: 'WITHDRAWN', withdrawnAt: new Date() },
      where: { id: version.id },
    });
    await expect(
      repository.findPublicRoomLanding(source.publicReference, 'ar'),
    ).resolves.toMatchObject({
      capabilities: { survey: { state: 'UNAVAILABLE' } },
      direction: 'rtl',
    });
    await client.qrSource.update({
      data: { retiredAt: new Date(), status: 'RETIRED' },
      where: { id: source.id },
    });
    await expect(
      repository.findPublicRoomLanding(source.publicReference, 'en'),
    ).resolves.toBeUndefined();
    await expect(
      repository.findPublicRoomLanding('qrs_invalid_reference', 'en'),
    ).resolves.toBeUndefined();
  });

  it('creates, binds, activates, resolves, rotates, suspends, reactivates, and retires safely', async () => {
    const sourceReference = randomUUID();
    const oldPublicReference = `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'a')}`;
    const versionReference = await createPublishedVersion();
    const departmentReference = await createGovernedContext('DEPARTMENT');
    const created = await repository.createSource({
      administrationReference: sourceReference,
      audit: audit('QR_SOURCE_CREATED', sourceReference),
      createdAt: new Date(),
      createdById: actorId,
      machineCode: `source_${randomUUID().replaceAll('-', '')}`,
      publicReference: oldPublicReference,
    });
    expect(created).toBe('APPLIED');
    expect((await repository.findSource(sourceReference))?.status).toBe('INACTIVE');

    await expect(
      repository.transitionSource({
        audit: audit('QR_SOURCE_ACTIVATED', sourceReference),
        expectedVersion: 1,
        modifiedAt: new Date(),
        modifiedById: actorId,
        reason: 'ADMINISTRATIVE',
        sourceReference,
        targetStatus: 'ACTIVE',
      }),
    ).resolves.toBe('VERSION_UNAVAILABLE');

    await expect(
      repository.bindSource({
        audit: audit('QR_SOURCE_BOUND', sourceReference),
        context: { departmentReference: randomUUID() },
        createdById: actorId,
        effectiveFrom: new Date(),
        expectedVersion: 1,
        reason: 'INITIAL_ASSIGNMENT',
        sourceReference,
        surveyVersionReference: versionReference,
      }),
    ).resolves.toBe('CONTEXT_UNAVAILABLE');
    expect((await repository.findSource(sourceReference))?.version).toBe(1);

    await expect(
      repository.bindSource({
        audit: audit('QR_SOURCE_BOUND', sourceReference),
        context: { departmentReference },
        createdById: actorId,
        effectiveFrom: new Date(),
        expectedVersion: 1,
        reason: 'INITIAL_ASSIGNMENT',
        sourceReference,
        surveyVersionReference: versionReference,
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.transitionSource({
        audit: audit('QR_SOURCE_ACTIVATED', sourceReference),
        expectedVersion: 2,
        modifiedAt: new Date(),
        modifiedById: actorId,
        reason: 'ADMINISTRATIVE',
        sourceReference,
        targetStatus: 'ACTIVE',
      }),
    ).resolves.toBe('APPLIED');

    const manifest = await repository.findPublicManifest(oldPublicReference, 'ar');
    expect(manifest).toMatchObject({ direction: 'rtl', locale: 'ar' });
    expect(JSON.stringify(manifest)).not.toMatch(/administration|department|createdBy|database/iu);
    await expect(
      repository.findPublicRoomLanding(oldPublicReference, 'ar'),
    ).resolves.toBeUndefined();

    const newPublicReference = `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'b')}`;
    await expect(
      repository.rotatePublicReference({
        audit: audit('QR_SOURCE_PUBLIC_REFERENCE_ROTATED', sourceReference),
        expectedVersion: 3,
        modifiedAt: new Date(),
        modifiedById: actorId,
        newPublicReference,
        sourceReference,
      }),
    ).resolves.toBe('APPLIED');
    await expect(repository.findPublicManifest(oldPublicReference, 'en')).resolves.toBeUndefined();
    await expect(repository.findPublicManifest(newPublicReference, 'en')).resolves.toBeDefined();

    await expect(
      repository.transitionSource({
        audit: audit('QR_SOURCE_SUSPENDED', sourceReference),
        expectedVersion: 4,
        modifiedAt: new Date(),
        modifiedById: actorId,
        reason: 'SUSPICIOUS_MISUSE',
        sourceReference,
        targetStatus: 'SUSPENDED',
      }),
    ).resolves.toBe('APPLIED');
    await expect(repository.findPublicManifest(newPublicReference, 'en')).resolves.toBeUndefined();
    await expect(
      repository.transitionSource({
        audit: audit('QR_SOURCE_REACTIVATED', sourceReference),
        expectedVersion: 5,
        modifiedAt: new Date(),
        modifiedById: actorId,
        reason: 'ADMINISTRATIVE',
        sourceReference,
        targetStatus: 'ACTIVE',
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.transitionSource({
        audit: audit('QR_SOURCE_RETIRED', sourceReference),
        expectedVersion: 6,
        modifiedAt: new Date(),
        modifiedById: actorId,
        reason: 'ADMINISTRATIVE',
        sourceReference,
        targetStatus: 'RETIRED',
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.transitionSource({
        audit: audit('QR_SOURCE_REACTIVATED', sourceReference),
        expectedVersion: 7,
        modifiedAt: new Date(),
        modifiedById: actorId,
        reason: 'ADMINISTRATIVE',
        sourceReference,
        targetStatus: 'ACTIVE',
      }),
    ).resolves.toBe('INVALID_STATE');
  });

  it('loads pre-hierarchy QR bindings through their legacy department reference', async () => {
    const sourceReference = randomUUID();
    const departmentReference = await createGovernedContext('DEPARTMENT');
    const surveyVersionReference = await createPublishedVersion();
    const source = await client.qrSource.create({
      data: {
        administrationReference: sourceReference,
        createdById: actorId,
        lastModifiedById: actorId,
        machineCode: `legacy_source_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'l')}`,
      },
    });
    const surveyVersion = await client.surveyVersion.findUniqueOrThrow({
      where: { administrationReference: surveyVersionReference },
    });
    await client.qrSourceBinding.create({
      data: {
        createdById: actorId,
        departmentReference,
        effectiveFrom: new Date(),
        qrSourceId: source.id,
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionId: surveyVersion.id,
        // Deliberately omit contextId: records created before the hierarchy migration have none.
      },
    });

    const listed = (await repository.listSources({ limit: 100 })).items.find(
      (item) => item.reference === sourceReference,
    );
    expect(JSON.stringify(listed)).toContain(departmentReference);
    const detail = await repository.findSource(sourceReference);
    expect(detail?.reference).toBe(sourceReference);
    expect(JSON.stringify(detail)).toContain(departmentReference);
  });

  it('atomically governs removal while rejecting active sources', async () => {
    const create = async (
      status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'RETIRED',
    ): Promise<string> => {
      const reference = randomUUID();
      await repository.createSource({
        administrationReference: reference,
        audit: audit('QR_SOURCE_CREATED', reference),
        createdAt: new Date(),
        createdById: actorId,
        machineCode: `remove_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'x')}`,
      });
      if (status === 'ACTIVE') {
        const versionReference = await createPublishedVersion();
        const contextReference = await createGovernedContext('LOCATION');
        await expect(
          repository.bindSource({
            audit: audit('QR_SOURCE_BOUND', reference),
            context: { contextReference },
            createdById: actorId,
            effectiveFrom: new Date(),
            expectedVersion: 1,
            reason: 'INITIAL_ASSIGNMENT',
            sourceReference: reference,
            surveyVersionReference: versionReference,
          }),
        ).resolves.toBe('APPLIED');
        await expect(
          repository.transitionSource({
            audit: audit('QR_SOURCE_ACTIVATED', reference),
            expectedVersion: 2,
            modifiedAt: new Date(),
            modifiedById: actorId,
            reason: 'ADMINISTRATIVE',
            sourceReference: reference,
            targetStatus: 'ACTIVE',
          }),
        ).resolves.toBe('APPLIED');
        return reference;
      }
      if (status !== 'INACTIVE')
        await client.qrSource.update({
          data: {
            ...(status === 'SUSPENDED' ? { activatedAt: new Date() } : {}),
            ...(status === 'RETIRED' ? { retiredAt: new Date() } : {}),
            ...(status === 'SUSPENDED' ? { suspendedAt: new Date() } : {}),
            status,
          },
          where: { administrationReference: reference },
        });
      return reference;
    };
    const active = await create('ACTIVE');
    const eligible = await Promise.all([
      create('INACTIVE'),
      create('SUSPENDED'),
      create('RETIRED'),
    ]);
    const versionRows = await client.qrSource.findMany({
      select: { administrationReference: true, version: true },
      where: { administrationReference: { in: [...eligible, active] } },
    });
    const versions = Object.fromEntries(
      versionRows.map((source) => [source.administrationReference, source.version]),
    );
    await expect(
      repository.removeSources({
        audits: [...eligible, active].map((reference) =>
          audit('QR_SOURCE_GOVERNED_REMOVAL_COMPLETED', reference),
        ),
        expectedVersions: versions,
        modifiedById: actorId,
        removedAt: new Date(),
        sourceReferences: [...eligible, active],
      }),
    ).resolves.toBe('CONFLICT');
    expect(
      await client.qrSource.count({
        where: { administrationReference: { in: eligible }, removedAt: { not: null } },
      }),
    ).toBe(0);
    await expect(
      repository.removeSources({
        audits: eligible.map((reference) =>
          audit('QR_SOURCE_GOVERNED_REMOVAL_COMPLETED', reference),
        ),
        expectedVersions: versions,
        modifiedById: actorId,
        removedAt: new Date(),
        sourceReferences: eligible,
      }),
    ).resolves.toBe('APPLIED');
    expect(
      await client.qrSource.count({
        where: {
          administrationReference: { in: eligible },
          removedAt: { not: null },
          status: 'RETIRED',
        },
      }),
    ).toBe(3);
    const listed = await repository.listSources({ limit: 50 });
    expect(listed.items.some((item) => eligible.includes(item.reference))).toBe(false);
    expect(listed.items.some((item) => item.reference === active)).toBe(true);
  });

  it('serializes duplicate operational bindings and allows replacement after retirement', async () => {
    const versionReference = await createPublishedVersion();
    const contextReference = await createGovernedContext('DEPARTMENT');
    const sources = await Promise.all(
      [0, 1].map(async () => {
        const reference = randomUUID();
        await repository.createSource({
          administrationReference: reference,
          audit: audit('QR_SOURCE_CREATED', reference),
          createdAt: new Date(),
          createdById: actorId,
          machineCode: `duplicate_${randomUUID().replaceAll('-', '')}`,
          publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'd')}`,
        });
        return reference;
      }),
    );
    const bind = (reference: string): Promise<QrSourceMutationResult> =>
      repository.bindSource({
        audit: audit('QR_SOURCE_BOUND', reference),
        context: { contextReference },
        createdById: actorId,
        effectiveFrom: new Date(),
        expectedVersion: 1,
        reason: 'INITIAL_ASSIGNMENT',
        sourceReference: reference,
        surveyVersionReference: versionReference,
      });
    const results = await Promise.all(sources.map(bind));
    expect(results).toContain('APPLIED');
    expect(results.some((result) => result === 'DUPLICATE' || result === 'CONFLICT')).toBe(true);
    const winner = sources[results.findIndex((result) => result === 'APPLIED')];
    const replacement = sources[results.findIndex((result) => result !== 'APPLIED')];
    if (winner === undefined || replacement === undefined)
      throw new Error('Duplicate fixture failed.');
    await client.qrSource.update({
      data: { retiredAt: new Date(), status: 'RETIRED' },
      where: { administrationReference: winner },
    });
    await expect(bind(replacement)).resolves.toBe('APPLIED');
  });

  it('preserves binding history, rejects stale concurrent writes, and withdraws atomically', async () => {
    const sourceReference = randomUUID();
    const publicReference = `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'c')}`;
    const firstVersion = await createPublishedVersion();
    const secondVersion = await createPublishedVersion();
    const locationReference = await createGovernedContext('LOCATION');
    await repository.createSource({
      administrationReference: sourceReference,
      audit: audit('QR_SOURCE_CREATED', sourceReference),
      createdAt: new Date(),
      createdById: actorId,
      machineCode: `source_${randomUUID().replaceAll('-', '')}`,
      publicReference,
    });
    await repository.bindSource({
      audit: audit('QR_SOURCE_BOUND', sourceReference),
      context: { locationReference },
      createdById: actorId,
      effectiveFrom: new Date(),
      expectedVersion: 1,
      reason: 'INITIAL_ASSIGNMENT',
      sourceReference,
      surveyVersionReference: firstVersion,
    });
    const concurrent = await Promise.all([
      repository.bindSource({
        audit: audit('QR_SOURCE_REBOUND', sourceReference),
        context: { locationReference },
        createdById: actorId,
        effectiveFrom: new Date(),
        expectedVersion: 2,
        reason: 'SURVEY_VERSION_CHANGE',
        sourceReference,
        surveyVersionReference: secondVersion,
      }),
      repository.bindSource({
        audit: audit('QR_SOURCE_REBOUND', sourceReference),
        context: { locationReference },
        createdById: actorId,
        effectiveFrom: new Date(),
        expectedVersion: 2,
        reason: 'SURVEY_VERSION_CHANGE',
        sourceReference,
        surveyVersionReference: secondVersion,
      }),
    ]);
    expect(concurrent.sort()).toEqual(['APPLIED', 'CONFLICT']);
    const history = await repository.findBindingHistory(sourceReference);
    expect(history).toHaveLength(2);
    expect(history?.filter((binding) => binding.endedAt === undefined)).toHaveLength(1);

    await repository.transitionSource({
      audit: audit('QR_SOURCE_ACTIVATED', sourceReference),
      expectedVersion: 3,
      modifiedAt: new Date(),
      modifiedById: actorId,
      reason: 'ADMINISTRATIVE',
      sourceReference,
      targetStatus: 'ACTIVE',
    });
    const version = await client.surveyVersion.findUniqueOrThrow({
      where: { administrationReference: secondVersion },
    });
    await expect(
      repository.withdrawSurveyVersion({
        audit: audit('SURVEY_VERSION_WITHDRAWN', secondVersion),
        bindingsAudit: audit('QR_BINDINGS_UNAVAILABLE_AFTER_WITHDRAWAL', secondVersion),
        expectedVersion: version.version,
        versionReference: secondVersion,
        withdrawnAt: new Date(),
      }),
    ).resolves.toBe('APPLIED');
    await expect(repository.findPublicManifest(publicReference, 'tr')).resolves.toBeUndefined();
    const evidence = await client.auditEvent.count({
      where: {
        action: { in: ['SURVEY_VERSION_WITHDRAWN', 'QR_BINDINGS_UNAVAILABLE_AFTER_WITHDRAWAL'] },
      },
    });
    expect(evidence).toBeGreaterThanOrEqual(2);
  });

  it('rolls back a source mutation when required audit/outbox persistence fails', async () => {
    const duplicateEventId = randomUUID();
    await repository.appendQrSourceAudit(audit('QR_SOURCE_VIEWED', randomUUID(), duplicateEventId));
    const sourceReference = randomUUID();
    await expect(
      repository.createSource({
        administrationReference: sourceReference,
        audit: audit('QR_SOURCE_CREATED', sourceReference, duplicateEventId),
        createdAt: new Date(),
        createdById: actorId,
        machineCode: `source_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'd')}`,
      }),
    ).rejects.toThrow();
    await expect(repository.findSource(sourceReference)).resolves.toBeUndefined();
  });
});
