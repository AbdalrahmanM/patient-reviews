import { randomUUID } from 'node:crypto';

import type {
  AuthorizationResourceScope,
  FacilityIssueAcknowledgement,
  FacilityIssueDetail,
  FacilityIssueListQuery,
  FacilityIssueMutationResult,
  FacilityIssuePage,
  FacilityIssueRepository,
  FacilityIssueSubmission,
  FacilityIssueSummary,
  FacilityIssueTransitionInput,
  Locale,
} from '@medar/types';

import { appendAuditEvent } from './authorization.repository';
import type { Prisma, PrismaClient } from './generated/prisma/client';

const activeStatuses = ['NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS'] as const;

const localized = (
  locale: Locale,
  node: { nameAr: string | null; nameEn: string | null; nameTr: string | null },
): string => (locale === 'tr' ? node.nameTr : locale === 'ar' ? node.nameAr : node.nameEn) ?? '';
const label = (
  locale: Locale,
  node: {
    displayCode: string | null;
    nameAr: string | null;
    nameEn: string | null;
    nameTr: string | null;
  },
): string => {
  const code = node.displayCode?.trim();
  return code === undefined || code.length === 0 ? localized(locale, node) : code;
};

const issueInclude = {
  locationSnapshot: { include: { nodes: { orderBy: { sequence: 'asc' as const } } } },
  occurrences: { orderBy: { reportedAt: 'asc' as const } },
  statusHistory: { orderBy: { occurredAt: 'asc' as const } },
} satisfies Prisma.FacilityIssueInclude;

type IncludedIssue = Prisma.FacilityIssueGetPayload<{ include: typeof issueInclude }>;

const scope = (issue: IncludedIssue): AuthorizationResourceScope => {
  const nodes = issue.locationSnapshot?.nodes ?? [];
  const owner = nodes.find((node) => node.role === 'PRIMARY_OWNER');
  return {
    contextIds: nodes
      .filter((node) => node.role !== 'PRIMARY_OWNER')
      .map((node) => node.contextReference),
    global: true,
    objectId: issue.administrationReference,
    ...(owner?.contextType === 'DEPARTMENT' ? { departmentId: owner.contextReference } : {}),
    ...(owner?.contextType === 'UNIT' ? { unitId: owner.contextReference } : {}),
  };
};

const summary = (issue: IncludedIssue, locale: Locale): FacilityIssueSummary => {
  const nodes = issue.locationSnapshot?.nodes ?? [];
  const room = nodes.find((node) => node.role === 'ROOM');
  const floor = nodes.find((node) => node.role === 'FLOOR');
  const building = nodes.find((node) => node.role === 'BUILDING');
  const latest = issue.occurrences.at(-1)?.reportedAt ?? issue.createdAt;
  return {
    category: issue.category,
    createdAt: issue.createdAt,
    latestReportedAt: latest,
    location: {
      building: building === undefined ? '' : label(locale, building),
      floor: floor === undefined ? '' : label(locale, floor),
      room: room === undefined ? '' : label(locale, room),
    },
    occurrenceCount: issue.occurrences.length,
    priority: issue.priority,
    reference: issue.administrationReference,
    status: issue.status,
    ...(issue.subcategory === null ? {} : { subcategory: issue.subcategory }),
    version: issue.version,
  };
};

const captureSnapshot = async (
  transaction: Prisma.TransactionClient,
  issueId: string,
  roomContextId: string,
  capturedAt: Date,
): Promise<void> => {
  const nodes: Prisma.FacilityIssueLocationSnapshotNodeCreateWithoutSnapshotInput[] = [];
  const chain: {
    context: {
      active: boolean;
      administrationReference: string;
      id: string;
      machineCode: string;
      type:
        | 'HOSPITAL'
        | 'BUILDING'
        | 'DEPARTMENT'
        | 'CLINIC'
        | 'FLOOR'
        | 'ROOM'
        | 'SERVICE_POINT'
        | 'UNIT'
        | 'LOCATION';
    };
    revision: {
      displayCode: string | null;
      id: string;
      nameAr: string;
      nameEn: string;
      nameTr: string;
      physicalParentContextId: string | null;
    };
  }[] = [];
  let currentId: string | null = roomContextId;
  const visited = new Set<string>();
  while (currentId !== null) {
    if (visited.has(currentId)) throw new Error('Facility issue context ancestry is cyclic.');
    visited.add(currentId);
    const context = await transaction.governedDistributionContext.findUnique({
      select: {
        active: true,
        administrationReference: true,
        id: true,
        machineCode: true,
        type: true,
      },
      where: { id: currentId },
    });
    const revision: {
      displayCode: string | null;
      id: string;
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
      throw new Error('Facility issue context snapshot is unavailable.');
    chain.push({ context, revision });
    currentId = revision.physicalParentContextId;
  }
  if (
    chain.some((item) => !item.context.active) ||
    chain.map((item) => item.context.type).join('/') !== 'ROOM/FLOOR/BUILDING/HOSPITAL'
  )
    throw new Error('Facility issue Room ancestry is invalid.');
  chain.reverse().forEach(({ context, revision }, sequence) =>
    nodes.push({
      contextReference: context.administrationReference,
      contextType: context.type,
      displayCode: revision.displayCode,
      machineCode: context.machineCode,
      nameAr: revision.nameAr,
      nameEn: revision.nameEn,
      nameTr: revision.nameTr,
      role: context.type as 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM',
      sequence,
      context: { connect: { id: context.id } },
      contextRevision: { connect: { id: revision.id } },
    }),
  );
  const assignment = await transaction.contextOwnershipAssignment.findFirst({
    include: { ownerContext: true },
    orderBy: { effectiveFrom: 'desc' },
    where: {
      roomContextId,
      effectiveFrom: { lte: capturedAt },
      OR: [{ effectiveTo: null }, { effectiveTo: { gt: capturedAt } }],
    },
  });
  let ownershipAssignmentId: string | undefined;
  if (assignment !== null) {
    const revision = await transaction.governedContextRevision.findFirst({
      orderBy: { effectiveFrom: 'desc' },
      where: {
        contextId: assignment.ownerContextId,
        effectiveFrom: { lte: capturedAt },
        OR: [{ effectiveTo: null }, { effectiveTo: { gt: capturedAt } }],
      },
    });
    if (revision === null) throw new Error('Facility issue owner snapshot is unavailable.');
    ownershipAssignmentId = assignment.id;
    nodes.push({
      contextReference: assignment.ownerContext.administrationReference,
      contextType: assignment.ownerContext.type,
      displayCode: revision.displayCode,
      machineCode: assignment.ownerContext.machineCode,
      nameAr: revision.nameAr,
      nameEn: revision.nameEn,
      nameTr: revision.nameTr,
      role: 'PRIMARY_OWNER',
      sequence: nodes.length,
      context: { connect: { id: assignment.ownerContext.id } },
      contextRevision: { connect: { id: revision.id } },
    });
  }
  await transaction.facilityIssueLocationSnapshot.create({
    data: {
      capturedAt,
      issue: { connect: { id: issueId } },
      nodes: { create: nodes },
      ...(ownershipAssignmentId === undefined
        ? {}
        : { ownershipAssignment: { connect: { id: ownershipAssignmentId } } }),
      schemaVersion: 1,
    },
  });
};

const priority = (
  category: FacilityIssueSubmission['category'],
  subcategory?: FacilityIssueSubmission['subcategory'],
): 'LOW' | 'NORMAL' | 'HIGH' =>
  subcategory === 'WATER_LEAK' || category === 'ELECTRICITY_LIGHTING'
    ? 'HIGH'
    : category === 'TV'
      ? 'LOW'
      : 'NORMAL';

export class PrismaFacilityIssueRepository implements FacilityIssueRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async submit(
    publicSourceReference: string,
    input: FacilityIssueSubmission,
    reportedAt: Date,
    correlationId: string,
    requestId: string,
  ): Promise<FacilityIssueAcknowledgement | undefined> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        return await this.client.$transaction(
          async (transaction) => {
            const source = await transaction.qrSource.findFirst({
              include: {
                bindings: { include: { governedContext: true }, where: { endedAt: null } },
              },
              where: { publicReference: publicSourceReference, removedAt: null, status: 'ACTIVE' },
            });
            if (source?.bindings.length !== 1) return undefined;
            const room = source.bindings[0]?.governedContext;
            if (room?.type !== 'ROOM' || !room.active) return undefined;
            await transaction.$queryRaw<readonly { acquired: number }[]>`
              SELECT 1::integer AS acquired
              FROM (SELECT pg_advisory_xact_lock(hashtextextended(${`${room.id}:${input.category}:${input.subcategory ?? '-'}`}, 0))) AS issue_lock
            `;
            const existing = await transaction.facilityIssue.findFirst({
              orderBy: { createdAt: 'asc' },
              where: {
                roomContextId: room.id,
                category: input.category,
                subcategory: input.subcategory ?? null,
                status: { in: [...activeStatuses] },
              },
            });
            const issue =
              existing ??
              (await transaction.facilityIssue.create({
                data: {
                  category: input.category,
                  createdAt: reportedAt,
                  priority: priority(input.category, input.subcategory),
                  roomContextId: room.id,
                  ...(input.description === undefined ? {} : { safeSummary: input.description }),
                  sourceChannel: 'ROOM_QR',
                  ...(input.subcategory === undefined ? {} : { subcategory: input.subcategory }),
                },
              }));
            if (existing === null)
              await captureSnapshot(transaction, issue.id, room.id, reportedAt);
            await transaction.facilityIssueOccurrence.create({
              data: {
                category: input.category,
                channel: 'ROOM_QR',
                ...(input.description === undefined ? {} : { description: input.description }),
                issueId: issue.id,
                qrSourceId: source.id,
                reportedAt,
                ...(input.subcategory === undefined ? {} : { subcategory: input.subcategory }),
              },
            });
            await transaction.integrationOutboxEvent.create({
              data: {
                aggregateId: issue.id,
                aggregateType: 'FacilityIssue',
                availableAt: reportedAt,
                eventType:
                  existing === null
                    ? 'FACILITY_ISSUE_CREATED'
                    : 'FACILITY_ISSUE_OCCURRENCE_REPORTED',
                payload: {
                  category: input.category,
                  issueReference: issue.administrationReference,
                  occurrenceLinked: existing !== null,
                },
              },
            });
            await appendAuditEvent(transaction, {
              action: 'FACILITY_ISSUE_REPORTED',
              actorType: 'PUBLIC',
              correlationId,
              eventId: randomUUID(),
              occurredAtUtc: reportedAt,
              outcome: 'SUCCESS',
              requestId,
              safeMetadata: { state: existing === null ? 'CREATED' : 'LINKED' },
              sourceChannel: 'PATIENT_WEB',
              targetId: issue.administrationReference,
              targetType: 'FacilityIssue',
            });
            return { outcome: existing === null ? 'CREATED' : 'ADDED_TO_EXISTING' };
          },
          { isolationLevel: 'Serializable' },
        );
      } catch (error: unknown) {
        const retryable =
          error instanceof Error &&
          'code' in error &&
          (error.code === 'P2002' || error.code === 'P2034');
        if (!retryable || attempt === 4) throw error;
        await new Promise<void>((resolve) => setTimeout(resolve, 10 * (attempt + 1)));
      }
    }
    throw new Error('Unreachable FacilityIssue submission retry state.');
  }

  public async findIssue(
    reference: string,
    locale: Locale,
  ): Promise<FacilityIssueDetail | undefined> {
    const issue = await this.client.facilityIssue.findUnique({
      include: issueInclude,
      where: { administrationReference: reference },
    });
    if (issue === null) return undefined;
    return {
      ...summary(issue, locale),
      history: issue.statusHistory.map((item) => ({
        from: item.previousStatus,
        occurredAt: item.occurredAt,
        ...(item.reason === null ? {} : { reason: item.reason }),
        to: item.newStatus,
      })),
      occurrences: issue.occurrences.map((item) => ({
        ...(item.description === null ? {} : { description: item.description }),
        reportedAt: item.reportedAt,
      })),
      scope: scope(issue),
    };
  }

  public async listIssues(
    query: FacilityIssueListQuery,
    scopes: readonly AuthorizationResourceScope[],
    global: boolean,
  ): Promise<FacilityIssuePage> {
    const issues = await this.client.facilityIssue.findMany({
      include: issueInclude,
      orderBy: { createdAt: 'desc' },
      where: query.status === undefined ? {} : { status: query.status },
    });
    return {
      items: issues
        .filter(
          (issue) =>
            global ||
            scopes.some((allowed) => {
              const actual = scope(issue);
              return (
                (allowed.departmentId !== undefined &&
                  allowed.departmentId === actual.departmentId) ||
                (allowed.unitId !== undefined && allowed.unitId === actual.unitId) ||
                allowed.contextIds?.some((id) => actual.contextIds?.includes(id) === true) === true
              );
            }),
        )
        .map((issue) => summary(issue, query.locale)),
    };
  }

  public async transition(
    input: FacilityIssueTransitionInput,
  ): Promise<FacilityIssueMutationResult> {
    const allowed: Readonly<Record<string, readonly string[]>> = {
      NEW: ['ACKNOWLEDGED', 'CANCELLED', 'DUPLICATE'],
      ACKNOWLEDGED: ['ASSIGNED', 'IN_PROGRESS', 'CANCELLED', 'DUPLICATE'],
      ASSIGNED: ['IN_PROGRESS', 'CANCELLED'],
      IN_PROGRESS: ['RESOLVED', 'CANCELLED'],
      RESOLVED: ['CLOSED'],
      CLOSED: [],
      CANCELLED: [],
      DUPLICATE: [],
    };
    return this.client.$transaction(async (transaction) => {
      const issue = await transaction.facilityIssue.findUnique({
        where: { administrationReference: input.issueReference },
      });
      if (issue === null) return 'NOT_FOUND';
      if (issue.version !== input.expectedVersion) return 'CONFLICT';
      if (!(allowed[issue.status]?.includes(input.targetStatus) ?? false)) return 'INVALID_STATE';
      const timestamps =
        input.targetStatus === 'ACKNOWLEDGED'
          ? { acknowledgedAt: input.occurredAt }
          : input.targetStatus === 'ASSIGNED'
            ? { assignedAt: input.occurredAt }
            : input.targetStatus === 'IN_PROGRESS'
              ? { startedAt: input.occurredAt }
              : input.targetStatus === 'RESOLVED'
                ? { resolvedAt: input.occurredAt }
                : input.targetStatus === 'CLOSED'
                  ? { closedAt: input.occurredAt }
                  : input.targetStatus === 'CANCELLED'
                    ? { cancelledAt: input.occurredAt }
                    : {};
      await transaction.facilityIssue.update({
        data: { ...timestamps, status: input.targetStatus, version: { increment: 1 } },
        where: { id: issue.id },
      });
      await transaction.facilityIssueStatusHistory.create({
        data: {
          actorId: input.actor.internalUserId,
          correlationId: input.correlationId,
          issueId: issue.id,
          newStatus: input.targetStatus,
          occurredAt: input.occurredAt,
          previousStatus: issue.status,
          ...(input.reason === undefined ? {} : { reason: input.reason }),
        },
      });
      await transaction.integrationOutboxEvent.create({
        data: {
          aggregateId: issue.id,
          aggregateType: 'FacilityIssue',
          availableAt: input.occurredAt,
          eventType: 'FACILITY_ISSUE_STATUS_CHANGED',
          payload: {
            from: issue.status,
            issueReference: issue.administrationReference,
            to: input.targetStatus,
          },
        },
      });
      await appendAuditEvent(transaction, {
        action: 'FACILITY_ISSUE_STATUS_CHANGED',
        actorId: input.actor.internalUserId,
        actorType: 'STAFF',
        authenticationStrength: input.actor.authenticationStrength,
        correlationId: input.correlationId,
        eventId: randomUUID(),
        occurredAtUtc: input.occurredAt,
        outcome: 'SUCCESS',
        requestId: input.requestId,
        safeMetadata: { state: input.targetStatus },
        sourceChannel: 'API',
        targetId: issue.administrationReference,
        targetType: 'FacilityIssue',
      });
      return 'APPLIED';
    });
  }
}
