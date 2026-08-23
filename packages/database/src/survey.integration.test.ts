import { randomUUID } from 'node:crypto';

import type { SurveyAuditInput, SurveyMutationResult, SurveyVersionContract } from '@medar/types';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPrismaClient } from './prisma-client';
import { PrismaSurveyRepository } from './survey.repository';

const integrationDatabaseUrl = process.env['INTEGRATION_DATABASE_URL'];
if (integrationDatabaseUrl === undefined || !/phase4|test/i.test(integrationDatabaseUrl)) {
  throw new Error('INTEGRATION_DATABASE_URL must identify an isolated Phase 4 test database.');
}

const client = createPrismaClient(integrationDatabaseUrl);
const repository = new PrismaSurveyRepository(client);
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
  targetType: 'SurveyVersion',
});

const completeDraft = (base: SurveyVersionContract): SurveyVersionContract => {
  const locales = ['tr', 'ar', 'en'] as const;
  const commentReference = randomUUID();
  const structuredReasonReference = randomUUID();
  const translations = locales.map((locale) => ({
    locale,
    lowRatingValidationMessage: `validation ${locale}`,
    thankYouMessage: `thank you ${locale}`,
    title: `title ${locale}`,
  }));
  const questionTranslations = locales.map((locale) => ({ locale, text: `question ${locale}` }));
  const ratings = Array.from({ length: 6 }, (_, index) => ({
    code: `rating_${String(index + 1)}`,
    displayOrder: index + 1,
    options: [],
    ratingConfiguration: {
      labels: locales.flatMap((locale) =>
        [1, 2, 3, 4, 5].map((value) => ({ label: `${String(value)} ${locale}`, locale, value })),
      ),
      maximum: 5 as const,
      minimum: 1 as const,
    },
    reference: randomUUID(),
    required: true,
    translations: questionTranslations,
    type: 'RATING' as const,
    version: 1,
  }));
  return {
    ...base,
    conditionalPolicy: {
      effect: 'REQUIRE_FREE_TEXT',
      maximumCharacters: 1000,
      minimumCharacters: 20,
      minimumWords: 4,
      operator: 'LESS_THAN_OR_EQUAL',
      structuredReasonQuestionReference: structuredReasonReference,
      targetQuestionReference: commentReference,
      threshold: 3,
      triggerScope: 'ANY_RATING',
      version: 1,
    },
    questions: [
      ...ratings,
      {
        code: 'dissatisfaction_reason',
        displayOrder: 7,
        options: [
          {
            code: 'other',
            displayOrder: 1,
            isOther: true,
            reference: randomUUID(),
            translations: locales.map((locale) => ({ label: `other ${locale}`, locale })),
          },
        ],
        reference: structuredReasonReference,
        required: false,
        translations: questionTranslations,
        type: 'SINGLE_CHOICE',
        version: 1,
      },
      {
        code: 'low_rating_comment',
        displayOrder: 8,
        options: [],
        reference: commentReference,
        required: false,
        translations: questionTranslations,
        type: 'FREE_TEXT',
        version: 1,
      },
    ],
    translations,
  };
};

describe('PostgreSQL Phase 4A survey persistence', () => {
  beforeAll(async () => {
    await client.$connect();
    actorId = randomUUID();
    await client.internalUser.create({ data: { id: actorId } });
  });

  afterAll(async () => client.$disconnect());

  it('applies the additive Phase 4A migration', async () => {
    const migrations = await client.$queryRaw<readonly { migration_name: string }[]>`
      SELECT migration_name FROM "_prisma_migrations"
      WHERE migration_name = '20260804120000_phase_4a_survey_domain' AND finished_at IS NOT NULL
    `;
    expect(migrations).toHaveLength(1);
  });

  it('creates one initial draft, enforces machine-code uniqueness, and paginates safely', async () => {
    const surveyReference = randomUUID();
    const draftReference = randomUUID();
    const machineCode = `survey_${randomUUID().replaceAll('-', '')}`;
    await expect(
      repository.createSurvey({
        audit: audit('SURVEY_CREATED', surveyReference),
        category: 'DOCTORS',
        createdAt: new Date(),
        createdById: actorId,
        draftReference,
        machineCode,
        purpose: 'ROOM_EXPERIENCE',
        surveyReference,
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.createSurvey({
        audit: audit('SURVEY_CREATED', randomUUID()),
        category: 'NURSING',
        createdAt: new Date(),
        createdById: actorId,
        draftReference: randomUUID(),
        machineCode,
        purpose: 'GENERAL',
        surveyReference: randomUUID(),
      }),
    ).resolves.toBe('DUPLICATE');
    const page = await repository.listSurveys({ limit: 1 });
    expect(page.items).toHaveLength(1);
    await expect(repository.findSurvey(surveyReference)).resolves.toMatchObject({
      purpose: 'ROOM_EXPERIENCE',
    });
    expect(JSON.stringify(page)).not.toMatch(/createdById|internalUserId|email|token/iu);
  });

  it('persists deterministic content, rejects stale writes, publishes atomically, and enforces DB immutability', async () => {
    const surveyReference = randomUUID();
    const draftReference = randomUUID();
    await repository.createSurvey({
      audit: audit('SURVEY_CREATED', surveyReference),
      category: 'NURSING',
      createdAt: new Date(),
      createdById: actorId,
      draftReference,
      machineCode: `survey_${randomUUID().replaceAll('-', '')}`,
      purpose: 'GENERAL',
      surveyReference,
    });
    const empty = await repository.findVersion(draftReference);
    if (empty === undefined) throw new Error('Expected initial draft.');
    const draft = completeDraft(empty);
    await expect(
      repository.saveDraft({
        audit: audit('SURVEY_QUESTIONS_REORDERED', draftReference),
        draft,
        expectedVersion: 1,
        savedAt: new Date(),
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.saveDraft({
        audit: audit('SURVEY_ADMIN_CONFLICT_REJECTED', draftReference),
        draft,
        expectedVersion: 1,
        savedAt: new Date(),
      }),
    ).resolves.toBe('CONFLICT');
    await expect(
      repository.publishDraft({
        audit: audit('SURVEY_PUBLISHED', draftReference),
        contentHash: 'a'.repeat(64),
        expectedVersion: 2,
        publishedAt: new Date(),
        publishedById: actorId,
        versionReference: draftReference,
      }),
    ).resolves.toBe('APPLIED');
    const published = await repository.findVersion(draftReference);
    expect(published?.status).toBe('PUBLISHED');
    expect(published?.conditionalPolicy?.structuredReasonQuestionReference).toBe(
      draft.conditionalPolicy?.structuredReasonQuestionReference,
    );
    expect(published?.questions.map((question) => question.displayOrder)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    const firstPublishedQuestion = published?.questions[0];
    expect(firstPublishedQuestion).toBeDefined();
    if (firstPublishedQuestion === undefined)
      throw new Error('Published question fixture missing.');
    await expect(
      client.surveyQuestion.update({
        data: { code: 'tampered_question' },
        where: { administrationReference: firstPublishedQuestion.reference },
      }),
    ).rejects.toThrow(/immutable/iu);
    const clonedDraftReference = randomUUID();
    await expect(
      repository.createDraftFromPublished({
        audit: audit('SURVEY_DRAFT_CREATED', surveyReference),
        createdAt: new Date(),
        createdById: actorId,
        draftReference: clonedDraftReference,
        expectedSurveyVersion: 2,
        sourceVersionReference: draftReference,
        surveyReference,
      }),
    ).resolves.toBe('APPLIED');
    const clonedDraft = await repository.findVersion(clonedDraftReference);
    expect(clonedDraft?.conditionalPolicy?.structuredReasonQuestionReference).toBe(
      clonedDraft?.questions.find((question) => question.type === 'SINGLE_CHOICE')?.reference,
    );
    expect(clonedDraft?.questions.map((question) => question.code)).toEqual(
      published?.questions.map((question) => question.code),
    );
    expect(clonedDraft?.questions.map((question) => question.reference)).not.toEqual(
      published?.questions.map((question) => question.reference),
    );
    expect(
      await client.auditOutboxEvent.count({
        where: { auditEvent: { action: { in: ['SURVEY_CREATED', 'SURVEY_PUBLISHED'] } } },
      }),
    ).toBeGreaterThanOrEqual(2);
  });

  it('serializes draft creation so version numbers and the one-draft invariant cannot race', async () => {
    const surveyReference = randomUUID();
    const initialReference = randomUUID();
    await repository.createSurvey({
      audit: audit('SURVEY_CREATED', surveyReference),
      category: 'SERVICE',
      createdAt: new Date(),
      createdById: actorId,
      draftReference: initialReference,
      machineCode: `survey_${randomUUID().replaceAll('-', '')}`,
      purpose: 'GENERAL',
      surveyReference,
    });
    await repository.publishDraft({
      audit: audit('SURVEY_PUBLISHED', initialReference),
      contentHash: 'b'.repeat(64),
      expectedVersion: 1,
      publishedAt: new Date(),
      publishedById: actorId,
      versionReference: initialReference,
    });
    const create = (draftReference: string): Promise<SurveyMutationResult> =>
      repository.createDraftFromPublished({
        audit: audit('SURVEY_DRAFT_CREATED', surveyReference),
        createdAt: new Date(),
        createdById: actorId,
        draftReference,
        expectedSurveyVersion: 2,
        sourceVersionReference: initialReference,
        surveyReference,
      });
    const results = await Promise.all([create(randomUUID()), create(randomUUID())]);
    expect(results.filter((result) => result === 'APPLIED')).toHaveLength(1);
    const versions = await client.surveyVersion.findMany({
      where: { surveyTemplate: { administrationReference: surveyReference } },
    });
    expect(versions.filter((version) => version.status === 'DRAFT')).toHaveLength(1);
    expect(new Set(versions.map((version) => version.versionNumber)).size).toBe(versions.length);
  });

  it('corrects only template purpose and records the required audit atomically', async () => {
    const surveyReference = randomUUID();
    const draftReference = randomUUID();
    await repository.createSurvey({
      audit: audit('SURVEY_CREATED', surveyReference),
      category: 'SERVICE',
      createdAt: new Date(),
      createdById: actorId,
      draftReference,
      machineCode: `survey_${randomUUID().replaceAll('-', '')}`,
      purpose: 'GENERAL',
      surveyReference,
    });
    const before = await client.surveyVersion.findUniqueOrThrow({
      where: { administrationReference: draftReference },
    });
    const correctionAudit = {
      ...audit('SURVEY_PURPOSE_CORRECTED', surveyReference),
      safeMetadata: {
        administrativeReason: 'Owner-approved classification repair',
        newPurpose: 'ROOM_EXPERIENCE',
        oldPurpose: 'GENERAL',
        state: 'APPLIED',
      },
    } satisfies SurveyAuditInput;
    await expect(
      repository.correctSurveyPurpose({
        audit: correctionAudit,
        expectedVersion: 1,
        purpose: 'ROOM_EXPERIENCE',
        surveyReference,
      }),
    ).resolves.toBe('APPLIED');
    await expect(
      repository.correctSurveyPurpose({
        audit: correctionAudit,
        expectedVersion: 2,
        purpose: 'ROOM_EXPERIENCE',
        surveyReference,
      }),
    ).resolves.toBe('ALREADY_SET');
    const after = await client.surveyVersion.findUniqueOrThrow({
      where: { administrationReference: draftReference },
    });
    expect(after).toEqual(before);
    await expect(repository.findSurvey(surveyReference)).resolves.toMatchObject({
      category: 'SERVICE',
      purpose: 'ROOM_EXPERIENCE',
      version: 2,
    });
    await expect(
      client.auditEvent.count({
        where: { action: 'SURVEY_PURPOSE_CORRECTED', targetId: surveyReference },
      }),
    ).resolves.toBe(1);
  });

  it('rolls back survey creation when audit persistence fails', async () => {
    const eventId = randomUUID();
    await client.auditEvent.create({
      data: {
        action: 'EXISTING',
        actorType: 'STAFF',
        authenticationStrength: 'MFA',
        correlationId: `correlation-${randomUUID()}`,
        id: eventId,
        occurredAtUtc: new Date(),
        outcome: 'SUCCESS',
        requestId: `request-${randomUUID()}`,
        safeMetadata: { state: 'EXISTING' },
        schemaVersion: 1,
        sourceChannel: 'API',
        targetType: 'SurveyTemplate',
      },
    });
    const surveyReference = randomUUID();
    await expect(
      repository.createSurvey({
        audit: audit('SURVEY_CREATED', surveyReference, eventId),
        category: 'DEPARTMENT',
        createdAt: new Date(),
        createdById: actorId,
        draftReference: randomUUID(),
        machineCode: `survey_${randomUUID().replaceAll('-', '')}`,
        purpose: 'GENERAL',
        surveyReference,
      }),
    ).rejects.toThrow();
    expect(
      await client.surveyTemplate.count({ where: { administrationReference: surveyReference } }),
    ).toBe(0);
  });
});
