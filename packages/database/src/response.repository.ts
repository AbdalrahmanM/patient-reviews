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
import { isValidLegacyContextSnapshot, snapshotAuthorizationScope } from './snapshot-authorization';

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

const snapshotRole = (
  type: string,
): 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM' | 'SERVICE_POINT' | 'LEGACY_CONTEXT' =>
  type === 'HOSPITAL' ||
  type === 'BUILDING' ||
  type === 'FLOOR' ||
  type === 'ROOM' ||
  type === 'SERVICE_POINT'
    ? type
    : 'LEGACY_CONTEXT';

const captureResponseContextSnapshot = async (
  transaction: Prisma.TransactionClient,
  responseId: string,
  binding: {
    readonly contextId: string | null;
    readonly departmentReference: string | null;
    readonly floorReference: string | null;
    readonly locationReference: string | null;
    readonly unitReference: string | null;
  },
  capturedAt: Date,
): Promise<void> => {
  const nodes: {
    contextId?: string;
    contextRevisionId?: string;
    contextReference: string;
    contextType:
      | 'HOSPITAL'
      | 'BUILDING'
      | 'DEPARTMENT'
      | 'CLINIC'
      | 'FLOOR'
      | 'ROOM'
      | 'SERVICE_POINT'
      | 'UNIT'
      | 'LOCATION';
    displayCode?: string;
    machineCode: string;
    nameAr?: string;
    nameEn?: string;
    nameTr?: string;
    role:
      | 'HOSPITAL'
      | 'BUILDING'
      | 'FLOOR'
      | 'ROOM'
      | 'SERVICE_POINT'
      | 'PRIMARY_OWNER'
      | 'LEGACY_CONTEXT';
    sequence: number;
  }[] = [];
  let ownershipAssignmentId: string | undefined;
  if (binding.contextId !== null) {
    const chain: {
      context: {
        id: string;
        administrationReference: string;
        machineCode: string;
        type: (typeof nodes)[number]['contextType'];
      };
      revision: {
        id: string;
        displayCode: string | null;
        nameAr: string;
        nameEn: string;
        nameTr: string;
        physicalParentContextId: string | null;
      };
    }[] = [];
    let currentId: string | null = binding.contextId;
    const visited = new Set<string>();
    while (currentId !== null) {
      if (visited.has(currentId)) throw new Error('Context snapshot ancestry is cyclic.');
      visited.add(currentId);
      const context = await transaction.governedDistributionContext.findUnique({
        select: { administrationReference: true, id: true, machineCode: true, type: true },
        where: { id: currentId },
      });
      const revision: {
        id: string;
        displayCode: string | null;
        nameAr: string;
        nameEn: string;
        nameTr: string;
        physicalParentContextId: string | null;
      } | null = await transaction.governedContextRevision.findFirst({
        orderBy: { effectiveFrom: 'desc' },
        where: {
          contextId: currentId,
          effectiveFrom: { lte: capturedAt },
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: capturedAt } }],
        },
      });
      if (context === null || revision === null)
        throw new Error('Effective context snapshot state is unavailable.');
      chain.push({ context, revision });
      currentId = revision.physicalParentContextId;
    }
    chain.reverse().forEach(({ context, revision }, sequence) => {
      nodes.push({
        contextId: context.id,
        contextReference: context.administrationReference,
        contextRevisionId: revision.id,
        contextType: context.type,
        ...(revision.displayCode === null ? {} : { displayCode: revision.displayCode }),
        machineCode: context.machineCode,
        nameAr: revision.nameAr,
        nameEn: revision.nameEn,
        nameTr: revision.nameTr,
        role: snapshotRole(context.type),
        sequence,
      });
    });
    const target = chain.at(-1)?.context;
    if (target?.type === 'ROOM') {
      const assignment = await transaction.contextOwnershipAssignment.findFirst({
        include: { ownerContext: true },
        orderBy: { effectiveFrom: 'desc' },
        where: {
          roomContextId: target.id,
          effectiveFrom: { lte: capturedAt },
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: capturedAt } }],
        },
      });
      if (assignment !== null) {
        const revision = await transaction.governedContextRevision.findFirst({
          orderBy: { effectiveFrom: 'desc' },
          where: {
            contextId: assignment.ownerContextId,
            effectiveFrom: { lte: capturedAt },
            OR: [{ effectiveTo: null }, { effectiveTo: { gt: capturedAt } }],
          },
        });
        if (revision === null) throw new Error('Effective owner snapshot state is unavailable.');
        ownershipAssignmentId = assignment.id;
        nodes.push({
          contextId: assignment.ownerContext.id,
          contextReference: assignment.ownerContext.administrationReference,
          contextRevisionId: revision.id,
          contextType: assignment.ownerContext.type,
          ...(revision.displayCode === null ? {} : { displayCode: revision.displayCode }),
          machineCode: assignment.ownerContext.machineCode,
          nameAr: revision.nameAr,
          nameEn: revision.nameEn,
          nameTr: revision.nameTr,
          role: 'PRIMARY_OWNER',
          sequence: nodes.length,
        });
      }
    }
  } else {
    const references = [
      binding.departmentReference,
      binding.unitReference,
      binding.floorReference,
      binding.locationReference,
    ].filter((reference): reference is string => reference !== null);
    for (const reference of references) {
      const context = await transaction.governedDistributionContext.findUnique({
        where: { administrationReference: reference },
      });
      if (context === null) continue;
      const role = snapshotRole(context.type);
      if (nodes.some((node) => node.role === role)) continue;
      const revision = await transaction.governedContextRevision.findFirst({
        orderBy: { effectiveFrom: 'desc' },
        where: {
          contextId: context.id,
          effectiveFrom: { lte: capturedAt },
          OR: [{ effectiveTo: null }, { effectiveTo: { gt: capturedAt } }],
        },
      });
      const displayCode = revision?.displayCode ?? context.displayCode;
      nodes.push({
        contextId: context.id,
        contextReference: context.administrationReference,
        ...(revision === null ? {} : { contextRevisionId: revision.id }),
        contextType: context.type,
        ...(displayCode === null ? {} : { displayCode }),
        machineCode: context.machineCode,
        nameAr: revision?.nameAr ?? context.nameAr,
        nameEn: revision?.nameEn ?? context.nameEn,
        nameTr: revision?.nameTr ?? context.nameTr,
        role,
        sequence: nodes.length,
      });
    }
  }
  await transaction.surveyResponseContextSnapshot.create({
    data: {
      capturedAt,
      nodes: { create: nodes },
      ...(ownershipAssignmentId === undefined ? {} : { ownershipAssignmentId }),
      schemaVersion: 1,
      surveyResponseId: responseId,
    },
  });
};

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
        contextSnapshot: { include: { nodes: true } },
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
    const snapshotOwner = (
      reference: string,
      contextType: 'DEPARTMENT' | 'UNIT',
    ): Prisma.SurveyResponseWhereInput => ({
      contextSnapshot: {
        is: {
          ownershipAssignmentId: { not: null },
          schemaVersion: 1,
          nodes: { some: { contextReference: reference, contextType, role: 'PRIMARY_OWNER' } },
        },
      },
    });
    const snapshotContext = (reference: string): Prisma.SurveyResponseWhereInput => ({
      contextSnapshot: {
        is: {
          schemaVersion: 1,
          nodes: {
            some: {
              contextReference: reference,
              role: { in: ['HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT'] },
            },
          },
        },
      },
    });
    const scopeFilters: Prisma.SurveyResponseWhereInput[] = scopes.flatMap((scope) => [
      ...(scope.departmentId === undefined
        ? []
        : [
            {
              OR: [
                {
                  qrSourceBinding: { departmentReference: scope.departmentId },
                },
                snapshotOwner(scope.departmentId, 'DEPARTMENT'),
              ],
            },
          ]),
      ...(scope.unitId === undefined
        ? []
        : [
            {
              OR: [
                { qrSourceBinding: { unitReference: scope.unitId } },
                snapshotOwner(scope.unitId, 'UNIT'),
              ],
            },
          ]),
      ...(scope.floorId === undefined
        ? []
        : [{ qrSourceBinding: { floorReference: scope.floorId } }]),
      ...(scope.locationId === undefined
        ? []
        : [{ qrSourceBinding: { locationReference: scope.locationId } }]),
      ...(scope.contextIds ?? []).map(snapshotContext),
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
      AND: [
        ...(query.buildingReference === undefined
          ? []
          : [
              {
                contextSnapshot: {
                  is: {
                    nodes: {
                      some: {
                        contextReference: query.buildingReference,
                        role: 'BUILDING' as const,
                      },
                    },
                  },
                },
              },
            ]),
        ...(query.floorReference === undefined
          ? []
          : [
              {
                contextSnapshot: {
                  is: {
                    nodes: {
                      some: { contextReference: query.floorReference, role: 'FLOOR' as const },
                    },
                  },
                },
              },
            ]),
        ...(query.roomReference === undefined
          ? []
          : [
              {
                contextSnapshot: {
                  is: {
                    nodes: {
                      some: { contextReference: query.roomReference, role: 'ROOM' as const },
                    },
                  },
                },
              },
            ]),
      ],
      ...(global
        ? {}
        : {
            OR:
              scopeFilters.length === 0
                ? [{ id: { equals: '00000000-0000-0000-0000-000000000000' } }]
                : scopeFilters,
          }),
    };
    const rows = await this.client.surveyResponse.findMany({
      include: {
        answers: { select: { ratingValue: true }, where: { answerType: 'RATING' } },
        followUpCase: true,
        contextSnapshot: { include: { nodes: true } },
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
      contextSnapshot: null | {
        ownershipAssignmentId: string | null;
        schemaVersion: number;
        nodes: readonly {
          contextReference: string;
          contextType:
            | 'HOSPITAL'
            | 'BUILDING'
            | 'DEPARTMENT'
            | 'CLINIC'
            | 'FLOOR'
            | 'ROOM'
            | 'SERVICE_POINT'
            | 'UNIT'
            | 'LOCATION';
          displayCode: string | null;
          machineCode: string;
          nameAr: string | null;
          nameEn: string | null;
          nameTr: string | null;
          sequence: number;
          role:
            | 'HOSPITAL'
            | 'BUILDING'
            | 'FLOOR'
            | 'ROOM'
            | 'SERVICE_POINT'
            | 'PRIMARY_OWNER'
            | 'LEGACY_CONTEXT';
        }[];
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
    const snapshotNode = (
      role: 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM',
    ): NonNullable<EvaluationSummary['physicalContext']>['room'] => {
      const node = item.contextSnapshot?.nodes.find((entry) => entry.role === role);
      if (node === undefined) return undefined;
      const label =
        locale === 'ar'
          ? (node.nameAr ?? node.nameTr ?? node.machineCode)
          : locale === 'en'
            ? (node.nameEn ?? node.nameTr ?? node.machineCode)
            : (node.nameTr ?? node.machineCode);
      return {
        reference: node.contextReference,
        label,
        ...(node.displayCode === null ? {} : { displayCode: node.displayCode }),
      };
    };
    const hospital = snapshotNode('HOSPITAL');
    const building = snapshotNode('BUILDING');
    const floor = snapshotNode('FLOOR');
    const room = snapshotNode('ROOM');
    const physicalContext = {
      ...(hospital === undefined ? {} : { hospital }),
      ...(building === undefined ? {} : { building }),
      ...(floor === undefined ? {} : { floor }),
      ...(room === undefined ? {} : { room }),
    };
    return {
      reference: item.publicReference,
      category: item.surveyVersion.surveyTemplate.category,
      classification: item.followUpCase === null ? ('NORMAL' as const) : ('LOW_SCORE' as const),
      receivedAt: item.receivedAt,
      scope:
        item.contextSnapshot === null || isValidLegacyContextSnapshot(item.contextSnapshot)
          ? {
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
            }
          : snapshotAuthorizationScope(item.contextSnapshot),
      surveyMachineCode: item.surveyVersion.surveyTemplate.machineCode,
      surveyTitle: translation?.title ?? item.surveyVersion.surveyTemplate.machineCode,
      surveyVersion: item.surveyVersion.versionNumber,
      ...(Object.keys(physicalContext).length === 0 ? {} : { physicalContext }),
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
                select: {
                  contextId: true,
                  departmentReference: true,
                  floorReference: true,
                  id: true,
                  locationReference: true,
                  surveyVersion: { include: contextInclude },
                  unitReference: true,
                },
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
                select: {
                  contextId: true,
                  departmentReference: true,
                  floorReference: true,
                  id: true,
                  locationReference: true,
                  surveyVersion: { include: contextInclude },
                  unitReference: true,
                },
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
          await captureResponseContextSnapshot(transaction, created.id, binding, input.receivedAt);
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
