import { randomUUID } from 'node:crypto';

import { assertSafeAuthorizationAuditMetadata } from '@medar/security';
import type {
  CreateSurveyDraftPersistenceInput,
  CreateSurveyPersistenceInput,
  CorrectSurveyPurposePersistenceInput,
  ArchiveSurveyPersistenceInput,
  PublishSurveyDraftPersistenceInput,
  RemoveSurveyPersistenceInput,
  SaveSurveyDraftPersistenceInput,
  SurveyAuditInput,
  SurveyDetailContract,
  SurveyMutationResult,
  SurveyPageContract,
  SurveyPageQuery,
  SurveyRepository,
  SurveySummaryContract,
  SurveyVersionContract,
} from '@medar/types';

import { appendAuditEvent } from './authorization.repository';
import { type Prisma, type PrismaClient } from './generated/prisma/client';

const versionInclude = {
  conditionalPolicy: { include: { structuredReasonQuestion: true, targetQuestion: true } },
  questions: {
    include: {
      options: { include: { translations: true }, orderBy: { displayOrder: 'asc' as const } },
      ratingConfiguration: { include: { labels: true } },
      translations: true,
    },
    orderBy: { displayOrder: 'asc' as const },
  },
  sourceVersion: { select: { administrationReference: true } },
  surveyTemplate: { select: { administrationReference: true } },
  translations: true,
} satisfies Prisma.SurveyVersionInclude;

type VersionRow = Prisma.SurveyVersionGetPayload<{ include: typeof versionInclude }>;

const isPrismaCode = (error: unknown, code: string): boolean =>
  error instanceof Error && 'code' in error && error.code === code;

class SurveyAuditPersistenceError extends Error {
  public constructor(cause: unknown) {
    super('Required survey audit persistence failed.', { cause });
    this.name = 'SurveyAuditPersistenceError';
  }
}

const toVersion = (row: VersionRow): SurveyVersionContract => ({
  ...(row.conditionalPolicy === null
    ? {}
    : {
        conditionalPolicy: {
          effect: row.conditionalPolicy.effect,
          maximumCharacters: row.conditionalPolicy.maximumCharacters as 1000,
          minimumCharacters: row.conditionalPolicy.minimumCharacters as 20,
          minimumWords: row.conditionalPolicy.minimumWords as 4,
          operator: row.conditionalPolicy.operator,
          targetQuestionReference: row.conditionalPolicy.targetQuestion.administrationReference,
          ...(row.conditionalPolicy.structuredReasonQuestion === null
            ? {}
            : {
                structuredReasonQuestionReference:
                  row.conditionalPolicy.structuredReasonQuestion.administrationReference,
              }),
          threshold: row.conditionalPolicy.threshold,
          triggerScope: row.conditionalPolicy.triggerScope,
          version: row.conditionalPolicy.version,
        },
      }),
  ...(row.contentHash === null ? {} : { contentHash: row.contentHash }),
  createdAt: row.createdAt,
  ...(row.publishedAt === null ? {} : { publishedAt: row.publishedAt }),
  questions: row.questions.map((question) => ({
    code: question.code,
    displayOrder: question.displayOrder,
    options: question.options.map((option) => ({
      code: option.code,
      displayOrder: option.displayOrder,
      isOther: option.isOther,
      reference: option.administrationReference,
      translations: option.translations.map((translation) => ({
        label: translation.label,
        locale: translation.locale,
      })),
    })),
    ...(question.ratingConfiguration === null
      ? {}
      : {
          ratingConfiguration: {
            labels: question.ratingConfiguration.labels.map((label) => ({
              label: label.label,
              locale: label.locale,
              value: label.value,
            })),
            maximum: question.ratingConfiguration.maximum as 5,
            minimum: question.ratingConfiguration.minimum as 1,
          },
        }),
    reference: question.administrationReference,
    required: question.required,
    translations: question.translations.map((translation) => ({
      ...(translation.helpText === null ? {} : { helpText: translation.helpText }),
      locale: translation.locale,
      text: translation.text,
    })),
    type: question.type,
    version: question.version,
  })),
  reference: row.administrationReference,
  ...(row.sourceVersion === null
    ? {}
    : { sourceVersionReference: row.sourceVersion.administrationReference }),
  status: row.status,
  surveyReference: row.surveyTemplate.administrationReference,
  translations: row.translations.map((translation) => ({
    ...(translation.completionInstructions === null
      ? {}
      : { completionInstructions: translation.completionInstructions }),
    ...(translation.description === null ? {} : { description: translation.description }),
    ...(translation.introductoryText === null
      ? {}
      : { introductoryText: translation.introductoryText }),
    locale: translation.locale,
    lowRatingValidationMessage: translation.lowRatingValidationMessage,
    thankYouMessage: translation.thankYouMessage,
    title: translation.title,
  })),
  updatedAt: row.updatedAt,
  version: row.version,
  versionNumber: row.versionNumber,
  ...(row.withdrawnAt === null ? {} : { withdrawnAt: row.withdrawnAt }),
});

const cloneVersionContent = (
  source: SurveyVersionContract,
  draftReference: string,
  surveyReference: string,
  versionNumber: number,
): SurveyVersionContract => {
  const questionReferences = new Map<string, string>();
  const questions = source.questions.map((question) => {
    const reference = randomUUID();
    questionReferences.set(question.reference, reference);
    return {
      ...question,
      options: question.options.map((option) => ({ ...option, reference: randomUUID() })),
      reference,
      version: 1,
    };
  });
  const targetQuestionReference =
    source.conditionalPolicy === undefined
      ? undefined
      : questionReferences.get(source.conditionalPolicy.targetQuestionReference);
  const structuredReasonQuestionReference =
    source.conditionalPolicy?.structuredReasonQuestionReference === undefined
      ? undefined
      : questionReferences.get(source.conditionalPolicy.structuredReasonQuestionReference);
  return {
    createdAt: source.createdAt,
    questions,
    reference: draftReference,
    status: 'DRAFT',
    surveyReference,
    translations: source.translations,
    updatedAt: source.updatedAt,
    version: 1,
    versionNumber,
    ...(source.conditionalPolicy === undefined || targetQuestionReference === undefined
      ? {}
      : {
          conditionalPolicy: {
            ...source.conditionalPolicy,
            targetQuestionReference,
            ...(structuredReasonQuestionReference === undefined
              ? {}
              : { structuredReasonQuestionReference }),
            version: 1,
          },
        }),
  };
};

const toSummary = (row: {
  readonly administrationReference: string;
  readonly category: SurveySummaryContract['category'];
  readonly createdAt: Date;
  readonly machineCode: string;
  readonly purpose: SurveySummaryContract['purpose'];
  readonly status: SurveySummaryContract['status'];
  readonly updatedAt: Date;
  readonly version: number;
  readonly versions: readonly {
    readonly administrationReference: string;
    readonly status: 'DRAFT' | 'PUBLISHED' | 'WITHDRAWN';
  }[];
}): SurveySummaryContract => {
  const draft = row.versions.find((version) => version.status === 'DRAFT');
  const published = row.versions.find((version) => version.status === 'PUBLISHED');
  return {
    category: row.category,
    createdAt: row.createdAt,
    ...(draft === undefined ? {} : { draftVersionReference: draft.administrationReference }),
    ...(published === undefined
      ? {}
      : { latestPublishedVersionReference: published.administrationReference }),
    machineCode: row.machineCode,
    purpose: row.purpose,
    reference: row.administrationReference,
    status: row.status,
    updatedAt: row.updatedAt,
    version: row.version,
  };
};

const appendSurveyAudit = async (
  transaction: Prisma.TransactionClient,
  input: SurveyAuditInput,
): Promise<void> => {
  assertSafeAuthorizationAuditMetadata(input.safeMetadata);
  await appendAuditEvent(transaction, input);
};

const appendRequiredSurveyAudit = async (
  transaction: Prisma.TransactionClient,
  input: SurveyAuditInput,
): Promise<void> => {
  try {
    await appendSurveyAudit(transaction, input);
  } catch (error: unknown) {
    throw new SurveyAuditPersistenceError(error);
  }
};

const lockSurvey = async (
  transaction: Prisma.TransactionClient,
  surveyId: string,
): Promise<void> => {
  await transaction.$queryRaw<readonly { acquired: number }[]>`
    SELECT 1::integer AS acquired
    FROM (SELECT pg_advisory_xact_lock(hashtextextended(${surveyId}, 0))) AS survey_lock
  `;
};

const createContent = async (
  transaction: Prisma.TransactionClient,
  versionId: string,
  draft: SurveyVersionContract,
): Promise<void> => {
  if (draft.translations.length > 0) {
    await transaction.surveyTranslation.createMany({
      data: draft.translations.map((translation) => ({
        completionInstructions: translation.completionInstructions ?? null,
        description: translation.description ?? null,
        introductoryText: translation.introductoryText ?? null,
        locale: translation.locale,
        lowRatingValidationMessage: translation.lowRatingValidationMessage,
        surveyVersionId: versionId,
        thankYouMessage: translation.thankYouMessage,
        title: translation.title,
      })),
    });
  }
  const questionIds = new Map<string, string>();
  for (const question of draft.questions) {
    const questionId = randomUUID();
    questionIds.set(question.reference, questionId);
    await transaction.surveyQuestion.create({
      data: {
        administrationReference: question.reference,
        code: question.code,
        displayOrder: question.displayOrder,
        id: questionId,
        required: question.required,
        surveyVersionId: versionId,
        translations: {
          create: question.translations.map((translation) => ({
            helpText: translation.helpText ?? null,
            locale: translation.locale,
            text: translation.text,
          })),
        },
        type: question.type,
        version: question.version,
      },
    });
    if (question.ratingConfiguration !== undefined) {
      await transaction.ratingConfiguration.create({
        data: {
          labels: { create: question.ratingConfiguration.labels.map((label) => ({ ...label })) },
          maximum: question.ratingConfiguration.maximum,
          minimum: question.ratingConfiguration.minimum,
          questionId,
        },
      });
    }
    for (const option of question.options) {
      await transaction.questionOption.create({
        data: {
          administrationReference: option.reference,
          code: option.code,
          displayOrder: option.displayOrder,
          isOther: option.isOther,
          questionId,
          translations: { create: option.translations.map((translation) => ({ ...translation })) },
        },
      });
    }
  }
  if (draft.conditionalPolicy !== undefined) {
    const targetQuestionId = questionIds.get(draft.conditionalPolicy.targetQuestionReference);
    if (targetQuestionId === undefined) throw new Error('Conditional policy target is missing.');
    const structuredReasonQuestionId =
      draft.conditionalPolicy.structuredReasonQuestionReference === undefined
        ? undefined
        : questionIds.get(draft.conditionalPolicy.structuredReasonQuestionReference);
    if (
      draft.conditionalPolicy.structuredReasonQuestionReference !== undefined &&
      structuredReasonQuestionId === undefined
    )
      throw new Error('Structured reason question is missing.');
    await transaction.surveyConditionalPolicy.create({
      data: {
        effect: draft.conditionalPolicy.effect,
        maximumCharacters: draft.conditionalPolicy.maximumCharacters,
        minimumCharacters: draft.conditionalPolicy.minimumCharacters,
        minimumWords: draft.conditionalPolicy.minimumWords,
        operator: draft.conditionalPolicy.operator,
        surveyVersionId: versionId,
        structuredReasonQuestionId: structuredReasonQuestionId ?? null,
        targetQuestionId,
        threshold: draft.conditionalPolicy.threshold,
        triggerScope: draft.conditionalPolicy.triggerScope,
        version: draft.conditionalPolicy.version,
      },
    });
  }
};

const deleteContent = async (
  transaction: Prisma.TransactionClient,
  versionId: string,
): Promise<void> => {
  const questions = await transaction.surveyQuestion.findMany({
    select: { id: true },
    where: { surveyVersionId: versionId },
  });
  const questionIds = questions.map((question) => question.id);
  const configurations = await transaction.ratingConfiguration.findMany({
    select: { id: true },
    where: { questionId: { in: questionIds } },
  });
  const options = await transaction.questionOption.findMany({
    select: { id: true },
    where: { questionId: { in: questionIds } },
  });
  await transaction.surveyConditionalPolicy.deleteMany({ where: { surveyVersionId: versionId } });
  await transaction.ratingLabel.deleteMany({
    where: { ratingConfigurationId: { in: configurations.map((item) => item.id) } },
  });
  await transaction.ratingConfiguration.deleteMany({ where: { questionId: { in: questionIds } } });
  await transaction.optionTranslation.deleteMany({
    where: { optionId: { in: options.map((item) => item.id) } },
  });
  await transaction.questionOption.deleteMany({ where: { questionId: { in: questionIds } } });
  await transaction.questionTranslation.deleteMany({ where: { questionId: { in: questionIds } } });
  await transaction.surveyQuestion.deleteMany({ where: { surveyVersionId: versionId } });
  await transaction.surveyTranslation.deleteMany({ where: { surveyVersionId: versionId } });
};

export class PrismaSurveyRepository implements SurveyRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async appendSurveyAudit(input: SurveyAuditInput): Promise<void> {
    await this.client.$transaction(async (transaction) => appendSurveyAudit(transaction, input));
  }

  public async correctSurveyPurpose(
    input: CorrectSurveyPurposePersistenceInput,
  ): Promise<SurveyMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const survey = await transaction.surveyTemplate.findUnique({
            where: { administrationReference: input.surveyReference },
          });
          if (survey === null) return 'NOT_FOUND';
          if (survey.removedAt !== null) return 'NOT_FOUND';
          await lockSurvey(transaction, survey.id);
          const lockedSurvey = await transaction.surveyTemplate.findUniqueOrThrow({
            where: { id: survey.id },
          });
          if (lockedSurvey.removedAt !== null) return 'NOT_FOUND';
          if (lockedSurvey.version !== input.expectedVersion) return 'CONFLICT';
          if (lockedSurvey.purpose === input.purpose) return 'ALREADY_SET';
          const activeBindings = await transaction.qrSourceBinding.findMany({
            select: { governedContext: { select: { type: true } } },
            where: {
              endedAt: null,
              surveyVersion: { surveyTemplateId: lockedSurvey.id },
            },
          });
          if (
            (input.purpose === 'GENERAL' &&
              activeBindings.some((binding) => binding.governedContext?.type === 'ROOM')) ||
            (input.purpose === 'ROOM_EXPERIENCE' &&
              activeBindings.some((binding) => binding.governedContext?.type !== 'ROOM'))
          ) {
            return 'INVALID_STATE';
          }
          await transaction.surveyTemplate.update({
            data: {
              purpose: input.purpose,
              updatedAt: input.audit.occurredAtUtc,
              version: { increment: 1 },
            },
            where: { id: lockedSurvey.id },
          });
          await appendRequiredSurveyAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async archiveSurvey(input: ArchiveSurveyPersistenceInput): Promise<SurveyMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const survey = await transaction.surveyTemplate.findUnique({
            where: { administrationReference: input.surveyReference },
          });
          if (survey === null) return 'NOT_FOUND';
          await lockSurvey(transaction, survey.id);
          const current = await transaction.surveyTemplate.findUniqueOrThrow({
            where: { id: survey.id },
          });
          if (current.status !== 'ACTIVE') return 'INVALID_STATE';
          if (current.version !== input.expectedVersion) return 'CONFLICT';
          await transaction.surveyTemplate.update({
            data: {
              archivedAt: input.archivedAt,
              status: 'ARCHIVED',
              updatedAt: input.archivedAt,
              version: { increment: 1 },
            },
            where: { id: current.id },
          });
          await appendRequiredSurveyAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async removeSurvey(input: RemoveSurveyPersistenceInput): Promise<SurveyMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const survey = await transaction.surveyTemplate.findUnique({
            where: { administrationReference: input.surveyReference },
          });
          if (survey === null) return 'NOT_FOUND';
          await lockSurvey(transaction, survey.id);
          const current = await transaction.surveyTemplate.findUniqueOrThrow({
            where: { id: survey.id },
          });
          if (current.status !== 'ARCHIVED' || current.removedAt !== null) return 'INVALID_STATE';
          if (current.version !== input.expectedVersion) return 'CONFLICT';
          const sources = await transaction.qrSource.findMany({
            select: { id: true },
            where: { bindings: { some: { surveyVersion: { surveyTemplateId: current.id } } } },
          });
          const sourceIds = sources.map((source) => source.id);
          if (sourceIds.length > 0) {
            await transaction.qrSourceBinding.updateMany({
              data: { endedAt: input.removedAt },
              where: { endedAt: null, qrSourceId: { in: sourceIds } },
            });
            await transaction.qrSource.updateMany({
              data: {
                lifecycleReason: 'SURVEY_UNAVAILABLE',
                lastModifiedById: input.removedById,
                retiredAt: input.removedAt,
                status: 'RETIRED',
                updatedAt: input.removedAt,
                version: { increment: 1 },
              },
              where: { id: { in: sourceIds }, status: { not: 'RETIRED' } },
            });
          }
          await transaction.surveyTemplate.update({
            data: {
              removedAt: input.removedAt,
              updatedAt: input.removedAt,
              version: { increment: 1 },
            },
            where: { id: current.id },
          });
          await appendRequiredSurveyAudit(transaction, {
            ...input.qrAudit,
            safeMetadata: { affectedQrSourceCount: sourceIds.length, state: 'RETIRED' },
          });
          await appendRequiredSurveyAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async listSurveys(query: SurveyPageQuery): Promise<SurveyPageContract> {
    const rows = await this.client.surveyTemplate.findMany({
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          select: { administrationReference: true, status: true },
        },
      },
      orderBy: { administrationReference: 'asc' },
      take: query.limit + 1,
      where: {
        removedAt: null,
        ...(query.category === undefined ? {} : { category: query.category }),
        ...(query.cursor === undefined ? {} : { administrationReference: { gt: query.cursor } }),
        ...(query.status === undefined ? {} : { status: query.status }),
      },
    });
    const hasNext = rows.length > query.limit;
    const items = rows.slice(0, query.limit).map(toSummary);
    const last = items.at(-1);
    return {
      items,
      ...(hasNext && last !== undefined ? { nextCursor: last.reference } : {}),
    };
  }

  public async findSurvey(reference: string): Promise<SurveyDetailContract | undefined> {
    const row = await this.client.surveyTemplate.findUnique({
      include: { versions: { orderBy: { versionNumber: 'desc' } } },
      where: { administrationReference: reference, removedAt: null },
    });
    if (row === null) return undefined;
    return {
      ...toSummary(row),
      versions: row.versions.map((version) => ({
        createdAt: version.createdAt,
        ...(version.publishedAt === null ? {} : { publishedAt: version.publishedAt }),
        reference: version.administrationReference,
        status: version.status,
        updatedAt: version.updatedAt,
        version: version.version,
        versionNumber: version.versionNumber,
      })),
    };
  }

  public async findVersion(reference: string): Promise<SurveyVersionContract | undefined> {
    const row = await this.client.surveyVersion.findUnique({
      include: versionInclude,
      where: { administrationReference: reference },
    });
    return row === null ? undefined : toVersion(row);
  }

  public async createSurvey(input: CreateSurveyPersistenceInput): Promise<SurveyMutationResult> {
    try {
      await this.client.$transaction(async (transaction) => {
        await transaction.surveyTemplate.create({
          data: {
            administrationReference: input.surveyReference,
            category: input.category,
            createdAt: input.createdAt,
            createdById: input.createdById,
            machineCode: input.machineCode,
            purpose: input.purpose,
            updatedAt: input.createdAt,
            versions: {
              create: {
                administrationReference: input.draftReference,
                createdAt: input.createdAt,
                createdById: input.createdById,
                updatedAt: input.createdAt,
                versionNumber: 1,
              },
            },
          },
        });
        await appendRequiredSurveyAudit(transaction, input.audit);
      });
      return 'APPLIED';
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async createDraftFromPublished(
    input: CreateSurveyDraftPersistenceInput,
  ): Promise<SurveyMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const survey = await transaction.surveyTemplate.findUnique({
            where: { administrationReference: input.surveyReference },
          });
          if (survey === null) return 'NOT_FOUND';
          await lockSurvey(transaction, survey.id);
          const lockedSurvey = await transaction.surveyTemplate.findUniqueOrThrow({
            where: { id: survey.id },
          });
          if (lockedSurvey.version !== input.expectedSurveyVersion) return 'CONFLICT';
          const existingDraft = await transaction.surveyVersion.count({
            where: { status: 'DRAFT', surveyTemplateId: survey.id },
          });
          if (existingDraft > 0) return 'DUPLICATE';
          const source = await transaction.surveyVersion.findFirst({
            include: versionInclude,
            where: {
              administrationReference: input.sourceVersionReference,
              status: 'PUBLISHED',
              surveyTemplateId: survey.id,
            },
          });
          if (source === null) return 'NOT_FOUND';
          const latest = await transaction.surveyVersion.aggregate({
            _max: { versionNumber: true },
            where: { surveyTemplateId: survey.id },
          });
          const versionId = randomUUID();
          await transaction.surveyVersion.create({
            data: {
              administrationReference: input.draftReference,
              createdAt: input.createdAt,
              createdById: input.createdById,
              id: versionId,
              sourceVersionId: source.id,
              surveyTemplateId: survey.id,
              updatedAt: input.createdAt,
              versionNumber: (latest._max.versionNumber ?? 0) + 1,
            },
          });
          const versionNumber = (latest._max.versionNumber ?? 0) + 1;
          await createContent(
            transaction,
            versionId,
            cloneVersionContent(
              toVersion(source),
              input.draftReference,
              input.surveyReference,
              versionNumber,
            ),
          );
          await transaction.surveyTemplate.update({
            data: { version: { increment: 1 } },
            where: { id: survey.id },
          });
          await appendRequiredSurveyAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async saveDraft(input: SaveSurveyDraftPersistenceInput): Promise<SurveyMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const version = await transaction.surveyVersion.findUnique({
            where: { administrationReference: input.draft.reference },
          });
          if (version === null) return 'NOT_FOUND';
          await lockSurvey(transaction, version.surveyTemplateId);
          const current = await transaction.surveyVersion.findUniqueOrThrow({
            where: { id: version.id },
          });
          if (current.status !== 'DRAFT') return 'INVALID_STATE';
          if (current.version !== input.expectedVersion) return 'CONFLICT';
          await deleteContent(transaction, current.id);
          await createContent(transaction, current.id, input.draft);
          await transaction.surveyVersion.update({
            data: { updatedAt: input.savedAt, version: { increment: 1 } },
            where: { id: current.id },
          });
          await appendRequiredSurveyAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async publishDraft(
    input: PublishSurveyDraftPersistenceInput,
  ): Promise<SurveyMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const version = await transaction.surveyVersion.findUnique({
            where: { administrationReference: input.versionReference },
          });
          if (version === null) return 'NOT_FOUND';
          await lockSurvey(transaction, version.surveyTemplateId);
          const current = await transaction.surveyVersion.findUniqueOrThrow({
            where: { id: version.id },
          });
          if (current.status !== 'DRAFT') return 'INVALID_STATE';
          if (current.version !== input.expectedVersion) return 'CONFLICT';
          await transaction.surveyVersion.updateMany({
            data: {
              status: 'WITHDRAWN',
              updatedAt: input.publishedAt,
              version: { increment: 1 },
              withdrawnAt: input.publishedAt,
            },
            where: { status: 'PUBLISHED', surveyTemplateId: current.surveyTemplateId },
          });
          await transaction.surveyVersion.update({
            data: {
              contentHash: input.contentHash,
              publicationNote: input.note ?? null,
              publishedAt: input.publishedAt,
              publishedById: input.publishedById,
              status: 'PUBLISHED',
              updatedAt: input.publishedAt,
              version: { increment: 1 },
            },
            where: { id: current.id },
          });
          await transaction.surveyPublicationRecord.create({
            data: {
              action: 'PUBLISHED',
              actorId: input.publishedById,
              contentHash: input.contentHash,
              correlationId: input.audit.correlationId,
              note: input.note ?? null,
              occurredAtUtc: input.publishedAt,
              surveyVersionId: current.id,
            },
          });
          await transaction.surveyTemplate.update({
            data: { version: { increment: 1 } },
            where: { id: current.surveyTemplateId },
          });
          await appendRequiredSurveyAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      if (isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }
}
