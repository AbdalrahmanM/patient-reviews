import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPrismaClient } from './prisma-client';
import { PrismaResponseRepository } from './response.repository';

const databaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (databaseUrl === undefined || !/phase4|phase5|test/i.test(databaseUrl))
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated test database.');
const client = createPrismaClient(databaseUrl);
const repository = new PrismaResponseRepository(client);
let sourcePublicReference: string;
let versionPublicReference: string;

describe('PostgreSQL Phase 5A response persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    const actor = await client.internalUser.create({ data: {} });
    const template = await client.surveyTemplate.create({
      data: {
        category: 'SERVICE',
        createdById: actor.id,
        machineCode: `response_${randomUUID().replaceAll('-', '')}`,
      },
    });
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
  });
  it('atomically persists typed answers with exact attribution and replays safely', async () => {
    const context = await repository.findSubmissionContext(sourcePublicReference);
    expect(context).toBeDefined();
    const question = context?.questions.find((item) => item.code === 'choice');
    const option = question?.options[0];
    expect(option).toBeDefined();
    const input = {
      answers: [
        { questionCode: 'rating', ratingValue: 5, type: 'RATING' as const },
        { optionCode: 'yes', questionCode: 'choice', type: 'SINGLE_CHOICE' as const },
      ],
      idempotencyKeyHash: randomUUID().replaceAll('-', '').repeat(2),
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
      include: { answers: true, qrSourceBinding: true },
      where: { publicReference: input.publicReference },
    });
    expect(stored.answers).toHaveLength(2);
    expect(stored.surveyVersionId).toBe(stored.qrSourceBinding.surveyVersionId);
    await expect(
      repository.persistResponse({
        ...input,
        requestPayloadHash: randomUUID().replaceAll('-', '').repeat(2),
      }),
    ).resolves.toEqual({ outcome: 'IDEMPOTENCY_CONFLICT' });
    const concurrentInput = {
      ...input,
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
  });
});
