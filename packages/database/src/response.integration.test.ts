import { randomUUID } from 'node:crypto';

import type { PersistResponseInput, SurveyAuditInput } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PrismaCaseRepository } from './case.repository';
import { createPrismaClient } from './prisma-client';
import { PrismaQrSourceRepository } from './qr-source.repository';
import { PrismaResponseRepository } from './response.repository';
import { PrismaSurveyRepository } from './survey.repository';

const databaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (databaseUrl === undefined || !/phase4|phase5|test/i.test(databaseUrl))
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated test database.');
const client = createPrismaClient(databaseUrl);
const repository = new PrismaResponseRepository(client);
const caseRepository = new PrismaCaseRepository(client);
const surveyRepository = new PrismaSurveyRepository(client);
const qrRepository = new PrismaQrSourceRepository(client);
let actorId: string;
let sourcePublicReference: string;
let surveyMachineCode: string;
let surveyReference: string;
let versionPublicReference: string;

describe('PostgreSQL Phase 5A response persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    const actor = await client.internalUser.create({ data: {} });
    actorId = actor.id;
    surveyMachineCode = `response_${randomUUID().replaceAll('-', '')}`;
    const template = await client.surveyTemplate.create({
      data: {
        category: 'SERVICE',
        createdById: actor.id,
        machineCode: surveyMachineCode,
      },
    });
    surveyReference = template.administrationReference;
    const version = await client.surveyVersion.create({
      data: {
        createdById: actor.id,
        surveyTemplateId: template.id,
        versionNumber: 1,
      },
    });
    versionPublicReference = version.publicReference;
    await client.surveyQuestion.create({
      data: {
        code: 'rating',
        displayOrder: 1,
        ratingConfiguration: {
          create: {
            labels: {
              create: [1, 2, 3, 4, 5].flatMap((value) =>
                (['tr', 'ar', 'en'] as const).map((locale) => ({
                  label: String(value),
                  locale,
                  value,
                })),
              ),
            },
          },
        },
        required: true,
        surveyVersionId: version.id,
        translations: {
          create: (['tr', 'ar', 'en'] as const).map((locale) => ({ locale, text: 'Rating' })),
        },
        type: 'RATING',
      },
    });
    const choice = await client.surveyQuestion.create({
      data: {
        code: 'choice',
        displayOrder: 2,
        options: { create: { code: 'yes', displayOrder: 1 } },
        required: true,
        surveyVersionId: version.id,
        translations: {
          create: (['tr', 'ar', 'en'] as const).map((locale) => ({ locale, text: 'Choice' })),
        },
        type: 'SINGLE_CHOICE',
      },
    });
    expect(choice.id).toBeDefined();
    await client.surveyVersion.update({
      data: {
        contentHash: 'b'.repeat(64),
        publishedAt: new Date(),
        publishedById: actor.id,
        status: 'PUBLISHED',
      },
      where: { id: version.id },
    });
    const sourceCreatedAt = new Date();
    const source = await client.qrSource.create({
      data: {
        activatedAt: sourceCreatedAt,
        createdAt: sourceCreatedAt,
        createdById: actor.id,
        lastModifiedById: actor.id,
        machineCode: `response_source_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'r')}`,
        status: 'ACTIVE',
        updatedAt: sourceCreatedAt,
      },
    });
    sourcePublicReference = source.publicReference;
    await client.qrSourceBinding.create({
      data: {
        createdById: actor.id,
        effectiveFrom: new Date(),
        locationReference: randomUUID(),
        qrSourceId: source.id,
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionId: version.id,
      },
    });
  });
  afterAll(async () => client.$disconnect());

  it('has the reviewed Phase 5A migration applied', async () => {
    const rows = await client.$queryRaw<
      readonly { migration_name: string }[]
    >`SELECT migration_name FROM "_prisma_migrations" WHERE migration_name = '20260807120000_phase_5a_response_domain' AND finished_at IS NOT NULL`;
    expect(rows).toHaveLength(1);
    const guardMigration = await client.$queryRaw<
      readonly { migration_name: string }[]
    >`SELECT migration_name FROM "_prisma_migrations" WHERE migration_name = '20260816190000_public_submission_duplicate_guard' AND finished_at IS NOT NULL`;
    expect(guardMigration).toHaveLength(1);
  });
  it('resolves submission context only through an active source and published active survey', async () => {
    await expect(
      repository.findSubmissionContext(`qrs_${'z'.repeat(43)}`),
    ).resolves.toBeUndefined();
    const source = await client.qrSource.findUniqueOrThrow({
      where: { publicReference: sourcePublicReference },
    });
    for (const status of ['INACTIVE', 'SUSPENDED'] as const) {
      const changedAt = new Date();
      await client.qrSource.update({
        data:
          status === 'INACTIVE'
            ? { activatedAt: null, retiredAt: null, status, suspendedAt: null }
            : { activatedAt: changedAt, retiredAt: null, status, suspendedAt: changedAt },
        where: { id: source.id },
      });
      await expect(
        repository.findSubmissionContext(sourcePublicReference),
      ).resolves.toBeUndefined();
    }
    await client.qrSource.update({
      data: { activatedAt: new Date(), retiredAt: null, status: 'ACTIVE', suspendedAt: null },
      where: { id: source.id },
    });
    await expect(repository.findSubmissionContext(sourcePublicReference)).resolves.toBeDefined();
  });
  it('atomically persists typed answers with exact attribution and replays safely', async () => {
    const context = await repository.findSubmissionContext(sourcePublicReference);
    expect(context).toBeDefined();
    const question = context?.questions.find((item) => item.code === 'choice');
    const option = question?.options[0];
    expect(option).toBeDefined();
    const input = {
      anonymousClientHash: randomUUID().replaceAll('-', '').repeat(2),
      answers: [
        { questionCode: 'rating', ratingValue: 5, type: 'RATING' as const },
        { optionCode: 'yes', questionCode: 'choice', type: 'SINGLE_CHOICE' as const },
      ],
      idempotencyKeyHash: randomUUID().replaceAll('-', '').repeat(2),
      cooldownSeconds: 86_400,
      locale: 'en' as const,
      publicReference: randomUUID(),
      publicSourceReference: sourcePublicReference,
      receivedAt: new Date(),
      requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
      surveyVersionReference: versionPublicReference,
    };
    const created = await repository.persistResponse(input);
    const replay = await repository.persistResponse({ ...input, publicReference: randomUUID() });
    expect(created.outcome).toBe('CREATED');
    expect(replay).toMatchObject({ outcome: 'REPLAY', publicReference: input.publicReference });
    const stored = await client.surveyResponse.findUniqueOrThrow({
      include: {
        answers: true,
        contextSnapshot: { include: { nodes: true } },
        qrSourceBinding: true,
      },
      where: { publicReference: input.publicReference },
    });
    expect(stored.answers).toHaveLength(2);
    expect(stored.surveyVersionId).toBe(stored.qrSourceBinding.surveyVersionId);
    expect(stored.contextSnapshot).not.toBeNull();
    await expect(
      repository.persistResponse({
        ...input,
        requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
      }),
    ).resolves.toEqual({ outcome: 'IDEMPOTENCY_CONFLICT' });
    const concurrentInput = {
      ...input,
      anonymousClientHash: randomUUID().replaceAll('-', '').repeat(2),
      idempotencyKeyHash: randomUUID().replaceAll('-', '').repeat(2),
      publicReference: randomUUID(),
      requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
    };
    const concurrent = await Promise.all([
      repository.persistResponse(concurrentInput),
      repository.persistResponse({ ...concurrentInput, publicReference: randomUUID() }),
    ]);
    expect(concurrent.map((item) => item.outcome).sort()).toEqual(['CREATED', 'REPLAY']);
    expect(
      await client.surveyResponse.count({
        where: { idempotencyKeyHash: concurrentInput.idempotencyKeyHash },
      }),
    ).toBe(1);
    await expect(
      client.surveyResponse.update({ data: { locale: 'tr' }, where: { id: stored.id } }),
    ).rejects.toThrow();
    const storedAnswer = stored.answers[0];
    if (storedAnswer === undefined) throw new Error('Expected a stored answer.');
    await expect(
      client.surveyResponseAnswer.delete({ where: { id: storedAnswer.id } }),
    ).rejects.toThrow();
    if (stored.contextSnapshot === null) throw new Error('Expected a response context snapshot.');
    await expect(
      client.surveyResponseContextSnapshot.update({
        data: { schemaVersion: 2 },
        where: { id: stored.contextSnapshot.id },
      }),
    ).rejects.toThrow();
  });

  it('captures immutable Room ancestry, effective revisions, and primary owner at submission', async () => {
    const createdAt = new Date(Date.now() - 60_000);
    const createContext = async (
      type: 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM' | 'DEPARTMENT',
      parentId?: string,
    ): Promise<{
      readonly administrationReference: string;
      readonly id: string;
      readonly version: number;
    }> => {
      const code = `snap_${randomUUID().replaceAll('-', '')}`;
      return client.governedDistributionContext.create({
        data: {
          machineCode: code,
          nameAr: `${code} ar`,
          nameEn: `${code} en`,
          nameTr: `${code} tr`,
          ...(parentId === undefined ? {} : { parentId }),
          revisions: {
            create: {
              changeReason: 'TEST',
              createdById: actorId,
              effectiveFrom: createdAt,
              nameAr: `${code} ar`,
              nameEn: `${code} en`,
              nameTr: `${code} tr`,
              ...(parentId === undefined ? {} : { physicalParentContextId: parentId }),
              revision: 1,
            },
          },
          type,
        },
      });
    };
    const hospital = await createContext('HOSPITAL');
    const building = await createContext('BUILDING', hospital.id);
    const floor = await createContext('FLOOR', building.id);
    const room = await createContext('ROOM', floor.id);
    const owner = await createContext('DEPARTMENT');
    const assignment = await client.contextOwnershipAssignment.create({
      data: {
        changeReason: 'TEST',
        createdById: actorId,
        effectiveFrom: createdAt,
        ownerContextId: owner.id,
        roomContextId: room.id,
      },
    });
    const version = await client.surveyVersion.findUniqueOrThrow({
      where: { publicReference: versionPublicReference },
    });
    const source = await client.qrSource.create({
      data: {
        activatedAt: createdAt,
        createdAt,
        createdById: actorId,
        lastModifiedById: actorId,
        machineCode: `snapshot_source_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 's')}`,
        status: 'ACTIVE',
        updatedAt: createdAt,
      },
    });
    await client.qrSourceBinding.create({
      data: {
        contextId: room.id,
        createdById: actorId,
        effectiveFrom: createdAt,
        qrSourceId: source.id,
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionId: version.id,
      },
    });
    const context = await repository.findSubmissionContext(source.publicReference);
    const receivedAt = new Date();
    const result = await repository.persistResponse({
      anonymousClientHash: randomUUID().replaceAll('-', '').repeat(2),
      answers: [
        { questionCode: 'rating', ratingValue: 5, type: 'RATING' },
        { optionCode: 'yes', questionCode: 'choice', type: 'SINGLE_CHOICE' },
      ],
      cooldownSeconds: 86_400,
      idempotencyKeyHash: randomUUID().replaceAll('-', '').repeat(2),
      locale: 'en',
      publicReference: randomUUID(),
      publicSourceReference: source.publicReference,
      receivedAt,
      requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
      surveyVersionReference: context?.surveyVersionReference ?? '',
    });
    expect(result.outcome).toBe('CREATED');
    if (result.outcome !== 'CREATED') throw new Error('Expected response creation.');
    const response = await client.surveyResponse.findUniqueOrThrow({
      include: { contextSnapshot: { include: { nodes: { orderBy: { sequence: 'asc' } } } } },
      where: { publicReference: result.publicReference },
    });
    expect(response.contextSnapshot?.capturedAt).toEqual(receivedAt);
    expect(response.contextSnapshot?.ownershipAssignmentId).toBe(assignment.id);
    expect(response.contextSnapshot?.nodes.map((node) => node.role)).toEqual([
      'HOSPITAL',
      'BUILDING',
      'FLOOR',
      'ROOM',
      'PRIMARY_OWNER',
    ]);
    expect(response.contextSnapshot?.nodes.every((node) => node.contextRevisionId !== null)).toBe(
      true,
    );
    await client.governedDistributionContext.update({
      data: { nameEn: 'Renamed later' },
      where: { id: room.id },
    });
    if (response.contextSnapshot === null) throw new Error('Expected Room snapshot.');
    expect(
      (
        await client.surveyResponseContextSnapshotNode.findFirstOrThrow({
          where: { snapshotId: response.contextSnapshot.id, role: 'ROOM' },
        })
      ).nameEn,
    ).not.toBe('Renamed later');

    const ownerB = await createContext('DEPARTMENT');
    const changedAt = new Date(receivedAt.getTime() + 1_000);
    await expect(
      qrRepository.assignRoomOwner({
        actorId,
        audit: {
          action: 'ROOM_OWNERSHIP_TEST_REASSIGNMENT',
          actorId,
          actorType: 'STAFF',
          authenticationStrength: 'STEP_UP_VERIFIED',
          correlationId: randomUUID(),
          eventId: randomUUID(),
          occurredAtUtc: changedAt,
          outcome: 'SUCCESS',
          requestId: randomUUID(),
          safeMetadata: { state: 'APPLIED' },
          sourceChannel: 'API',
          targetId: room.administrationReference,
          targetType: 'GovernedDistributionContext',
        },
        changedAt,
        expectedContextVersion: room.version,
        ownerReference: ownerB.administrationReference,
        reason: 'TEST_REASSIGNMENT',
        roomReference: room.administrationReference,
      }),
    ).resolves.toBe('APPLIED');
    const ownerAPage = await repository.listEvaluations(
      { limit: 100 },
      [{ departmentId: owner.administrationReference }],
      false,
      true,
      'en',
    );
    const ownerBPage = await repository.listEvaluations(
      { limit: 100 },
      [{ departmentId: ownerB.administrationReference }],
      false,
      true,
      'en',
    );
    const floorContextPage = await repository.listEvaluations(
      { limit: 100 },
      [{ contextIds: [floor.administrationReference] }],
      false,
      true,
      'en',
    );
    expect(ownerAPage.items.map((item) => item.reference)).toContain(result.publicReference);
    expect(ownerBPage.items.map((item) => item.reference)).not.toContain(result.publicReference);
    expect(floorContextPage.items.map((item) => item.reference)).toContain(result.publicReference);
    expect(
      ownerAPage.items.find((item) => item.reference === result.publicReference)?.physicalContext,
    ).toMatchObject({
      building: { reference: building.administrationReference },
      floor: { reference: floor.administrationReference },
      hospital: { reference: hospital.administrationReference },
      room: { reference: room.administrationReference },
    });
    const roomFiltered = await repository.listEvaluations(
      { limit: 100, roomReference: room.administrationReference },
      [],
      true,
      true,
      'en',
    );
    const anotherRoomReference = randomUUID();
    const otherRoomFiltered = await repository.listEvaluations(
      { limit: 100, roomReference: anotherRoomReference },
      [],
      true,
      true,
      'en',
    );
    expect(roomFiltered.items.map((item) => item.reference)).toContain(result.publicReference);
    expect(otherRoomFiltered.items.map((item) => item.reference)).not.toContain(
      result.publicReference,
    );
    await expect(repository.findEvaluation(result.publicReference, 'en')).resolves.toMatchObject({
      physicalContext: {
        building: { reference: building.administrationReference },
        floor: { reference: floor.administrationReference },
        hospital: { reference: hospital.administrationReference },
        room: { reference: room.administrationReference },
      },
      scope: {
        contextIds: [
          hospital.administrationReference,
          building.administrationReference,
          floor.administrationReference,
          room.administrationReference,
        ],
        departmentId: owner.administrationReference,
      },
    });
  });

  it('enforces the configurable browser and stable QR-source cooldown durably and concurrently', async () => {
    const submissionContext = await repository.findSubmissionContext(sourcePublicReference);
    const choice = submissionContext?.questions.find((item) => item.code === 'choice')?.options[0];
    if (choice === undefined) throw new Error('Expected choice fixture.');
    const now = new Date();
    const clientHash = randomUUID().replaceAll('-', '').repeat(2);
    const input = (
      overrides: {
        readonly anonymousClientHash?: string;
        readonly idempotencyKeyHash?: string;
        readonly publicSourceReference?: string;
        readonly receivedAt?: Date;
      } = {},
    ): PersistResponseInput => ({
      anonymousClientHash: overrides.anonymousClientHash ?? clientHash,
      answers: [
        { questionCode: 'rating', ratingValue: 5, type: 'RATING' as const },
        { optionCode: choice.code, questionCode: 'choice', type: 'SINGLE_CHOICE' as const },
      ],
      cooldownSeconds: 86_400,
      idempotencyKeyHash:
        overrides.idempotencyKeyHash ?? randomUUID().replaceAll('-', '').repeat(2),
      locale: 'en' as const,
      publicReference: randomUUID(),
      publicSourceReference: overrides.publicSourceReference ?? sourcePublicReference,
      receivedAt: overrides.receivedAt ?? now,
      requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
      surveyVersionReference: versionPublicReference,
    });

    await expect(repository.persistResponse(input())).resolves.toMatchObject({
      outcome: 'CREATED',
    });
    await expect(
      repository.persistResponse(input({ receivedAt: new Date(now.getTime() + 5 * 60_000) })),
    ).resolves.toMatchObject({ outcome: 'COOLDOWN' });
    await expect(
      repository.persistResponse(input({ receivedAt: new Date(now.getTime() + 86_399_000) })),
    ).resolves.toMatchObject({ outcome: 'COOLDOWN' });
    await expect(
      repository.persistResponse(input({ receivedAt: new Date(now.getTime() + 86_401_000) })),
    ).resolves.toMatchObject({ outcome: 'CREATED' });

    await expect(
      repository.persistResponse(
        input({ anonymousClientHash: randomUUID().replaceAll('-', '').repeat(2) }),
      ),
    ).resolves.toMatchObject({ outcome: 'CREATED' });

    const source = await client.qrSource.findUniqueOrThrow({
      where: { publicReference: sourcePublicReference },
    });
    const secondSource = await client.qrSource.create({
      data: {
        activatedAt: now,
        createdAt: now,
        createdById: actorId,
        lastModifiedById: actorId,
        machineCode: `response_source_${randomUUID().replaceAll('-', '')}`,
        publicReference: `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 's')}`,
        status: 'ACTIVE',
        updatedAt: now,
      },
    });
    const currentBinding = await client.qrSourceBinding.findFirstOrThrow({
      where: { endedAt: null, qrSourceId: source.id },
    });
    await client.qrSourceBinding.create({
      data: {
        createdById: actorId,
        effectiveFrom: now,
        locationReference: randomUUID(),
        qrSourceId: secondSource.id,
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionId: currentBinding.surveyVersionId,
      },
    });
    await expect(
      repository.persistResponse(
        input({ publicSourceReference: secondSource.publicReference, receivedAt: now }),
      ),
    ).resolves.toMatchObject({ outcome: 'CREATED' });

    const rotationClientHash = randomUUID().replaceAll('-', '').repeat(2);
    await expect(
      repository.persistResponse(
        input({ anonymousClientHash: rotationClientHash, receivedAt: now }),
      ),
    ).resolves.toMatchObject({ outcome: 'CREATED' });
    const rotatedReference = `qrs_${randomUUID().replaceAll('-', '').padEnd(43, 'r')}`;
    await client.qrSource.update({
      data: { publicReference: rotatedReference },
      where: { id: source.id },
    });
    sourcePublicReference = rotatedReference;
    await expect(
      repository.persistResponse(
        input({
          anonymousClientHash: rotationClientHash,
          publicSourceReference: rotatedReference,
          receivedAt: new Date(now.getTime() + 60_000),
        }),
      ),
    ).resolves.toMatchObject({ outcome: 'COOLDOWN' });

    const concurrentClientHash = randomUUID().replaceAll('-', '').repeat(2);
    const concurrentKeys = [
      randomUUID().replaceAll('-', '').repeat(2),
      randomUUID().replaceAll('-', '').repeat(2),
    ] as const;
    const concurrent = await Promise.all(
      concurrentKeys.map((idempotencyKeyHash) =>
        repository.persistResponse(
          input({ anonymousClientHash: concurrentClientHash, idempotencyKeyHash }),
        ),
      ),
    );
    expect(concurrent.map((result) => result.outcome).sort()).toEqual(['COOLDOWN', 'CREATED']);
    expect(
      await client.surveyResponse.count({
        where: { idempotencyKeyHash: { in: [...concurrentKeys] } },
      }),
    ).toBe(1);

    const restartedRepository = new PrismaResponseRepository(client);
    await expect(
      restartedRepository.findSubmissionAvailability(rotatedReference, concurrentClientHash, now),
    ).resolves.toMatchObject({ status: 'COOLDOWN' });
    const guard = await client.publicSubmissionGuard.findUniqueOrThrow({
      where: {
        anonymousClientHash_qrSourceId: {
          anonymousClientHash: concurrentClientHash,
          qrSourceId: source.id,
        },
      },
    });
    expect(guard.anonymousClientHash).toMatch(/^[0-9a-f]{64}$/u);
    const staffEvaluations = await restartedRepository.listEvaluations(
      { limit: 100 },
      [],
      true,
      true,
      'en',
    );
    expect(JSON.stringify(staffEvaluations)).not.toMatch(
      /anonymousClient|clientHash|cooldownExpiresAt/iu,
    );
  });

  it('creates exactly one case with immutable trigger evidence for a low rating', async () => {
    const context = await repository.findSubmissionContext(sourcePublicReference);
    const choice = context?.questions.find((item) => item.code === 'choice')?.options[0];
    if (choice === undefined) throw new Error('Expected choice fixture.');
    const input = {
      anonymousClientHash: randomUUID().replaceAll('-', '').repeat(2),
      answers: [
        { questionCode: 'rating', ratingValue: 2, type: 'RATING' as const },
        { optionCode: choice.code, questionCode: 'choice', type: 'SINGLE_CHOICE' as const },
      ],
      correlationId: randomUUID(),
      cooldownSeconds: 900,
      idempotencyKeyHash: randomUUID().replaceAll('-', '').repeat(2),
      locale: 'en' as const,
      publicReference: randomUUID(),
      publicSourceReference: sourcePublicReference,
      receivedAt: new Date(),
      requestId: randomUUID(),
      requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
      surveyVersionReference: versionPublicReference,
    };
    await expect(repository.persistResponse(input)).resolves.toMatchObject({ outcome: 'CREATED' });
    await expect(
      repository.persistResponse({ ...input, publicReference: randomUUID() }),
    ).resolves.toMatchObject({ outcome: 'REPLAY' });
    const response = await client.surveyResponse.findUniqueOrThrow({
      include: { followUpCase: { include: { triggers: true } } },
      where: { publicReference: input.publicReference },
    });
    expect(response.followUpCase).toMatchObject({ priority: 'HIGH', status: 'NEW' });
    expect(response.followUpCase?.triggers).toHaveLength(1);
    expect(await client.followUpCase.count({ where: { responseId: response.id } })).toBe(1);
    const reportingDate = new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      month: '2-digit',
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
    }).format(input.receivedAt);
    const generated = await Promise.all([
      caseRepository.createDailyAlertBatches(
        reportingDate,
        new Date(input.receivedAt.getTime() + 2 * 86_400_000),
      ),
      caseRepository.createDailyAlertBatches(
        reportingDate,
        new Date(input.receivedAt.getTime() + 2 * 86_400_000),
      ),
    ]);
    expect(generated.reduce((total, result) => total + result.casesIncluded, 0)).toBe(2);
    expect(
      generated.reduce((total, result) => total + result.batchesCreated, 0),
    ).toBeLessThanOrEqual(2);
    expect(
      await client.dailyLowRatingAlertBatch.findMany({
        include: { items: true },
        where: { reportingDate: new Date(`${reportingDate}T00:00:00.000Z`) },
      }),
    ).toHaveLength(2);
    const payloads = await client.integrationOutboxEvent.findMany({
      select: { payload: true },
      where: { aggregateType: 'daily_low_rating_alert_batch' },
    });
    expect(JSON.stringify(payloads)).not.toMatch(/comment|textValue|patient|phone|SENT|DELIVERED/i);
  });

  it('logically removes a retired QR without deleting responses, cases, bindings, or audits', async () => {
    const source = await client.qrSource.findUniqueOrThrow({
      where: { publicReference: sourcePublicReference },
    });
    const before = {
      audits: await client.auditEvent.count(),
      bindings: await client.qrSourceBinding.count({ where: { qrSourceId: source.id } }),
      cases: await client.followUpCase.count({ where: { response: { qrSourceId: source.id } } }),
      responses: await client.surveyResponse.count({ where: { qrSourceId: source.id } }),
    };
    await client.qrSource.update({
      data: { retiredAt: new Date(), status: 'RETIRED', version: { increment: 1 } },
      where: { id: source.id },
    });
    const current = await client.qrSource.findUniqueOrThrow({ where: { id: source.id } });
    const removalAudit: SurveyAuditInput = {
      action: 'QR_SOURCE_GOVERNED_REMOVAL_COMPLETED',
      actorId,
      actorType: 'STAFF',
      authenticationStrength: 'STEP_UP_VERIFIED',
      correlationId: `correlation-${randomUUID()}`,
      eventId: randomUUID(),
      occurredAtUtc: new Date(),
      outcome: 'SUCCESS',
      requestId: `request-${randomUUID()}`,
      safeMetadata: { state: 'REMOVED' },
      sourceChannel: 'API',
      targetId: source.administrationReference,
      targetType: 'QrSource',
    };
    await expect(
      qrRepository.removeSources({
        audits: [removalAudit],
        expectedVersions: { [source.administrationReference]: current.version },
        modifiedById: actorId,
        removedAt: new Date(),
        sourceReferences: [source.administrationReference],
      }),
    ).resolves.toBe('APPLIED');
    expect(await client.surveyResponse.count({ where: { qrSourceId: source.id } })).toBe(
      before.responses,
    );
    expect(
      await client.followUpCase.count({ where: { response: { qrSourceId: source.id } } }),
    ).toBe(before.cases);
    expect(await client.qrSourceBinding.count({ where: { qrSourceId: source.id } })).toBe(
      before.bindings,
    );
    expect(await client.auditEvent.count()).toBeGreaterThan(before.audits);
    await expect(
      qrRepository.findPublicManifest(sourcePublicReference, 'en'),
    ).resolves.toBeUndefined();
  });

  it('removes an archived survey from management while preserving historical responses and cases', async () => {
    const responsesBefore = await client.surveyResponse.count({
      where: { surveyVersion: { surveyTemplate: { administrationReference: surveyReference } } },
    });
    const casesBefore = await client.followUpCase.count({
      where: {
        response: {
          surveyVersion: { surveyTemplate: { administrationReference: surveyReference } },
        },
      },
    });
    const archived = await client.surveyTemplate.update({
      data: { archivedAt: new Date(), status: 'ARCHIVED', version: { increment: 1 } },
      where: { administrationReference: surveyReference },
    });
    const audit = (action: string, targetType: string): SurveyAuditInput => ({
      action,
      actorId,
      actorType: 'STAFF' as const,
      authenticationStrength: 'STEP_UP_VERIFIED' as const,
      correlationId: `correlation-${randomUUID()}`,
      eventId: randomUUID(),
      occurredAtUtc: new Date(),
      outcome: 'SUCCESS' as const,
      requestId: `request-${randomUUID()}`,
      safeMetadata: { state: 'REMOVED' },
      sourceChannel: 'API' as const,
      targetId: surveyReference,
      targetType,
    });
    await expect(
      surveyRepository.removeSurvey({
        audit: audit('SURVEY_PERMANENT_REMOVAL_COMPLETED', 'SurveyTemplate'),
        expectedVersion: archived.version,
        qrAudit: audit('QR_SOURCES_RETIRED_BY_SURVEY_REMOVAL', 'QrSource'),
        removedAt: new Date(),
        removedById: actorId,
        surveyReference,
      }),
    ).resolves.toBe('APPLIED');

    expect((await surveyRepository.listSurveys({ limit: 100 })).items).not.toContainEqual(
      expect.objectContaining({ reference: surveyReference }),
    );
    expect(
      await client.qrSource.findUniqueOrThrow({
        where: { publicReference: sourcePublicReference },
      }),
    ).toMatchObject({ status: 'RETIRED' });
    expect(
      await client.surveyResponse.count({
        where: { surveyVersion: { surveyTemplate: { administrationReference: surveyReference } } },
      }),
    ).toBe(responsesBefore);
    expect(
      await client.followUpCase.count({
        where: {
          response: {
            surveyVersion: { surveyTemplate: { administrationReference: surveyReference } },
          },
        },
      }),
    ).toBe(casesBefore);
    const current = await repository.listEvaluations({ limit: 100 }, [], true, true, 'en');
    expect(
      current.items.filter((item) => item.surveyMachineCode === surveyMachineCode),
    ).toHaveLength(0);
    const historical = await repository.listEvaluations({ limit: 100 }, [], true, true, 'en', true);
    expect(
      historical.items.filter((item) => item.surveyMachineCode === surveyMachineCode),
    ).toHaveLength(responsesBefore);
  });
});
