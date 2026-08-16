import type {
  PersistResponseInput,
  PersistResponseResult,
  PublicSubmissionAvailability,
  ResponseRepository,
  ResponseSubmissionContext,
  EvaluationDetail,
  EvaluationListQuery,
  EvaluationPage,
  EvaluationSummary,
  CaseScope,
  Locale,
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
          where: {
            endedAt: null,
            surveyVersion: { status: 'PUBLISHED', surveyTemplate: { status: 'ACTIVE' } },
          },
        },
      },
      where: { publicReference: publicSourceReference, status: 'ACTIVE' },
    });
    if (source?.bindings.length !== 1) return undefined;
    const binding = source.bindings[0];
    if (binding === undefined) return undefined;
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

  public async findSubmissionAvailability(
    publicSourceReference: string,
    anonymousClientHash: string,
    now: Date,
  ): Promise<PublicSubmissionAvailability | undefined> {
    const source = await this.client.qrSource.findFirst({
      select: {
        publicSubmissionGuards: {
          select: { cooldownExpiresAt: true },
          where: { anonymousClientHash },
        },
      },
      where: {
        publicReference: publicSourceReference,
        removedAt: null,
        status: 'ACTIVE',
        bindings: {
          some: {
            endedAt: null,
            surveyVersion: { status: 'PUBLISHED', surveyTemplate: { status: 'ACTIVE' } },
          },
        },
      },
    });
    if (source === null) return undefined;
    const guard = source.publicSubmissionGuards[0];
    if (guard === undefined || guard.cooldownExpiresAt.getTime() <= now.getTime()) {
      return { status: 'AVAILABLE' };
    }
    return {
      cooldownExpiresAt: guard.cooldownExpiresAt,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((guard.cooldownExpiresAt.getTime() - now.getTime()) / 1000),
      ),
      status: 'COOLDOWN',
    };
  }

  public async findEvaluation(
    reference: string,
    locale: Locale,
    historical = false,
  ): Promise<EvaluationDetail | undefined> {
    const item = await this.client.surveyResponse.findFirst({
      include: {
        answers: {
          include: {
            question: { include: { translations: true } },
            selectedOption: { include: { translations: true } },
          },
          orderBy: { question: { displayOrder: 'asc' } },
        },
        followUpCase: true,
        qrSourceBinding: true,
        surveyVersion: { include: { surveyTemplate: true, translations: true } },
      },
      where: {
        publicReference: reference,
        surveyVersion: { surveyTemplate: { removedAt: historical ? { not: null } : null } },
      },
    });
    if (item === null) return undefined;
    const summary = this.evaluationSummary(item, locale);
    return {
      ...summary,
      submittedLocale: item.locale,
      answers: item.answers.map((answer) => {
        const question =
          answer.question.translations.find((entry) => entry.locale === locale) ??
          answer.question.translations.find((entry) => entry.locale === 'tr');
        const option =
          answer.selectedOption?.translations.find((entry) => entry.locale === locale) ??
          answer.selectedOption?.translations.find((entry) => entry.locale === 'tr');
        return {
          questionCode: answer.question.code,
          questionLabel: question?.text ?? answer.question.code,
          type: answer.answerType,
          ...(answer.ratingValue === null ? {} : { ratingValue: answer.ratingValue }),
          ...(answer.textValue === null ? {} : { textValue: answer.textValue }),
          ...(answer.selectedOption === null ? {} : { optionCode: answer.selectedOption.code }),
          ...(option?.label == null ? {} : { optionLabel: option.label }),
        };
      }),
    };
  }

  public async listEvaluations(
    query: EvaluationListQuery,
    scopes: readonly CaseScope[],
    global: boolean,
    doctorData: boolean,
    locale: Locale,
    historical = false,
  ): Promise<EvaluationPage> {
    const scopeFilters: Prisma.QrSourceBindingWhereInput[] = scopes.flatMap((scope) => [
      ...(scope.departmentId === undefined ? [] : [{ departmentReference: scope.departmentId }]),
      ...(scope.unitId === undefined ? [] : [{ unitReference: scope.unitId }]),
      ...(scope.floorId === undefined ? [] : [{ floorReference: scope.floorId }]),
      ...(scope.locationId === undefined ? [] : [{ locationReference: scope.locationId }]),
    ]);
    const where: Prisma.SurveyResponseWhereInput = {
      surveyVersion: {
        surveyTemplate: { removedAt: historical ? { not: null } : null },
      },
      ...(doctorData
        ? {}
        : {
            surveyVersion: {
              surveyTemplate: {
                category: { not: 'DOCTORS' },
                removedAt: historical ? { not: null } : null,
              },
            },
          }),
      ...(query.classification === 'NORMAL' ? { followUpCase: null } : {}),
      ...(query.classification === 'LOW_SCORE' ? { followUpCase: { isNot: null } } : {}),
      ...(query.priority === undefined ? {} : { followUpCase: { priority: query.priority } }),
      ...(query.status === undefined ? {} : { followUpCase: { status: query.status } }),
      ...(global
        ? {}
        : {
            qrSourceBinding: {
              OR:
                scopeFilters.length === 0
                  ? [{ id: { equals: '00000000-0000-0000-0000-000000000000' } }]
                  : scopeFilters,
            },
          }),
    };
    const rows = await this.client.surveyResponse.findMany({
      include: {
        answers: { select: { ratingValue: true }, where: { answerType: 'RATING' } },
        followUpCase: true,
        qrSourceBinding: true,
        surveyVersion: { include: { surveyTemplate: true, translations: true } },
      },
      orderBy: [{ receivedAt: 'desc' }, { publicReference: 'desc' }],
      take: query.limit + 1,
      where,
      ...(query.cursor === undefined ? {} : { cursor: { publicReference: query.cursor }, skip: 1 }),
    });
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map((item) => this.evaluationSummary(item, locale)),
      ...(rows.length <= query.limit || last === undefined
        ? {}
        : { nextCursor: last.publicReference }),
    };
  }

  private evaluationSummary(
    item: {
      publicReference: string;
      receivedAt: Date;
      locale: Locale;
      answers: readonly { ratingValue: number | null }[];
      followUpCase: {
        administrationReference: string;
        priority: 'MEDIUM' | 'HIGH' | 'CRITICAL';
        status:
          | 'NEW'
          | 'IN_REVIEW'
          | 'CONTACT_PENDING'
          | 'CONTACTED'
          | 'RESOLVED'
          | 'CLOSED'
          | 'REOPENED';
        version: number;
      } | null;
      qrSourceBinding: {
        departmentReference: string | null;
        unitReference: string | null;
        floorReference: string | null;
        locationReference: string | null;
      };
      surveyVersion: {
        versionNumber: number;
        translations: readonly { locale: Locale; title: string }[];
        surveyTemplate: {
          machineCode: string;
          category: 'DOCTORS' | 'NURSING' | 'DEPARTMENT' | 'SERVICE';
        };
      };
    },
    locale: Locale,
  ): EvaluationSummary {
    const translation =
      item.surveyVersion.translations.find((entry) => entry.locale === locale) ??
      item.surveyVersion.translations.find((entry) => entry.locale === 'tr');
    const ratings = item.answers.flatMap((answer) =>
      answer.ratingValue === null ? [] : [answer.ratingValue],
    );
    return {
      reference: item.publicReference,
      category: item.surveyVersion.surveyTemplate.category,
      classification: item.followUpCase === null ? ('NORMAL' as const) : ('LOW_SCORE' as const),
      receivedAt: item.receivedAt,
      scope: {
        ...(item.qrSourceBinding.departmentReference === null
          ? {}
          : { departmentId: item.qrSourceBinding.departmentReference }),
        ...(item.qrSourceBinding.unitReference === null
          ? {}
          : { unitId: item.qrSourceBinding.unitReference }),
        ...(item.qrSourceBinding.floorReference === null
          ? {}
          : { floorId: item.qrSourceBinding.floorReference }),
        ...(item.qrSourceBinding.locationReference === null
          ? {}
          : { locationId: item.qrSourceBinding.locationReference }),
      },
      surveyMachineCode: item.surveyVersion.surveyTemplate.machineCode,
      surveyTitle: translation?.title ?? item.surveyVersion.surveyTemplate.machineCode,
      surveyVersion: item.surveyVersion.versionNumber,
      ...(ratings.length === 0 ? {} : { lowestRating: Math.min(...ratings) }),
      ...(item.followUpCase === null
        ? {}
        : {
            followUpCase: {
              reference: item.followUpCase.administrationReference,
              priority: item.followUpCase.priority,
              status: item.followUpCase.status,
              version: item.followUpCase.version,
            },
          }),
    };
  }

  public async persistResponse(
    input: PersistResponseInput,
    serializationRetries = 0,
  ): Promise<PersistResponseResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const previous = await transaction.surveyResponse.findUnique({
            include: { publicSubmissionGuard: true },
            where: { idempotencyKeyHash: input.idempotencyKeyHash },
          });
          if (previous !== null)
            return previous.requestPayloadHash === input.requestPayloadHash
              ? {
                  cooldownExpiresAt:
                    previous.publicSubmissionGuard?.cooldownExpiresAt ??
                    new Date(previous.receivedAt.getTime() + input.cooldownSeconds * 1000),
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
                where: {
                  endedAt: null,
                  surveyVersion: { status: 'PUBLISHED', surveyTemplate: { status: 'ACTIVE' } },
                },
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
                where: {
                  endedAt: null,
                  surveyVersion: { status: 'PUBLISHED', surveyTemplate: { status: 'ACTIVE' } },
                },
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
          if (binding === undefined) return { outcome: 'UNAVAILABLE' as const };
          if (binding.surveyVersion.publicReference !== input.surveyVersionReference)
            return { outcome: 'STALE_VERSION' as const };
          const guard = await transaction.publicSubmissionGuard.findUnique({
            where: {
              anonymousClientHash_qrSourceId: {
                anonymousClientHash: input.anonymousClientHash,
                qrSourceId: current.id,
              },
            },
          });
          if (guard !== null && guard.cooldownExpiresAt.getTime() > input.receivedAt.getTime()) {
            return {
              cooldownExpiresAt: guard.cooldownExpiresAt,
              outcome: 'COOLDOWN' as const,
            };
          }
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
          const cooldownExpiresAt = new Date(
            input.receivedAt.getTime() + input.cooldownSeconds * 1000,
          );
          await transaction.publicSubmissionGuard.upsert({
            create: {
              acceptedAt: input.receivedAt,
              anonymousClientHash: input.anonymousClientHash,
              cooldownExpiresAt,
              qrSourceId: current.id,
              responseId: created.id,
            },
            update: {
              acceptedAt: input.receivedAt,
              cooldownExpiresAt,
              responseId: created.id,
            },
            where: {
              anonymousClientHash_qrSourceId: {
                anonymousClientHash: input.anonymousClientHash,
                qrSourceId: current.id,
              },
            },
          });
          const ratingAnswers = await transaction.surveyResponseAnswer.findMany({
            select: { id: true, ratingValue: true },
            where: { responseId: created.id, answerType: 'RATING', ratingValue: { lte: 3 } },
          });
          if (ratingAnswers.length > 0) {
            const minimum = Math.min(
              ...ratingAnswers.map((answer) => {
                if (answer.ratingValue === null) throw new Error('Rating answer is malformed.');
                return answer.ratingValue;
              }),
            );
            const template = await transaction.surveyTemplate.findFirstOrThrow({
              select: { category: true },
              where: { versions: { some: { id: binding.surveyVersion.id } } },
            });
            const scope = await transaction.qrSourceBinding.findUniqueOrThrow({
              select: {
                departmentReference: true,
                floorReference: true,
                locationReference: true,
                unitReference: true,
              },
              where: { id: binding.id },
            });
            const followUpCase = await transaction.followUpCase.create({
              data: {
                category: template.category,
                departmentReference: scope.departmentReference,
                floorReference: scope.floorReference,
                locationReference: scope.locationReference,
                openedAt: input.receivedAt,
                priority: minimum === 1 ? 'CRITICAL' : minimum === 2 ? 'HIGH' : 'MEDIUM',
                responseId: created.id,
                triggers: {
                  create: ratingAnswers.map((answer) => ({
                    answerId: answer.id,
                    ratingValue: answer.ratingValue ?? 3,
                  })),
                },
                unitReference: scope.unitReference,
              },
            });
            await transaction.caseActivity.create({
              data: {
                activityType: 'CREATED',
                caseId: followUpCase.id,
                correlationId: input.correlationId ?? input.publicReference,
              },
            });
            const audit = await transaction.auditEvent.create({
              data: {
                action: 'case.created',
                actorType: 'PUBLIC',
                correlationId: input.correlationId ?? input.publicReference,
                occurredAtUtc: input.receivedAt,
                outcome: 'SUCCESS',
                requestId: input.requestId ?? input.publicReference,
                safeMetadata: {
                  priority: followUpCase.priority,
                  triggerCount: ratingAnswers.length,
                },
                sourceChannel: 'PATIENT_WEB',
                targetId: followUpCase.id,
                targetType: 'follow_up_case',
                schemaVersion: 1,
              },
            });
            await transaction.auditOutboxEvent.create({
              data: {
                auditEventId: audit.id,
                availableAt: input.receivedAt,
                destinationContract: 'audit-event.v1',
              },
            });
            await transaction.integrationOutboxEvent.create({
              data: {
                aggregateId: followUpCase.id,
                aggregateType: 'follow_up_case',
                availableAt: input.receivedAt,
                eventType: 'case.created.v1',
                payload: {
                  caseReference: followUpCase.administrationReference,
                  category: followUpCase.category,
                  priority: followUpCase.priority,
                  triggerCount: ratingAnswers.length,
                },
              },
            });
          }
          return {
            cooldownExpiresAt,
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
          include: { publicSubmissionGuard: true },
          where: { idempotencyKeyHash: input.idempotencyKeyHash },
        });
        if (previous !== null)
          return previous.requestPayloadHash === input.requestPayloadHash
            ? {
                cooldownExpiresAt:
                  previous.publicSubmissionGuard?.cooldownExpiresAt ??
                  new Date(previous.receivedAt.getTime() + input.cooldownSeconds * 1000),
                outcome: 'REPLAY',
                publicReference: previous.publicReference,
                receivedAt: previous.receivedAt,
              }
            : { outcome: 'IDEMPOTENCY_CONFLICT' };
        if (error.code === 'P2034' && serializationRetries < 3) {
          return this.persistResponse(input, serializationRetries + 1);
        }
      }
      throw error;
    }
  }
}
