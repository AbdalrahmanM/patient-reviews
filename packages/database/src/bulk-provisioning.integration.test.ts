import { randomUUID } from 'node:crypto';

import type { SurveyAuditInput } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaFacilityIssueRepository } from './facility-issue.repository';
import { createPrismaClient } from './prisma-client';
import { PrismaQrSourceRepository } from './qr-source.repository';

const databaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (databaseUrl === undefined || !/test/iu.test(databaseUrl))
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated test database.');
const client = createPrismaClient(databaseUrl);
const repository = new PrismaQrSourceRepository(client);
const facilityIssueRepository = new PrismaFacilityIssueRepository(client);
let actorId: string;
let floorReference: string;
let floorVersion: number;
let createdRoomReferences: readonly string[] = [];

const audit = (action: string, targetId: string): SurveyAuditInput => ({
  action,
  actorId,
  actorType: 'STAFF',
  authenticationStrength: 'STEP_UP_VERIFIED',
  correlationId: randomUUID(),
  eventId: randomUUID(),
  occurredAtUtc: new Date(),
  outcome: 'SUCCESS',
  requestId: randomUUID(),
  safeMetadata: { state: 'APPLIED' },
  sourceChannel: 'API',
  targetId,
  targetType: 'QrSource',
});

describe('R4 bulk Room and QR provisioning', () => {
  beforeAll(async () => {
    await client.$connect();
    actorId = randomUUID();
    await client.internalUser.create({ data: { id: actorId } });
    const node = async (
      type: 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'DEPARTMENT',
      code: string,
      parentId?: string,
    ): Promise<{
      readonly administrationReference: string;
      readonly id: string;
      readonly version: number;
    }> => {
      const context = await client.governedDistributionContext.create({
        data: {
          displayCode: code,
          machineCode: `bulk_${code.toLowerCase()}_${randomUUID().replaceAll('-', '')}`,
          nameAr: `${code} ar`,
          nameEn: code,
          nameTr: `${code} tr`,
          ...(parentId === undefined ? {} : { parentId }),
          type,
        },
      });
      await client.governedContextRevision.create({
        data: {
          changeReason: 'CONTEXT_CREATED',
          contextId: context.id,
          displayCode: code,
          effectiveFrom: new Date(),
          nameAr: `${code} ar`,
          nameEn: code,
          nameTr: `${code} tr`,
          ...(parentId === undefined ? {} : { physicalParentContextId: parentId }),
          revision: 1,
        },
      });
      return context;
    };
    const hospital = await node('HOSPITAL', 'Bulk Hospital');
    const building = await node('BUILDING', 'B', hospital.id);
    const floor = await node('FLOOR', '4', building.id);
    floorReference = floor.administrationReference;
    floorVersion = floor.version;
  });
  afterAll(async () => client.$disconnect());

  it('previews without mutation and atomically creates localized Rooms with revisions and audit', async () => {
    const before = await client.governedDistributionContext.count({ where: { type: 'ROOM' } });
    const preview = await repository.previewBulkRooms(floorReference, ['401', '402']);
    expect(preview?.rows).toMatchObject([
      { displayCode: '401', nameEn: 'Room 401', nameTr: 'Oda 401', status: 'VALID' },
      { displayCode: '402', nameAr: 'غرفة 402', status: 'VALID' },
    ]);
    expect(await client.governedDistributionContext.count({ where: { type: 'ROOM' } })).toBe(
      before,
    );
    const firstReferences = [randomUUID(), randomUUID()];
    const secondReferences = [randomUUID(), randomUUID()];
    const results = await Promise.all([
      repository.bulkCreateRooms({
        actorId,
        audits: firstReferences.map((reference) =>
          audit('ORGANIZATION_CONTEXT_CREATED', reference),
        ),
        displayCodes: ['401', '402'],
        expectedFloorVersion: floorVersion,
        floorReference,
        references: firstReferences,
      }),
      repository.bulkCreateRooms({
        actorId,
        audits: secondReferences.map((reference) =>
          audit('ORGANIZATION_CONTEXT_CREATED', reference),
        ),
        displayCodes: ['401', '402'],
        expectedFloorVersion: floorVersion,
        floorReference,
        references: secondReferences,
      }),
    ]);
    expect(results.toSorted()).toEqual(['APPLIED', 'DUPLICATE']);
    createdRoomReferences = results[0] === 'APPLIED' ? firstReferences : secondReferences;
    expect(
      await client.governedContextRevision.count({
        where: { context: { administrationReference: { in: [...createdRoomReferences] } } },
      }),
    ).toBe(2);
    expect(
      await client.auditEvent.count({
        where: { targetId: { in: [...createdRoomReferences] } },
      }),
    ).toBe(2);
  });

  it('classifies conflicts and rolls back the whole Room batch', async () => {
    const preview = await repository.previewBulkRooms(floorReference, ['401', '403', '403']);
    expect(preview?.rows.every((row) => row.status === 'CONFLICT')).toBe(true);
    const reference = randomUUID();
    await expect(
      repository.bulkCreateRooms({
        actorId,
        audits: [audit('ORGANIZATION_CONTEXT_CREATED', reference)],
        displayCodes: ['401'],
        expectedFloorVersion: floorVersion,
        floorReference,
        references: [reference],
      }),
    ).resolves.toBe('DUPLICATE');
    expect(
      await client.governedDistributionContext.count({
        where: { administrationReference: reference },
      }),
    ).toBe(0);
  });

  it('atomically provisions multiple opaque Room QR placements without a Survey and rejects replay', async () => {
    const rooms = await client.governedDistributionContext.findMany({
      where: { administrationReference: { in: [...createdRoomReferences] }, type: 'ROOM' },
    });
    const ownerlessRoom = rooms[0];
    if (ownerlessRoom === undefined) throw new Error('Ownerless Room fixture is missing.');
    await expect(
      repository.previewBulkRoomQr(rooms.map((room) => room.administrationReference)),
    ).resolves.toMatchObject({
      rows: [{ qrState: 'ELIGIBLE' }, { qrState: 'ELIGIBLE' }],
      survey: 'NONE',
    });
    const sourceReferences = rooms.map(() => randomUUID());
    const publicReferences = rooms.map(
      () => `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'x')}`,
    );
    const competingSourceReferences = rooms.map(() => randomUUID());
    const competingPublicReferences = rooms.map(
      () => `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'w')}`,
    );
    const input = {
      actorId,
      audits: sourceReferences.map((reference) => audit('ROOM_QR_PROVISIONED', reference)),
      createdAt: new Date(),
      publicReferences,
      roomReferences: rooms.map((room) => room.administrationReference),
      sourceReferences,
    };
    const results = await Promise.all([
      repository.bulkProvisionRoomQr(input),
      repository.bulkProvisionRoomQr({
        ...input,
        audits: competingSourceReferences.map((reference) =>
          audit('ROOM_QR_PROVISIONED', reference),
        ),
        publicReferences: competingPublicReferences,
        sourceReferences: competingSourceReferences,
      }),
    ]);
    expect(results.toSorted()).toEqual(['APPLIED', 'DUPLICATE']);
    const appliedPublicReferences =
      results[0] === 'APPLIED' ? publicReferences : competingPublicReferences;
    const appliedSourceReferences =
      results[0] === 'APPLIED' ? sourceReferences : competingSourceReferences;
    expect(
      await client.qrSourcePlacement.count({
        where: { contextId: { in: rooms.map((room) => room.id) }, endedAt: null },
      }),
    ).toBe(2);
    await expect(
      repository.previewBulkRoomQr(rooms.map((room) => room.administrationReference)),
    ).resolves.toMatchObject({
      rows: [{ qrState: 'ALREADY_HAS_QR' }, { qrState: 'ALREADY_HAS_QR' }],
    });
    const projectedRooms = (await repository.listGovernedContexts('en')).filter((context) =>
      rooms.some((room) => room.administrationReference === context.reference),
    );
    expect(projectedRooms).toHaveLength(2);
    expect(projectedRooms.every((context) => context.qrStatus === 'ACTIVE')).toBe(true);
    expect(projectedRooms.map((context) => context.qrSourceReference).toSorted()).toEqual(
      appliedSourceReferences.toSorted(),
    );
    const suspendedReference = appliedSourceReferences[0];
    if (suspendedReference === undefined) throw new Error('QR fixture is missing.');
    await client.qrSource.update({
      data: { status: 'SUSPENDED', suspendedAt: new Date() },
      where: { administrationReference: suspendedReference },
    });
    expect(await repository.listGovernedContexts('en')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          qrSourceReference: suspendedReference,
          qrStatus: 'SUSPENDED',
        }),
      ]),
    );
    await client.qrSource.update({
      data: { status: 'ACTIVE', suspendedAt: null },
      where: { administrationReference: suspendedReference },
    });
    expect(
      (await repository.findPublicRoomLanding(appliedPublicReferences[0] ?? '', 'en'))
        ?.capabilities,
    ).toEqual({ facilityIssue: { state: 'AVAILABLE' }, survey: { state: 'UNAVAILABLE' } });
    const issueResult = await facilityIssueRepository.submit(
      appliedPublicReferences[0] ?? '',
      { category: 'CLEANING', subcategory: 'ROOM_CLEANING' },
      new Date(),
      randomUUID(),
      randomUUID(),
    );
    expect(issueResult?.outcome).toBe('CREATED');
    const ownerlessSnapshot = await client.facilityIssueLocationSnapshot.findFirstOrThrow({
      where: { issue: { roomContextId: ownerlessRoom.id } },
    });
    expect(ownerlessSnapshot.ownershipAssignmentId).toBeNull();
    const ownerlessRoles = await client.facilityIssueLocationSnapshotNode.findMany({
      select: { role: true },
      where: { snapshotId: ownerlessSnapshot.id },
    });
    expect(ownerlessRoles.map((node) => node.role).toSorted()).toEqual([
      'BUILDING',
      'FLOOR',
      'HOSPITAL',
      'ROOM',
    ]);
    await expect(
      repository.bulkProvisionRoomQr({
        ...input,
        sourceReferences: rooms.map(() => randomUUID()),
        publicReferences: rooms.map(
          () => `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'y')}`,
        ),
      }),
    ).resolves.toBe('DUPLICATE');
    await client.qrSource.updateMany({
      data: { retiredAt: new Date(), status: 'RETIRED' },
      where: { administrationReference: { in: appliedSourceReferences } },
    });
    const owner = await client.governedDistributionContext.create({
      data: {
        machineCode: `bulk_owner_${randomUUID().replaceAll('-', '')}`,
        nameAr: 'قسم',
        nameEn: 'Owner',
        nameTr: 'Bölüm',
        type: 'DEPARTMENT',
      },
    });
    await client.contextOwnershipAssignment.createMany({
      data: rooms.map((room) => ({
        changeReason: 'TEST',
        createdById: actorId,
        effectiveFrom: new Date(Date.now() - 1000),
        ownerContextId: owner.id,
        roomContextId: room.id,
      })),
    });
    const template = await client.surveyTemplate.create({
      data: {
        category: 'SERVICE',
        createdById: actorId,
        machineCode: `bulk_survey_${randomUUID().replaceAll('-', '')}`,
      },
    });
    const version = await client.surveyVersion.create({
      data: {
        contentHash: 'd'.repeat(64),
        createdById: actorId,
        publishedAt: new Date(),
        publishedById: actorId,
        status: 'PUBLISHED',
        surveyTemplateId: template.id,
        versionNumber: 1,
      },
    });
    const replacements = rooms.map(() => randomUUID());
    await expect(
      repository.bulkProvisionRoomQr({
        actorId,
        audits: replacements.map((reference) => audit('ROOM_QR_PROVISIONED', reference)),
        createdAt: new Date(),
        publicReferences: rooms.map(
          () => `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'z')}`,
        ),
        roomReferences: rooms.map((room) => room.administrationReference),
        sourceReferences: replacements,
        surveyVersionReference: version.administrationReference,
      }),
    ).resolves.toBe('APPLIED');
    expect(
      await client.qrSourceBinding.count({
        where: {
          qrSource: { administrationReference: { in: replacements } },
          surveyVersionId: version.id,
        },
      }),
    ).toBe(2);
    await expect(
      repository.previewBulkRoomSurveyBinding(
        rooms.map((room) => room.administrationReference),
        version.administrationReference,
      ),
    ).resolves.toMatchObject({
      rows: [{ state: 'ALREADY_BOUND' }, { state: 'ALREADY_BOUND' }],
      survey: 'AVAILABLE',
    });

    const replacementTemplate = await client.surveyTemplate.create({
      data: {
        category: 'SERVICE',
        createdById: actorId,
        machineCode: `replacement_survey_${randomUUID().replaceAll('-', '')}`,
      },
    });
    const nextVersion = await client.surveyVersion.create({
      data: {
        contentHash: 'e'.repeat(64),
        createdById: actorId,
        publishedAt: new Date(),
        publishedById: actorId,
        status: 'PUBLISHED',
        surveyTemplateId: replacementTemplate.id,
        versionNumber: 1,
      },
    });
    const preview = await repository.previewBulkRoomSurveyBinding(
      rooms.map((room) => room.administrationReference),
      nextVersion.administrationReference,
    );
    expect(preview.rows).toMatchObject([{ state: 'WILL_REPLACE' }, { state: 'WILL_REPLACE' }]);
    const boundSources = await client.qrSource.findMany({
      include: { bindings: { where: { endedAt: null } }, placements: { where: { endedAt: null } } },
      where: { administrationReference: { in: replacements } },
    });
    for (const [index, source] of boundSources.entries()) {
      const binding = source.bindings[0];
      const placement = source.placements[0];
      if (binding === undefined || placement === undefined)
        throw new Error('Bound Room QR fixture is incomplete.');
      await client.surveyResponse.create({
        data: {
          idempotencyKeyHash: randomUUID().replaceAll('-', '').padEnd(64, 'a'),
          locale: 'en',
          publicReference: randomUUID(),
          qrSourceBindingId: binding.id,
          qrSourceId: source.id,
          receivedAt: new Date(),
          requestPayloadHash: randomUUID().replaceAll('-', '').padEnd(64, 'b'),
          surveyVersionId: version.id,
          contextSnapshot: {
            create: {
              capturedAt: new Date(),
              schemaVersion: 1,
              nodes: {
                create: {
                  contextId: placement.contextId,
                  contextReference: rooms[index]?.administrationReference ?? randomUUID(),
                  contextType: 'ROOM',
                  machineCode: rooms[index]?.machineCode ?? 'missing_room',
                  role: 'ROOM',
                  sequence: 1,
                },
              },
            },
          },
        },
      });
    }
    await expect(
      repository.bindBulkRoomSurvey({
        actorId,
        audits: rooms.map((room) => audit('ROOM_SURVEY_BOUND', room.administrationReference)),
        confirmReplacements: false,
        effectiveFrom: new Date(),
        roomReferences: rooms.map((room) => room.administrationReference),
        surveyVersionReference: nextVersion.administrationReference,
      }),
    ).resolves.toBe('CONFLICT');
    await expect(
      repository.bindBulkRoomSurvey({
        actorId,
        audits: rooms.map((room) => audit('ROOM_SURVEY_BOUND', room.administrationReference)),
        confirmReplacements: true,
        effectiveFrom: new Date(),
        roomReferences: rooms.map((room) => room.administrationReference),
        surveyVersionReference: nextVersion.administrationReference,
      }),
    ).resolves.toBe('APPLIED');
    expect(
      await client.qrSourceBinding.count({
        where: {
          endedAt: null,
          qrSource: { administrationReference: { in: replacements } },
          surveyVersionId: nextVersion.id,
        },
      }),
    ).toBe(2);
    const historicalResponses = await client.surveyResponse.findMany({
      include: { contextSnapshot: { include: { nodes: true } } },
      where: { qrSource: { administrationReference: { in: replacements } } },
    });
    expect(historicalResponses).toHaveLength(2);
    expect(historicalResponses.every((response) => response.surveyVersionId === version.id)).toBe(
      true,
    );
    expect(
      new Set(
        historicalResponses.map((response) => response.contextSnapshot?.nodes[0]?.contextReference),
      ).size,
    ).toBe(2);

    await expect(
      repository.withdrawSurveyVersion({
        audit: audit('SURVEY_VERSION_WITHDRAWN', version.administrationReference),
        bindingsAudit: audit(
          'QR_BINDINGS_UNAVAILABLE_AFTER_WITHDRAWAL',
          version.administrationReference,
        ),
        expectedVersion: version.version,
        versionReference: version.administrationReference,
        withdrawnAt: new Date(),
      }),
    ).resolves.toBe('APPLIED');
    const versionTwo = await client.surveyVersion.create({
      data: {
        contentHash: 'f'.repeat(64),
        createdById: actorId,
        publishedAt: new Date(),
        publishedById: actorId,
        sourceVersionId: version.id,
        status: 'PUBLISHED',
        surveyTemplateId: template.id,
        versionNumber: 2,
      },
    });
    await expect(
      repository.bindBulkRoomSurvey({
        actorId,
        audits: rooms.map((room) => audit('ROOM_SURVEY_BOUND', room.administrationReference)),
        confirmReplacements: true,
        effectiveFrom: new Date(),
        roomReferences: rooms.map((room) => room.administrationReference),
        surveyVersionReference: versionTwo.administrationReference,
      }),
    ).resolves.toBe('APPLIED');
    expect(
      await client.qrSource.findMany({
        select: { publicReference: true },
        where: { administrationReference: { in: replacements } },
      }),
    ).toHaveLength(2);
    expect(await client.surveyResponse.count({ where: { surveyVersionId: version.id } })).toBe(2);
  });
});
