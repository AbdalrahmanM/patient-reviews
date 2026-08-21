import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaFacilityIssueRepository } from './facility-issue.repository';
import { createPrismaClient } from './prisma-client';

const databaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (databaseUrl === undefined || !/phase4|test/i.test(databaseUrl))
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated test database.');
const client = createPrismaClient(databaseUrl);
const repository = new PrismaFacilityIssueRepository(client);
let actorId: string;

const roomSource = async (
  roomCode: string,
): Promise<{ readonly publicReference: string; readonly roomId: string }> => {
  const node = async (
    type: 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM' | 'DEPARTMENT',
    code: string,
    parentId?: string,
  ): Promise<{ readonly id: string }> => {
    const context = await client.governedDistributionContext.create({
      data: {
        displayCode: code,
        machineCode: `r3_${type}_${randomUUID().replaceAll('-', '')}`,
        nameAr: `${code} ar`,
        nameEn: `${code} en`,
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
        effectiveFrom: new Date(Date.now() - 1000),
        nameAr: `${code} ar`,
        nameEn: `${code} en`,
        nameTr: `${code} tr`,
        ...(parentId === undefined ? {} : { physicalParentContextId: parentId }),
        revision: 1,
      },
    });
    return context;
  };
  const hospital = await node('HOSPITAL', `H${roomCode}`);
  const building = await node('BUILDING', 'A', hospital.id);
  const floor = await node('FLOOR', '3', building.id);
  const room = await node('ROOM', roomCode, floor.id);
  const owner = await node('DEPARTMENT', `D${roomCode}`);
  await client.contextOwnershipAssignment.create({
    data: {
      changeReason: 'R3_TEST',
      createdById: actorId,
      effectiveFrom: new Date(Date.now() - 500),
      ownerContextId: owner.id,
      roomContextId: room.id,
    },
  });
  const template = await client.surveyTemplate.create({
    data: {
      category: 'SERVICE',
      createdById: actorId,
      machineCode: `r3_s_${randomUUID().replaceAll('-', '')}`,
    },
  });
  const version = await client.surveyVersion.create({
    data: {
      contentHash: 'b'.repeat(64),
      createdById: actorId,
      publishedAt: new Date(),
      publishedById: actorId,
      status: 'PUBLISHED',
      surveyTemplateId: template.id,
      versionNumber: 1,
    },
  });
  const publicReference = `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'z')}`;
  const sourceTime = new Date();
  const source = await client.qrSource.create({
    data: {
      activatedAt: sourceTime,
      createdAt: sourceTime,
      createdById: actorId,
      lastModifiedById: actorId,
      machineCode: `r3_q_${randomUUID().replaceAll('-', '')}`,
      publicReference,
      status: 'ACTIVE',
      updatedAt: sourceTime,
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
  return { publicReference, roomId: room.id };
};

describe('FacilityIssue PostgreSQL persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    actorId = randomUUID();
    await client.internalUser.create({ data: { id: actorId } });
  });
  afterAll(async (): Promise<void> => client.$disconnect());

  it('links repeated and concurrent Room reports to one active canonical issue with immutable attribution', async () => {
    const source = await roomSource('303');
    const context = (
      suffix: string,
    ): { readonly correlationId: string; readonly requestId: string } => ({
      correlationId: `c-${suffix}`,
      requestId: `r-${suffix}`,
    });
    const [first, second] = await Promise.all([
      repository.submit(
        source.publicReference,
        { category: 'AIR_CONDITIONING', subcategory: 'NOT_WORKING' },
        new Date(),
        context('1').correlationId,
        context('1').requestId,
      ),
      repository.submit(
        source.publicReference,
        { category: 'AIR_CONDITIONING', subcategory: 'NOT_WORKING', description: 'Still warm' },
        new Date(),
        context('2').correlationId,
        context('2').requestId,
      ),
    ]);
    expect([first?.outcome, second?.outcome].sort()).toEqual(['ADDED_TO_EXISTING', 'CREATED']);
    const issues = await client.facilityIssue.findMany({
      include: { locationSnapshot: { include: { nodes: true } }, occurrences: true },
      where: { roomContextId: source.roomId },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]?.occurrences).toHaveLength(2);
    expect(issues[0]?.locationSnapshot?.nodes.map((item) => item.role)).toEqual(
      expect.arrayContaining(['HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'PRIMARY_OWNER']),
    );
  });

  it('separates different categories and releases the key after resolution', async () => {
    const source = await roomSource('304');
    await repository.submit(
      source.publicReference,
      { category: 'TV', subcategory: 'NOT_WORKING' },
      new Date(),
      'c-a',
      'r-a',
    );
    await repository.submit(
      source.publicReference,
      { category: 'CLEANING', subcategory: 'ROOM_CLEANING' },
      new Date(),
      'c-b',
      'r-b',
    );
    const tv = await client.facilityIssue.findFirstOrThrow({
      where: { roomContextId: source.roomId, category: 'TV' },
    });
    await client.facilityIssue.update({ data: { status: 'CLOSED' }, where: { id: tv.id } });
    expect(
      (
        await repository.submit(
          source.publicReference,
          { category: 'TV', subcategory: 'NOT_WORKING' },
          new Date(),
          'c-c',
          'r-c',
        )
      )?.outcome,
    ).toBe('CREATED');
    expect(await client.facilityIssue.count({ where: { roomContextId: source.roomId } })).toBe(3);
  });
});
