import type {
  CaseDetail,
  CaseListQuery,
  CaseMutationResult,
  CasePage,
  CaseRepository,
  CaseScope,
  TransitionCaseInput,
} from '@medar/types';

import type { Prisma, PrismaClient } from './generated/prisma/client';
import { isValidLegacyContextSnapshot, snapshotAuthorizationScope } from './snapshot-authorization';

const scopeContract = (value: {
  departmentReference: string | null;
  floorReference: string | null;
  locationReference: string | null;
  unitReference: string | null;
}): CaseScope => ({
  ...(value.departmentReference === null ? {} : { departmentId: value.departmentReference }),
  ...(value.floorReference === null ? {} : { floorId: value.floorReference }),
  ...(value.locationReference === null ? {} : { locationId: value.locationReference }),
  ...(value.unitReference === null ? {} : { unitId: value.unitReference }),
});

const allowedTransition = (from: string, to: string): boolean =>
  ({
    NEW: ['IN_REVIEW'],
    IN_REVIEW: ['CONTACT_PENDING', 'RESOLVED'],
    CONTACT_PENDING: ['CONTACTED'],
    CONTACTED: ['RESOLVED'],
    RESOLVED: ['CLOSED', 'IN_REVIEW'],
    CLOSED: ['REOPENED'],
    REOPENED: ['IN_REVIEW'],
  })[from]?.includes(to) ?? false;

const istanbulParts = (instant: Date): Record<string, number> =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      minute: '2-digit',
      month: '2-digit',
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
    })
      .formatToParts(instant)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );
const istanbulInstant = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date => {
  let candidate = Date.UTC(year, month - 1, day, hour, minute);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const actual = istanbulParts(new Date(candidate));
    candidate +=
      Date.UTC(year, month - 1, day, hour, minute) -
      Date.UTC(
        actual['year'] ?? year,
        (actual['month'] ?? month) - 1,
        actual['day'] ?? day,
        (actual['hour'] ?? hour) % 24,
        actual['minute'] ?? minute,
      );
  }
  return new Date(candidate);
};
const alertPeriod = (reportingDate: string): { start: Date; next: Date; eligibleAt: Date } => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reportingDate);
  if (match === null) throw new Error('INVALID_REPORTING_DATE');
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const start = istanbulInstant(year, month, day, 0, 0);
  const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
  const next = istanbulInstant(
    nextDate.getUTCFullYear(),
    nextDate.getUTCMonth() + 1,
    nextDate.getUTCDate(),
    0,
    0,
  );
  return { start, next, eligibleAt: new Date(next.getTime() + 300_000) };
};

export class PrismaCaseRepository implements CaseRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async findCase(reference: string): Promise<CaseDetail | undefined> {
    const item = await this.client.followUpCase.findUnique({
      include: {
        response: {
          select: {
            locale: true,
            publicReference: true,
            contextSnapshot: { include: { nodes: true } },
            surveyVersion: { select: { surveyTemplate: { select: { removedAt: true } } } },
          },
        },
        triggers: { include: { answer: { include: { question: { select: { code: true } } } } } },
      },
      where: { administrationReference: reference },
    });
    if (item === null) return undefined;
    return {
      ...(item.acknowledgedAt === null ? {} : { acknowledgedAt: item.acknowledgedAt }),
      category: item.category,
      ...(item.closedAt === null ? {} : { closedAt: item.closedAt }),
      createdAt: item.createdAt,
      openedAt: item.openedAt,
      priority: item.priority,
      reference: item.administrationReference,
      ...(item.resolvedAt === null ? {} : { resolvedAt: item.resolvedAt }),
      responseReference: item.response.publicReference,
      sourceSurveyRemoved: item.response.surveyVersion.surveyTemplate.removedAt !== null,
      scope:
        item.response.contextSnapshot === null ||
        isValidLegacyContextSnapshot(item.response.contextSnapshot)
          ? scopeContract(item)
          : snapshotAuthorizationScope(item.response.contextSnapshot),
      status: item.status,
      submittedLocale: item.response.locale,
      triggerAnswers: item.triggers.map((trigger) => ({
        questionCode: trigger.answer.question.code,
        ratingValue: trigger.ratingValue,
      })),
      updatedAt: item.updatedAt,
      version: item.version,
    };
  }

  public async listCases(
    query: CaseListQuery,
    scopes: readonly CaseScope[],
    global: boolean,
    doctorData: boolean,
  ): Promise<CasePage> {
    const snapshotOwner = (
      reference: string,
      contextType: 'DEPARTMENT' | 'UNIT',
    ): Prisma.FollowUpCaseWhereInput => ({
      response: {
        is: {
          contextSnapshot: {
            is: {
              ownershipAssignmentId: { not: null },
              schemaVersion: 1,
              nodes: { some: { contextReference: reference, contextType, role: 'PRIMARY_OWNER' } },
            },
          },
        },
      },
    });
    const scopeFilters: Prisma.FollowUpCaseWhereInput[] = scopes.flatMap((scope) => [
      ...(scope.departmentId === undefined
        ? []
        : [
            {
              OR: [
                { departmentReference: scope.departmentId },
                snapshotOwner(scope.departmentId, 'DEPARTMENT'),
              ],
            },
          ]),
      ...(scope.unitId === undefined
        ? []
        : [
            {
              OR: [{ unitReference: scope.unitId }, snapshotOwner(scope.unitId, 'UNIT')],
            },
          ]),
      ...(scope.floorId === undefined ? [] : [{ floorReference: scope.floorId }]),
      ...(scope.locationId === undefined ? [] : [{ locationReference: scope.locationId }]),
      ...(scope.contextIds ?? []).map((reference): Prisma.FollowUpCaseWhereInput => ({
        response: {
          is: {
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
          },
        },
      })),
    ]);
    const where: Prisma.FollowUpCaseWhereInput = {
      ...(doctorData ? {} : { category: { not: 'DOCTORS' } }),
      ...(query.priority === undefined ? {} : { priority: query.priority }),
      ...(query.status === undefined ? {} : { status: query.status }),
      ...(global
        ? {}
        : {
            OR:
              scopeFilters.length === 0
                ? [{ id: { equals: '00000000-0000-0000-0000-000000000000' } }]
                : scopeFilters,
          }),
    };
    const rows = await this.client.followUpCase.findMany({
      include: { response: { select: { contextSnapshot: { include: { nodes: true } } } } },
      orderBy: [{ createdAt: 'desc' }, { administrationReference: 'desc' }],
      take: query.limit + 1,
      where,
      ...(query.cursor === undefined
        ? {}
        : { cursor: { administrationReference: query.cursor }, skip: 1 }),
    });
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map((item) => ({
        category: item.category,
        createdAt: item.createdAt,
        priority: item.priority,
        reference: item.administrationReference,
        scope:
          item.response.contextSnapshot === null ||
          isValidLegacyContextSnapshot(item.response.contextSnapshot)
            ? scopeContract(item)
            : snapshotAuthorizationScope(item.response.contextSnapshot),
        status: item.status,
        updatedAt: item.updatedAt,
        version: item.version,
      })),
      ...(rows.length <= query.limit || last === undefined
        ? {}
        : { nextCursor: last.administrationReference }),
    };
  }

  public async transitionCase(input: TransitionCaseInput): Promise<CaseMutationResult> {
    return this.client.$transaction(async (tx) => {
      const item = await tx.followUpCase.findUnique({
        where: { administrationReference: input.caseReference },
      });
      if (item === null) return 'NOT_FOUND';
      if (item.version !== input.expectedVersion) return 'CONFLICT';
      if (!allowedTransition(item.status, input.targetStatus)) return 'INVALID_STATE';
      if (
        (input.targetStatus === 'CLOSED' || input.targetStatus === 'REOPENED') &&
        !input.reason?.trim()
      )
        return 'INVALID_STATE';
      const update = await tx.followUpCase.updateMany({
        data: {
          status: input.targetStatus,
          version: { increment: 1 },
          ...(input.targetStatus === 'IN_REVIEW' && item.acknowledgedAt === null
            ? { acknowledgedAt: input.occurredAt }
            : {}),
          ...(input.targetStatus === 'RESOLVED' ? { resolvedAt: input.occurredAt } : {}),
          ...(input.targetStatus === 'CLOSED' ? { closedAt: input.occurredAt } : {}),
          ...(input.targetStatus === 'REOPENED' ? { closedAt: null } : {}),
        },
        where: { id: item.id, version: input.expectedVersion },
      });
      if (update.count !== 1) return 'CONFLICT';
      await tx.caseActivity.create({
        data: {
          activityType: 'STATUS_CHANGED',
          actorId: input.actorId,
          caseId: item.id,
          correlationId: input.correlationId,
          fromStatus: item.status,
          ...(input.reason === undefined
            ? {}
            : { reasonCode: input.reason, summary: input.reason }),
          toStatus: input.targetStatus,
        },
      });
      const audit = await tx.auditEvent.create({
        data: {
          action: 'case.status_changed',
          actorId: input.actorId,
          actorType: 'STAFF',
          correlationId: input.correlationId,
          occurredAtUtc: input.occurredAt,
          outcome: 'SUCCESS',
          requestId: input.requestId,
          safeMetadata: { fromStatus: item.status, toStatus: input.targetStatus },
          sourceChannel: 'STAFF_WEB',
          targetId: item.id,
          targetType: 'follow_up_case',
          schemaVersion: 1,
        },
      });
      await tx.auditOutboxEvent.create({
        data: {
          auditEventId: audit.id,
          availableAt: input.occurredAt,
          destinationContract: 'audit-event.v1',
        },
      });
      await tx.integrationOutboxEvent.create({
        data: {
          aggregateId: item.id,
          aggregateType: 'follow_up_case',
          availableAt: input.occurredAt,
          eventType: 'case.status-changed.v1',
          payload: {
            caseReference: item.administrationReference,
            fromStatus: item.status,
            toStatus: input.targetStatus,
          },
        },
      });
      return 'APPLIED';
    });
  }

  public async createDailyAlertBatches(
    reportingDate: string,
    now: Date,
  ): Promise<{ readonly batchesCreated: number; readonly casesIncluded: number }> {
    const { start, next, eligibleAt } = alertPeriod(reportingDate);
    if (now < eligibleAt) return { batchesCreated: 0, casesIncluded: 0 };
    return this.client.$transaction(async (tx) => {
      await tx.$queryRaw<readonly { acquired: number }[]>`
        SELECT 1::integer AS "acquired"
        FROM pg_advisory_xact_lock(hashtext(${reportingDate}))
      `;
      const cases = await tx.followUpCase.findMany({
        include: { _count: { select: { triggers: true } } },
        where: { createdAt: { gte: start, lt: next } },
      });
      let batchesCreated = 0;
      let casesIncluded = 0;
      for (const item of cases) {
        const leadershipRole =
          item.category === 'DOCTORS'
            ? 'CHIEF_MEDICAL_OFFICER'
            : item.category === 'NURSING'
              ? null
              : 'DEPARTMENT_MANAGER';
        const recipients = [
          { roleCode: 'GENERAL_MANAGER', scopeReferenceId: null, scopeType: 'GLOBAL' as const },
          {
            roleCode: leadershipRole,
            scopeReferenceId: item.departmentReference,
            scopeType:
              item.departmentReference === null ? ('GLOBAL' as const) : ('DEPARTMENT' as const),
          },
        ];
        for (const recipient of recipients) {
          const recipientExists =
            recipient.roleCode !== null &&
            (await tx.userAssignment.count({
              where: {
                effectiveFrom: { lte: now },
                OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                internalUser: {
                  ...(item.category === 'DOCTORS'
                    ? {
                        doctorEligibility: {
                          some: {
                            effectiveFrom: { lte: now },
                            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                            revokedAt: null,
                            status: 'ACTIVE' as const,
                          },
                        },
                      }
                    : {}),
                  explicitDenies: {
                    none: {
                      AND: [
                        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
                        {
                          OR: [
                            { scopeType: 'GLOBAL' },
                            ...(recipient.scopeReferenceId === null
                              ? []
                              : [{ scopeReferenceId: recipient.scopeReferenceId }]),
                          ],
                        },
                      ],
                      effectiveFrom: { lte: now },
                      permission: { code: { in: ['case.read', 'notification.read'] } },
                      revokedAt: null,
                    },
                  },
                  status: 'ACTIVE',
                },
                revokedAt: null,
                role: {
                  AND: [
                    { rolePermissions: { some: { permission: { code: 'case.read' } } } },
                    {
                      rolePermissions: {
                        some: { permission: { code: 'notification.read' } },
                      },
                    },
                  ],
                  code: recipient.roleCode,
                },
                status: 'ACTIVE',
                scopes:
                  recipient.scopeType === 'GLOBAL'
                    ? { some: { scopeType: 'GLOBAL' } }
                    : {
                        some: {
                          OR: [
                            { scopeType: 'GLOBAL' },
                            { scopeReferenceId: recipient.scopeReferenceId },
                          ],
                        },
                      },
              },
            })) > 0;
          const identity = {
            reportingDate: new Date(`${reportingDate}T00:00:00.000Z`),
            recipientRoleCode: recipient.roleCode,
            scopeReferenceId: recipient.scopeReferenceId,
            scopeType: recipient.scopeType,
          } as const;
          let batch = await tx.dailyLowRatingAlertBatch.findFirst({ where: identity });
          if (batch === null) {
            batch = await tx.dailyLowRatingAlertBatch.create({
              data: {
                ...identity,
                eligibleAt,
                status: recipientExists ? 'PENDING_DELIVERY' : 'RECIPIENT_UNRESOLVED',
              },
            });
            batchesCreated += 1;
            const audit = await tx.auditEvent.create({
              data: {
                action: 'daily_low_rating_alert_batch.created',
                actorType: 'WORKER',
                correlationId: batch.batchReference,
                occurredAtUtc: now,
                outcome: 'SUCCESS',
                requestId: batch.batchReference,
                safeMetadata: { state: batch.status },
                sourceChannel: 'WORKER',
                targetId: batch.id,
                targetType: 'daily_low_rating_alert_batch',
                schemaVersion: 1,
              },
            });
            await tx.auditOutboxEvent.create({
              data: {
                auditEventId: audit.id,
                availableAt: now,
                destinationContract: 'audit-event.v1',
              },
            });
            await tx.integrationOutboxEvent.create({
              data: {
                aggregateId: batch.id,
                aggregateType: 'daily_low_rating_alert_batch',
                availableAt: now,
                eventType: 'daily-low-rating-alert-batch.created.v1',
                payload: {
                  batchReference: batch.batchReference,
                  reportingDate,
                  status: batch.status,
                },
              },
            });
          }
          const created = await tx.dailyLowRatingAlertItem.createMany({
            data: [{ batchId: batch.id, caseId: item.id, triggerCount: item._count.triggers }],
            skipDuplicates: true,
          });
          casesIncluded += created.count;
        }
      }
      return { batchesCreated, casesIncluded };
    });
  }
}
