import type {
  PersistResponseInput,
  PersistResponseResult,
  ResponseRepository,
  ResponseSubmissionContext,
} from '@medar/types';

import type { Prisma, PrismaClient } from './generated/prisma/client';

const contextInclude = {
  conditionalPolicy: { include: { targetQuestion: { select: { code: true } } } },
  questions: {
    include: {
      options: { select: { code: true, id: true } },
      ratingConfiguration: {
        include: { labels: { select: { value: true }, distinct: ['value'] } },
      },
    },
  },
} satisfies Prisma.SurveyVersionInclude;

export class PrismaResponseRepository implements ResponseRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async findSubmissionContext(
    publicSourceReference: string,
  ): Promise<ResponseSubmissionContext | undefined> {
    const source = await this.client.qrSource.findFirst({
      select: {
        id: true,
        bindings: {
          select: { id: true, surveyVersion: { include: contextInclude } },
          where: { endedAt: null },
        },
      },
      where: { publicReference: publicSourceReference, status: 'ACTIVE' },
    });
    if (source?.bindings.length !== 1) return undefined;
    const binding = source.bindings[0];
    if (binding?.surveyVersion.status !== 'PUBLISHED') return undefined;
    const version = binding.surveyVersion;
    return {
      bindingId: binding.id,
      sourceId: source.id,
      surveyVersionId: version.id,
      surveyVersionReference: version.publicReference,
      questions: version.questions.map((question) => ({
        code: question.code,
        id: question.id,
        options: question.options,
        ratingValues: question.ratingConfiguration?.labels.map((label) => label.value) ?? [],
        required: question.required,
        type: question.type,
      })),
      ...(version.conditionalPolicy === null
        ? {}
        : {
            policy: {
              maximumCharacters: version.conditionalPolicy.maximumCharacters,
              minimumCharacters: version.conditionalPolicy.minimumCharacters,
              minimumWords: version.conditionalPolicy.minimumWords,
              targetQuestionCode: version.conditionalPolicy.targetQuestion.code,
              threshold: version.conditionalPolicy.threshold,
            },
          }),
    };
  }

  public async persistResponse(input: PersistResponseInput): Promise<PersistResponseResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const previous = await transaction.surveyResponse.findUnique({
            where: { idempotencyKeyHash: input.idempotencyKeyHash },
          });
          if (previous !== null)
            return previous.requestPayloadHash === input.requestPayloadHash
              ? {
                  outcome: 'REPLAY' as const,
                  publicReference: previous.publicReference,
                  receivedAt: previous.receivedAt,
                }
              : { outcome: 'IDEMPOTENCY_CONFLICT' as const };
          const source = await transaction.qrSource.findFirst({
            select: {
              id: true,
              bindings: {
                select: { id: true, surveyVersion: { include: contextInclude } },
                where: { endedAt: null },
              },
            },
            where: { publicReference: input.publicSourceReference, status: 'ACTIVE' },
          });
          if (source === null) return { outcome: 'UNAVAILABLE' as const };
          await transaction.$queryRaw`SELECT id FROM qr_source WHERE id = ${source.id}::uuid FOR UPDATE`;
          const current = await transaction.qrSource.findFirst({
            select: {
              id: true,
              bindings: {
                select: { id: true, surveyVersion: { include: contextInclude } },
                where: { endedAt: null },
              },
            },
            where: {
              id: source.id,
              publicReference: input.publicSourceReference,
              status: 'ACTIVE',
            },
          });
          if (current?.bindings.length !== 1) return { outcome: 'UNAVAILABLE' as const };
          const binding = current.bindings[0];
          if (binding?.surveyVersion.status !== 'PUBLISHED')
            return { outcome: 'UNAVAILABLE' as const };
          if (binding.surveyVersion.publicReference !== input.surveyVersionReference)
            return { outcome: 'STALE_VERSION' as const };
          const questions = new Map(
            binding.surveyVersion.questions.map((question) => [question.code, question]),
          );
          const created = await transaction.surveyResponse.create({
            data: {
              answers: {
                create: input.answers.map((answer) => {
                  const question = questions.get(answer.questionCode);
                  if (question === undefined) throw new Error('Validated question is unavailable.');
                  if (answer.type === 'RATING')
                    return {
                      answerType: answer.type,
                      questionId: question.id,
                      ratingValue: answer.ratingValue,
                    };
                  if (answer.type === 'FREE_TEXT')
                    return {
                      answerType: answer.type,
                      questionId: question.id,
                      textValue: answer.textValue,
                    };
                  const option = question.options.find((item) => item.code === answer.optionCode);
                  if (option === undefined) throw new Error('Validated option is unavailable.');
                  return {
                    answerType: answer.type,
                    questionId: question.id,
                    selectedOptionId: option.id,
                  };
                }),
              },
              idempotencyKeyHash: input.idempotencyKeyHash,
              locale: input.locale,
              publicReference: input.publicReference,
              qrSourceBindingId: binding.id,
              qrSourceId: current.id,
              receivedAt: input.receivedAt,
              requestPayloadHash: input.requestPayloadHash,
              surveyVersionId: binding.surveyVersion.id,
            },
          });
          return {
            outcome: 'CREATED' as const,
            publicReference: created.publicReference,
            receivedAt: created.receivedAt,
          };
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        const previous = await this.client.surveyResponse.findUnique({
          where: { idempotencyKeyHash: input.idempotencyKeyHash },
        });
        if (previous !== null)
          return previous.requestPayloadHash === input.requestPayloadHash
            ? {
                outcome: 'REPLAY',
                publicReference: previous.publicReference,
                receivedAt: previous.receivedAt,
              }
            : { outcome: 'IDEMPOTENCY_CONFLICT' };
      }
      throw error;
    }
  }
}
