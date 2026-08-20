import { randomUUID } from 'node:crypto';

import type {
  GovernedContextType,
  ManageDistributionContextPersistenceInput,
  MutateRoomOwnershipPersistenceInput,
  SurveyAuditInput,
} from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPrismaClient } from './prisma-client';
import { PrismaQrSourceRepository } from './qr-source.repository';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (integrationDatabaseUrl === undefined || !/phase4|test/i.test(integrationDatabaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated test database.');
}

const client = createPrismaClient(integrationDatabaseUrl);
const repository = new PrismaQrSourceRepository(client);
let actorId: string;

const audit = (targetId: string): SurveyAuditInput => ({
  action: 'ORGANIZATION_CONTEXT_TEST_MUTATION',
  actorId,
  actorType: 'STAFF',
  authenticationStrength: 'STEP_UP_VERIFIED',
  correlationId: `correlation-${randomUUID()}`,
  eventId: randomUUID(),
  occurredAtUtc: new Date(),
  outcome: 'SUCCESS',
  requestId: `request-${randomUUID()}`,
  safeMetadata: { state: 'APPLIED' },
  sourceChannel: 'API',
  targetId,
  targetType: 'GovernedDistributionContext',
});

const input = (
  reference: string,
  type: GovernedContextType,
  code: string,
  parentReference?: string,
): ManageDistributionContextPersistenceInput => ({
  active: true,
  actorId,
  audit: audit(reference),
  code,
  nameAr: `${code} ar`,
  nameEn: `${code} en`,
  nameTr: `${code} tr`,
  ...(parentReference === undefined ? {} : { parentReference }),
  reference,
  type,
});

const create = async (type: GovernedContextType, parentReference?: string): Promise<string> => {
  const reference = randomUUID();
  const code = `ctx_${randomUUID().replaceAll('-', '')}`;
  await expect(
    repository.createGovernedContext(input(reference, type, code, parentReference)),
  ).resolves.toBe('APPLIED');
  return reference;
};

const createActiveQrBinding = async (contextReference: string): Promise<void> => {
  const template = await client.surveyTemplate.create({
    data: {
      category: 'NURSING',
      createdById: actorId,
      machineCode: `survey_${randomUUID().replaceAll('-', '')}`,
    },
  });
  const version = await client.surveyVersion.create({
    data: {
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
  const activatedAt = new Date();
  const source = await client.qrSource.create({
    data: {
      activatedAt,
      createdAt: activatedAt,
      createdById: actorId,
      lastModifiedById: actorId,
      machineCode: `source_${randomUUID().replaceAll('-', '')}`,
      publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'q')}`,
      status: 'ACTIVE',
      updatedAt: activatedAt,
    },
  });
  const context = await client.governedDistributionContext.findUniqueOrThrow({
    where: { administrationReference: contextReference },
  });
  await client.qrSourceBinding.create({
    data: {
      contextId: context.id,
      createdById: actorId,
      effectiveFrom: activatedAt,
      qrSourceId: source.id,
      reason: 'INITIAL_ASSIGNMENT',
      surveyVersionId: version.id,
    },
  });
};

const currentInput = async (
  reference: string,
  overrides: Partial<ManageDistributionContextPersistenceInput> = {},
): Promise<ManageDistributionContextPersistenceInput> => {
  const row = await client.governedDistributionContext.findUniqueOrThrow({
    include: { parent: true },
    where: { administrationReference: reference },
  });
  return {
    active: row.active,
    actorId,
    audit: audit(reference),
    code: row.machineCode,
    ...(row.displayCode === null ? {} : { displayCode: row.displayCode }),
    expectedVersion: row.version,
    nameAr: row.nameAr,
    nameEn: row.nameEn,
    nameTr: row.nameTr,
    ...(row.parent === null ? {} : { parentReference: row.parent.administrationReference }),
    reference,
    type: row.type,
    ...overrides,
  };
};

const ownershipInput = async (
  roomReference: string,
  ownerReference: string | undefined,
  changedAt: Date,
): Promise<MutateRoomOwnershipPersistenceInput> => {
  const room = await client.governedDistributionContext.findUniqueOrThrow({
    where: { administrationReference: roomReference },
  });
  return {
    actorId,
    audit: audit(roomReference),
    changedAt,
    expectedContextVersion: room.version,
    ...(ownerReference === undefined ? {} : { ownerReference }),
    reason: 'R1A2_TEST',
    roomReference,
  };
};

describe('R1A governed physical context and Room ownership persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    actorId = randomUUID();
    await client.internalUser.create({ data: { id: actorId } });
  });

  afterAll(async () => client.$disconnect());

  it('creates the complete Hospital, Building, Floor, Room and Service Point chain', async () => {
    const hospital = await create('HOSPITAL');
    const building = await create('BUILDING', hospital);
    const floor = await create('FLOOR', building);
    const room = await create('ROOM', floor);
    const servicePoint = await create('SERVICE_POINT', room);
    const listed = await repository.listAllGovernedContexts('en');
    const listedBuilding = listed.find((item) => item.reference === building);
    expect(listedBuilding).toMatchObject({
      parentReference: hospital,
      type: 'BUILDING',
    });
    expect(listedBuilding?.label).toContain('en');
    expect(listed.find((item) => item.reference === servicePoint)?.path).toContain('/');
  });

  it('assigns allowed owners, preserves replacement/end history, and protects Room deactivation', async () => {
    const hospital = await create('HOSPITAL');
    const building = await create('BUILDING', hospital);
    const floor = await create('FLOOR', building);
    const room = await create('ROOM', floor);
    const department = await create('DEPARTMENT');
    const clinic = await create('CLINIC');
    const assignedAt = new Date(Date.now() - 10_000);
    await expect(
      repository.assignRoomOwner(await ownershipInput(room, department, assignedAt)),
    ).resolves.toBe('APPLIED');
    await expect(repository.findCurrentRoomOwner(room, 'en')).resolves.toMatchObject({
      owner: { reference: department, type: 'DEPARTMENT' },
    });
    await expect(
      repository.updateGovernedContext(await currentInput(room, { active: false })),
    ).resolves.toBe('ROOM_HAS_ACTIVE_OWNERSHIP');
    const replacedAt = new Date(assignedAt.getTime() + 1000);
    await expect(
      repository.assignRoomOwner(await ownershipInput(room, clinic, replacedAt)),
    ).resolves.toBe('APPLIED');
    const history = await client.contextOwnershipAssignment.findMany({
      orderBy: { effectiveFrom: 'asc' },
      where: { roomContext: { administrationReference: room } },
    });
    expect(history).toHaveLength(2);
    expect(history[0]?.effectiveTo).toEqual(replacedAt);
    await expect(
      repository.assignRoomOwner({
        ...(await ownershipInput(room, floor, new Date(replacedAt.getTime() + 1000))),
        expectedContextVersion: (
          await client.governedDistributionContext.findUniqueOrThrow({
            where: { administrationReference: room },
          })
        ).version,
      }),
    ).resolves.toBe('INVALID_ROOM_OWNER_TYPE');
    const unit = await create('UNIT');
    const unitAt = new Date(replacedAt.getTime() + 2000);
    await expect(
      repository.assignRoomOwner(await ownershipInput(room, unit, unitAt)),
    ).resolves.toBe('APPLIED');
    await expect(repository.findCurrentRoomOwner(room, 'en')).resolves.toMatchObject({
      owner: { reference: unit, type: 'UNIT' },
    });
    const endedAt = new Date(unitAt.getTime() + 1000);
    await expect(
      repository.endRoomOwner(await ownershipInput(room, undefined, endedAt)),
    ).resolves.toBe('APPLIED');
    await expect(repository.findCurrentRoomOwner(room, 'en')).resolves.toBeUndefined();
    expect(
      await client.contextOwnershipAssignment.count({
        where: { roomContext: { administrationReference: room } },
      }),
    ).toBe(3);
  });

  it('rejects inactive owners, non-Room subjects, stale versions, and overlapping periods', async () => {
    const hospital = await create('HOSPITAL');
    const building = await create('BUILDING', hospital);
    const floor = await create('FLOOR', building);
    const room = await create('ROOM', floor);
    const owner = await create('UNIT');
    await expect(
      repository.updateGovernedContext(await currentInput(owner, { active: false })),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.assignRoomOwner(await ownershipInput(room, owner, new Date())),
    ).resolves.toBe('ROOM_OWNER_INACTIVE');
    const department = await create('DEPARTMENT');
    await expect(
      repository.assignRoomOwner(await ownershipInput(floor, department, new Date())),
    ).resolves.toBe('OWNERSHIP_SUBJECT_NOT_ROOM');
    const stale = await ownershipInput(room, department, new Date(Date.now() + 5000));
    await expect(
      repository.assignRoomOwner({ ...stale, expectedContextVersion: 999 }),
    ).resolves.toBe('STALE_CONTEXT_VERSION');
  });

  it.each([
    ['HOSPITAL', 'ROOM'],
    ['HOSPITAL', 'FLOOR'],
    ['DEPARTMENT', 'ROOM'],
  ] as const)('rejects invalid %s parent for %s', async (parentType, childType) => {
    const parent = await create(parentType);
    const reference = randomUUID();
    await expect(
      repository.createGovernedContext(
        input(reference, childType, `ctx_${randomUUID().replaceAll('-', '')}`, parent),
      ),
    ).resolves.toBe('INVALID_CONTEXT_PARENT_TYPE');
  });

  it('rejects direct and multi-level cycles before accepting a grandfathered reparent', async () => {
    const [a, b, c] = await Promise.all([
      create('DEPARTMENT'),
      create('DEPARTMENT'),
      create('DEPARTMENT'),
    ]);
    const rows = await client.governedDistributionContext.findMany({
      where: { administrationReference: { in: [a, b, c] } },
    });
    const byReference = new Map(rows.map((row) => [row.administrationReference, row]));
    const bRow = byReference.get(b);
    const cRow = byReference.get(c);
    if (bRow === undefined || cRow === undefined)
      throw new Error('Legacy cycle fixture is missing.');
    await client.governedDistributionContext.update({
      data: { parentId: bRow.id },
      where: { administrationReference: a },
    });
    await client.governedDistributionContext.update({
      data: { parentId: cRow.id },
      where: { administrationReference: b },
    });
    await expect(
      repository.updateGovernedContext(await currentInput(c, { parentReference: a })),
    ).resolves.toBe('CONTEXT_HIERARCHY_CYCLE');
    await expect(
      repository.updateGovernedContext(await currentInput(a, { parentReference: a })),
    ).resolves.toBe('CONTEXT_HIERARCHY_CYCLE');
  });

  it('preserves one current revision while retaining rename and reparent history', async () => {
    const hospital = await create('HOSPITAL');
    const building = await create('BUILDING', hospital);
    const otherHospital = await create('HOSPITAL');
    await expect(
      repository.updateGovernedContext(
        await currentInput(building, { nameEn: 'Renamed building' }),
      ),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.updateGovernedContext(
        await currentInput(building, { parentReference: otherHospital }),
      ),
    ).resolves.toBe('APPLIED');
    const context = await client.governedDistributionContext.findUniqueOrThrow({
      where: { administrationReference: building },
    });
    const revisions = await client.governedContextRevision.findMany({
      orderBy: { revision: 'asc' },
      where: { contextId: context.id },
    });
    expect(revisions).toHaveLength(3);
    expect(revisions.filter((revision) => revision.effectiveTo === null)).toHaveLength(1);
    expect(revisions[0]?.nameEn).not.toBe('Renamed building');
    expect(revisions[2]?.physicalParentContextId).not.toBe(revisions[0]?.physicalParentContextId);
  });

  it('rejects stale and immutable identity changes without a revision', async () => {
    const hospital = await create('HOSPITAL');
    const current = await currentInput(hospital);
    await expect(
      repository.updateGovernedContext({ ...current, expectedVersion: 999 }),
    ).resolves.toBe('STALE_CONTEXT_VERSION');
    await expect(
      repository.updateGovernedContext({ ...current, code: `changed_${randomUUID()}` }),
    ).resolves.toBe('CONTEXT_IDENTITY_IMMUTABLE');
    await expect(
      repository.updateGovernedContext({ ...current, type: 'DEPARTMENT' }),
    ).resolves.toBe('CONTEXT_IDENTITY_IMMUTABLE');
  });

  it('protects active descendants, performs no cascade and requires active ancestry', async () => {
    const hospital = await create('HOSPITAL');
    const building = await create('BUILDING', hospital);
    const floor = await create('FLOOR', building);
    await expect(
      repository.updateGovernedContext(await currentInput(building, { active: false })),
    ).resolves.toBe('CONTEXT_HAS_ACTIVE_DESCENDANTS');
    await expect(
      repository.updateGovernedContext(await currentInput(floor, { active: false })),
    ).resolves.toBe('APPLIED');
    expect(
      await client.governedDistributionContext.findUniqueOrThrow({
        where: { administrationReference: building },
      }),
    ).toMatchObject({ active: true });
    await expect(
      repository.updateGovernedContext(await currentInput(building, { active: false })),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.updateGovernedContext(await currentInput(floor, { active: true })),
    ).resolves.toBe('CONTEXT_PARENT_INACTIVE');
  });

  it('preserves active QR direct-target deactivation protection', async () => {
    const hospital = await create('HOSPITAL');
    await createActiveQrBinding(hospital);
    await expect(
      repository.updateGovernedContext(await currentInput(hospital, { active: false })),
    ).resolves.toBe('CONTEXT_HAS_ACTIVE_QR');
    await expect(
      client.governedDistributionContext.findUniqueOrThrow({
        where: { administrationReference: hospital },
      }),
    ).resolves.toMatchObject({ active: true });
  });

  it('keeps legacy Unit, Location and grandfathered edges readable but rejects new equivalents', async () => {
    const department = await client.governedDistributionContext.create({
      data: {
        machineCode: `legacy_department_${randomUUID().replaceAll('-', '')}`,
        nameAr: 'قسم قديم',
        nameEn: 'Legacy department',
        nameTr: 'Eski bölüm',
        type: 'DEPARTMENT',
      },
    });
    const unit = await client.governedDistributionContext.create({
      data: {
        machineCode: `legacy_unit_${randomUUID().replaceAll('-', '')}`,
        nameAr: 'وحدة قديمة',
        nameEn: 'Legacy unit',
        nameTr: 'Eski birim',
        parentId: department.id,
        type: 'UNIT',
      },
    });
    await client.governedDistributionContext.create({
      data: {
        machineCode: `legacy_location_${randomUUID().replaceAll('-', '')}`,
        nameAr: 'موقع قديم',
        nameEn: 'Legacy location',
        nameTr: 'Eski konum',
        parentId: unit.id,
        type: 'LOCATION',
      },
    });
    const listed = await repository.listAllGovernedContexts('en');
    expect(listed.filter((item) => item.type === 'UNIT' || item.type === 'LOCATION')).toEqual(
      expect.arrayContaining([expect.objectContaining({ legacyHierarchy: true })]),
    );
    await expect(
      repository.createGovernedContext(
        input(randomUUID(), 'LOCATION', `new_location_${randomUUID().replaceAll('-', '')}`),
      ),
    ).resolves.toBe('INVALID_CONTEXT_PARENT_TYPE');
  });

  it('rejects overlapping revision intervals and destructive revision changes', async () => {
    const hospital = await create('HOSPITAL');
    const context = await client.governedDistributionContext.findUniqueOrThrow({
      where: { administrationReference: hospital },
    });
    await expect(
      client.governedContextRevision.create({
        data: {
          changeReason: 'INVALID_OVERLAP',
          contextId: context.id,
          effectiveFrom: new Date(),
          nameAr: 'overlap',
          nameEn: 'overlap',
          nameTr: 'overlap',
          revision: 99,
        },
      }),
    ).rejects.toThrow();
    const revision = await client.governedContextRevision.findFirstOrThrow({
      where: { contextId: context.id, effectiveTo: null },
    });
    await expect(
      client.governedContextRevision.update({
        data: { nameEn: 'forbidden' },
        where: { id: revision.id },
      }),
    ).rejects.toThrow();
  });

  it('prevents reciprocal legacy reparent mutations from broadening the graph', async () => {
    const [left, right] = await Promise.all([create('DEPARTMENT'), create('DEPARTMENT')]);
    const results = await Promise.all([
      repository.updateGovernedContext(await currentInput(left, { parentReference: right })),
      repository.updateGovernedContext(await currentInput(right, { parentReference: left })),
    ]);
    expect(results).not.toContain('APPLIED');
    expect(results).toEqual(['INVALID_CONTEXT_PARENT_TYPE', 'INVALID_CONTEXT_PARENT_TYPE']);
  });
});
