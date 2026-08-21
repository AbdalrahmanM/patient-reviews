import { assertSafeAuthorizationAuditMetadata } from '@medar/security';
import type {
  BindQrSourcePersistenceInput,
  CreateQrSourcePersistenceInput,
  GovernedDistributionContextContract,
  Locale,
  ManageDistributionContextPersistenceInput,
  MutateRoomOwnershipPersistenceInput,
  PlaceQrSourcePersistenceInput,
  PublicSurveyManifest,
  PublicRoomLandingDescriptor,
  QrSourceBindingContract,
  QrSourceDetailContract,
  QrSourceMutationResult,
  QrSourcePageContract,
  QrSourcePageQuery,
  QrSourceRepository,
  RoomOwnershipContract,
  RemoveQrSourcesPersistenceInput,
  RotateQrSourceReferencePersistenceInput,
  SurveyAuditInput,
  TransitionQrSourcePersistenceInput,
  WithdrawSurveyVersionPersistenceInput,
} from '@medar/types';

import { appendAuditEvent } from './authorization.repository';
import {
  isAllowedNewContextParent,
  isGrandfatheredHierarchy,
  isPhysicalContextType,
} from './context-hierarchy';
import type { Prisma, PrismaClient } from './generated/prisma/client';

const isPrismaCode = (error: unknown, code: string): boolean =>
  error instanceof Error && 'code' in error && error.code === code;

const isSerializationFailure = (error: unknown): boolean =>
  isPrismaCode(error, 'P2034') ||
  (error instanceof Error &&
    (error.message.includes('TransactionWriteConflict') ||
      error.message.includes('40001') ||
      isSerializationFailure(error.cause)));

class QrSourceAuditPersistenceError extends Error {
  public constructor(cause: unknown) {
    super('Required QR source audit persistence failed.', { cause });
    this.name = 'QrSourceAuditPersistenceError';
  }
}

const appendRequiredAudit = async (
  transaction: Prisma.TransactionClient,
  input: SurveyAuditInput,
): Promise<void> => {
  try {
    assertSafeAuthorizationAuditMetadata(input.safeMetadata);
    await appendAuditEvent(transaction, input);
  } catch (error: unknown) {
    throw new QrSourceAuditPersistenceError(error);
  }
};

const serializableContextMutation = async <T>(
  client: PrismaClient,
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> => {
  const maximumAttempts = 5;
  for (let attempt = 0; attempt < maximumAttempts; attempt += 1) {
    try {
      return await client.$transaction(operation, { isolationLevel: 'Serializable' });
    } catch (error: unknown) {
      if (attempt < maximumAttempts - 1 && isSerializationFailure(error)) {
        await new Promise<void>((resolve) => setTimeout(resolve, 10 * (attempt + 1)));
        continue;
      }
      throw error;
    }
  }
  throw new Error('Unreachable serializable context mutation state.');
};

const lockContextIds = async (
  transaction: Prisma.TransactionClient,
  ids: readonly string[],
): Promise<void> => {
  const ordered = [...new Set(ids)].sort();
  if (ordered.length === 0) return;
  if (ordered.length === 1) {
    await transaction.$queryRaw`
      SELECT "id" FROM "governed_distribution_context"
      WHERE "id" = ${ordered[0]}::uuid
      FOR UPDATE
    `;
    return;
  }
  await transaction.$queryRaw`
    SELECT "id" FROM "governed_distribution_context"
    WHERE "id" = ${ordered[0]}::uuid OR "id" = ${ordered[1]}::uuid
    ORDER BY "id"
    FOR UPDATE
  `;
};

const createsHierarchyCycle = async (
  transaction: Prisma.TransactionClient,
  contextId: string,
  parentId: string,
): Promise<boolean> => {
  const rows = await transaction.$queryRaw<readonly { invalid: boolean }[]>`
    WITH RECURSIVE ancestry AS (
      SELECT "id", "parent_id", ARRAY["id"] AS path, false AS repeated
      FROM "governed_distribution_context" WHERE "id" = ${parentId}::uuid
      UNION
      SELECT parent."id", parent."parent_id", ancestry.path || parent."id",
             parent."id" = ANY(ancestry.path)
      FROM "governed_distribution_context" AS parent
      JOIN ancestry ON parent."id" = ancestry."parent_id"
      WHERE NOT ancestry.repeated
    )
    SELECT EXISTS(
      SELECT 1 FROM ancestry WHERE "id" = ${contextId}::uuid OR repeated
    ) AS invalid
  `;
  return rows[0]?.invalid ?? true;
};

const hasActivePhysicalDescendants = async (
  transaction: Prisma.TransactionClient,
  contextId: string,
): Promise<boolean> => {
  const rows = await transaction.$queryRaw<readonly { found: boolean }[]>`
    WITH RECURSIVE descendants AS (
      SELECT "id", "type", "active" FROM "governed_distribution_context"
      WHERE "parent_id" = ${contextId}::uuid
      UNION
      SELECT child."id", child."type", child."active"
      FROM "governed_distribution_context" AS child
      JOIN descendants ON child."parent_id" = descendants."id"
    )
    SELECT EXISTS(
      SELECT 1 FROM descendants
      WHERE "active" = true
        AND "type"::text IN ('HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT')
    ) AS found
  `;
  return rows[0]?.found ?? true;
};

const hasOperationalQrInPhysicalTree = async (
  transaction: Prisma.TransactionClient,
  contextId: string,
): Promise<boolean> => {
  const rows = await transaction.$queryRaw<readonly { found: boolean }[]>`
    WITH RECURSIVE physical_tree AS (
      SELECT "id" FROM "governed_distribution_context" WHERE "id" = ${contextId}::uuid
      UNION
      SELECT child."id"
      FROM "governed_distribution_context" AS child
      JOIN physical_tree ON child."parent_id" = physical_tree."id"
      WHERE child."type"::text IN ('HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT')
    )
    SELECT EXISTS(
      SELECT 1
      FROM "qr_source_binding" AS binding
      JOIN "qr_source" AS source ON source."id" = binding."qr_source_id"
      WHERE binding."context_id" IN (SELECT "id" FROM physical_tree)
        AND binding."ended_at" IS NULL
        AND source."removed_at" IS NULL
        AND source."status"::text IN ('ACTIVE', 'SUSPENDED')
    ) AS found
  `;
  return rows[0]?.found ?? true;
};

const appendContextRevision = async (
  transaction: Prisma.TransactionClient,
  input: ManageDistributionContextPersistenceInput,
  contextId: string,
  physicalParentContextId: string | null,
): Promise<void> => {
  const current = await transaction.governedContextRevision.findFirst({
    orderBy: { revision: 'desc' },
    where: { contextId, effectiveTo: null },
  });
  const effectiveFrom = new Date(Math.max(Date.now(), (current?.effectiveFrom.getTime() ?? 0) + 1));
  if (current !== null) {
    await transaction.governedContextRevision.update({
      data: { effectiveTo: effectiveFrom },
      where: { id: current.id },
    });
  }
  await transaction.governedContextRevision.create({
    data: {
      changeReason: current === null ? 'CONTEXT_CREATED' : 'CONTEXT_CONFIGURATION_CHANGED',
      contextId,
      createdById: input.actorId,
      ...(input.displayCode === undefined ? {} : { displayCode: input.displayCode }),
      effectiveFrom,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      nameTr: input.nameTr,
      ...(physicalParentContextId === null ? {} : { physicalParentContextId }),
      revision: (current?.revision ?? 0) + 1,
    },
  });
};

const lockSource = async (
  transaction: Prisma.TransactionClient,
  sourceId: string,
): Promise<void> => {
  await transaction.$queryRaw<readonly { acquired: number }[]>`
    SELECT 1::integer AS acquired
    FROM (SELECT pg_advisory_xact_lock(hashtextextended(${sourceId}, 0))) AS source_lock
  `;
};

const bindingContext = (binding: {
  readonly governedContext?: { readonly administrationReference: string } | null;
  readonly departmentReference: string | null;
  readonly floorReference: string | null;
  readonly locationReference: string | null;
  readonly unitReference: string | null;
}): QrSourceBindingContract['context'] => ({
  ...(binding.governedContext == null
    ? {}
    : { contextReference: binding.governedContext.administrationReference }),
  ...(binding.departmentReference === null
    ? {}
    : { departmentReference: binding.departmentReference }),
  ...(binding.floorReference === null ? {} : { floorReference: binding.floorReference }),
  ...(binding.locationReference === null ? {} : { locationReference: binding.locationReference }),
  ...(binding.unitReference === null ? {} : { unitReference: binding.unitReference }),
});

const toBinding = (binding: {
  readonly governedContext?: { readonly administrationReference: string } | null;
  readonly departmentReference: string | null;
  readonly effectiveFrom: Date;
  readonly endedAt: Date | null;
  readonly floorReference: string | null;
  readonly locationReference: string | null;
  readonly reason: QrSourceBindingContract['reason'];
  readonly surveyVersion: { readonly administrationReference: string };
  readonly unitReference: string | null;
}): QrSourceBindingContract => ({
  context: bindingContext(binding),
  effectiveFrom: binding.effectiveFrom,
  ...(binding.endedAt === null ? {} : { endedAt: binding.endedAt }),
  reason: binding.reason,
  surveyVersionReference: binding.surveyVersion.administrationReference,
});

const sourceInclude = {
  bindings: {
    include: {
      governedContext: { select: { administrationReference: true } },
      surveyVersion: { select: { administrationReference: true } },
    },
    orderBy: { effectiveFrom: 'desc' as const },
    where: { endedAt: null },
  },
} satisfies Prisma.QrSourceInclude;

type SourceRow = Prisma.QrSourceGetPayload<{ include: typeof sourceInclude }>;

const toSource = (source: SourceRow): QrSourceDetailContract => ({
  ...(source.activatedAt === null ? {} : { activatedAt: source.activatedAt }),
  ...(source.bindings[0] === undefined ? {} : { currentBinding: toBinding(source.bindings[0]) }),
  createdAt: source.createdAt,
  ...(source.lifecycleReason === null ? {} : { lifecycleReason: source.lifecycleReason }),
  machineCode: source.machineCode,
  publicReference: source.publicReference,
  reference: source.administrationReference,
  ...(source.retiredAt === null ? {} : { retiredAt: source.retiredAt }),
  status: source.status,
  ...(source.suspendedAt === null ? {} : { suspendedAt: source.suspendedAt }),
  updatedAt: source.updatedAt,
  version: source.version,
});

const publicVersionInclude = {
  conditionalPolicy: { include: { targetQuestion: { select: { code: true } } } },
  questions: {
    include: {
      options: { include: { translations: true }, orderBy: { displayOrder: 'asc' as const } },
      ratingConfiguration: { include: { labels: true } },
      translations: true,
    },
    orderBy: { displayOrder: 'asc' as const },
  },
  surveyTemplate: { select: { category: true, status: true } },
  translations: true,
} satisfies Prisma.SurveyVersionInclude;

type PublicVersionRow = Prisma.SurveyVersionGetPayload<{ include: typeof publicVersionInclude }>;

const toPublicManifest = (
  version: PublicVersionRow,
  publicReference: string,
  locale: Locale,
): PublicSurveyManifest | undefined => {
  const translation = version.translations.find((item) => item.locale === locale);
  if (translation === undefined) return undefined;
  const questions = version.questions.map((question) => {
    const questionTranslation = question.translations.find((item) => item.locale === locale);
    if (questionTranslation === undefined) return undefined;
    const options = question.options.map((option) => {
      const optionTranslation = option.translations.find((item) => item.locale === locale);
      return optionTranslation === undefined
        ? undefined
        : { code: option.code, isOther: option.isOther, label: optionTranslation.label };
    });
    if (options.some((option) => option === undefined)) return undefined;
    const labels =
      question.ratingConfiguration?.labels
        .filter((label) => label.locale === locale)
        .sort((left, right) => left.value - right.value)
        .map((label) => ({ label: label.label, value: label.value })) ?? [];
    if (question.type === 'RATING' && labels.length !== 5) return undefined;
    return {
      code: question.code,
      ...(questionTranslation.helpText === null ? {} : { helpText: questionTranslation.helpText }),
      options: options.filter((option) => option !== undefined),
      ratingLabels: labels,
      required: question.required,
      text: questionTranslation.text,
      type: question.type,
    };
  });
  if (questions.some((question) => question === undefined) || version.publishedAt === null) {
    return undefined;
  }
  return {
    category: version.surveyTemplate.category,
    ...(version.conditionalPolicy === null
      ? {}
      : {
          conditionalCommentPolicy: {
            maximumCharacters: version.conditionalPolicy.maximumCharacters as 1000,
            minimumCharacters: version.conditionalPolicy.minimumCharacters as 20,
            minimumWords: version.conditionalPolicy.minimumWords as 4,
            targetQuestionCode: version.conditionalPolicy.targetQuestion.code,
            threshold: version.conditionalPolicy.threshold,
          },
        }),
    ...(translation.description === null ? {} : { description: translation.description }),
    direction: locale === 'ar' ? 'rtl' : 'ltr',
    ...(translation.introductoryText === null
      ? {}
      : { introductoryText: translation.introductoryText }),
    locale,
    lowRatingValidationMessage: translation.lowRatingValidationMessage,
    publicSourceReference: publicReference,
    publishedAt: version.publishedAt,
    questions: questions.filter((question) => question !== undefined),
    surveyVersionReference: version.publicReference,
    thankYouMessage: translation.thankYouMessage,
    title: translation.title,
  };
};

export class PrismaQrSourceRepository implements QrSourceRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async listGovernedContexts(
    locale: Locale,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    return this.contexts(locale, true);
  }

  public async listAllGovernedContexts(
    locale: Locale,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    return this.contexts(locale, false);
  }

  private async contexts(
    locale: Locale,
    activeOnly: boolean,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    const rows = await this.client.governedDistributionContext.findMany({
      orderBy: [{ type: 'asc' }, { machineCode: 'asc' }],
      include: {
        parent: true,
        qrBindings: {
          include: { qrSource: true },
          where: { endedAt: null, qrSource: { removedAt: null } },
        },
      },
    });
    const labels = new Map(
      rows.map((row) => [
        row.id,
        locale === 'tr' ? row.nameTr : locale === 'ar' ? row.nameAr : row.nameEn,
      ]),
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const pathFor = (id: string, visited = new Set<string>()): string => {
      const row = byId.get(id);
      if (row === undefined || visited.has(id)) return '';
      visited.add(id);
      const label = labels.get(id) ?? row.machineCode;
      if (row.parentId === null) return label;
      const parent = pathFor(row.parentId, visited);
      return parent === '' ? label : `${parent} / ${label}`;
    };
    return rows
      .filter((row) => !activeOnly || row.active)
      .map((row) => {
        const qrBinding = row.qrBindings.toSorted((left, right) => {
          const priority = { ACTIVE: 0, SUSPENDED: 1, INACTIVE: 2, RETIRED: 3 } as const;
          return priority[left.qrSource.status] - priority[right.qrSource.status];
        })[0];
        return {
          active: row.active,
          code: row.machineCode,
          ...(row.departmentReference === null
            ? {}
            : { departmentReference: row.departmentReference }),
          ...(row.displayCode === null ? {} : { displayCode: row.displayCode }),
          label: locale === 'tr' ? row.nameTr : locale === 'ar' ? row.nameAr : row.nameEn,
          ...(isGrandfatheredHierarchy(row.type, row.parent?.type)
            ? { legacyHierarchy: true }
            : {}),
          nameAr: row.nameAr,
          nameEn: row.nameEn,
          nameTr: row.nameTr,
          path: pathFor(row.id),
          ...(row.parent === null ? {} : { parentReference: row.parent.administrationReference }),
          ...(qrBinding === undefined
            ? {}
            : {
                qrSourceReference: qrBinding.qrSource.administrationReference,
                qrStatus: qrBinding.qrSource.status,
              }),
          reference: row.administrationReference,
          type: row.type,
          version: row.version,
        };
      });
  }

  public async createGovernedContext(
    input: ManageDistributionContextPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    try {
      return await serializableContextMutation(this.client, async (transaction) => {
        const parent =
          input.parentReference === undefined
            ? null
            : await transaction.governedDistributionContext.findUnique({
                where: { administrationReference: input.parentReference },
              });
        if (input.parentReference !== undefined && parent === null) return 'CONTEXT_UNAVAILABLE';
        if (parent !== null && !parent.active) return 'CONTEXT_PARENT_INACTIVE';
        if (!isAllowedNewContextParent(input.type, parent?.type)) {
          return 'INVALID_CONTEXT_PARENT_TYPE';
        }
        if (parent !== null) await lockContextIds(transaction, [parent.id]);
        const created = await transaction.governedDistributionContext.create({
          data: {
            active: input.active,
            administrationReference: input.reference,
            ...(input.displayCode === undefined ? {} : { displayCode: input.displayCode }),
            machineCode: input.code,
            nameAr: input.nameAr,
            nameEn: input.nameEn,
            nameTr: input.nameTr,
            ...(parent === null ? {} : { parentId: parent.id }),
            type: input.type,
          },
        });
        await appendContextRevision(transaction, input, created.id, parent?.id ?? null);
        await appendRequiredAudit(transaction, input.audit);
        return 'APPLIED';
      });
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      throw error;
    }
  }

  public async updateGovernedContext(
    input: ManageDistributionContextPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return serializableContextMutation(this.client, async (transaction) => {
      const found = await transaction.governedDistributionContext.findUnique({
        where: { administrationReference: input.reference },
      });
      if (found === null) return 'NOT_FOUND';
      const parent =
        input.parentReference === undefined
          ? null
          : await transaction.governedDistributionContext.findUnique({
              where: { administrationReference: input.parentReference },
            });
      if (input.parentReference !== undefined && parent === null) return 'CONTEXT_UNAVAILABLE';
      await lockContextIds(transaction, [found.id, ...(parent === null ? [] : [parent.id])]);
      const current = await transaction.governedDistributionContext.findUniqueOrThrow({
        where: { id: found.id },
      });
      if (input.expectedVersion === undefined || current.version !== input.expectedVersion) {
        return 'STALE_CONTEXT_VERSION';
      }
      if (current.machineCode !== input.code || current.type !== input.type) {
        return 'CONTEXT_IDENTITY_IMMUTABLE';
      }
      const parentChanged = current.parentId !== (parent?.id ?? null);
      if (parent !== null && !parent.active) return 'CONTEXT_PARENT_INACTIVE';
      if (
        parent !== null &&
        (parent.id === current.id ||
          (await createsHierarchyCycle(transaction, current.id, parent.id)))
      ) {
        return 'CONTEXT_HIERARCHY_CYCLE';
      }
      if (parentChanged && !isAllowedNewContextParent(input.type, parent?.type)) {
        return 'INVALID_CONTEXT_PARENT_TYPE';
      }
      if (!input.active && current.active && isPhysicalContextType(current.type)) {
        if (await hasActivePhysicalDescendants(transaction, current.id)) {
          return 'CONTEXT_HAS_ACTIVE_DESCENDANTS';
        }
      }
      if (!input.active && current.active && current.type === 'ROOM') {
        const activeOwnership = await transaction.contextOwnershipAssignment.findFirst({
          where: { roomContextId: current.id, effectiveTo: null },
        });
        if (activeOwnership !== null) return 'ROOM_HAS_ACTIVE_OWNERSHIP';
      }
      if (!input.active && current.active) {
        if (await hasOperationalQrInPhysicalTree(transaction, current.id)) {
          return 'CONTEXT_HAS_ACTIVE_QR';
        }
      }
      const revisionChanged =
        current.displayCode !== (input.displayCode ?? null) ||
        current.nameAr !== input.nameAr ||
        current.nameEn !== input.nameEn ||
        current.nameTr !== input.nameTr ||
        parentChanged;
      await transaction.governedDistributionContext.update({
        data: {
          active: input.active,
          displayCode: input.displayCode ?? null,
          nameAr: input.nameAr,
          nameEn: input.nameEn,
          nameTr: input.nameTr,
          parentId: parent?.id ?? null,
          version: { increment: 1 },
        },
        where: { id: current.id },
      });
      if (revisionChanged) {
        await appendContextRevision(transaction, input, current.id, parent?.id ?? null);
      }
      await appendRequiredAudit(transaction, input.audit);
      return 'APPLIED';
    });
  }

  public async findCurrentRoomOwner(
    reference: string,
    locale: Locale,
  ): Promise<RoomOwnershipContract | undefined> {
    const assignment = await this.client.contextOwnershipAssignment.findFirst({
      include: { ownerContext: true },
      where: {
        effectiveFrom: { lte: new Date() },
        OR: [{ effectiveTo: null }, { effectiveTo: { gt: new Date() } }],
        roomContext: { administrationReference: reference, type: 'ROOM' },
      },
      orderBy: { effectiveFrom: 'desc' },
    });
    if (assignment === null) return undefined;
    const owner = assignment.ownerContext;
    if (owner.type !== 'DEPARTMENT' && owner.type !== 'CLINIC' && owner.type !== 'UNIT') {
      return undefined;
    }
    return {
      assignmentReference: assignment.administrationReference,
      effectiveFrom: assignment.effectiveFrom,
      ...(assignment.effectiveTo === null ? {} : { effectiveTo: assignment.effectiveTo }),
      owner: {
        label: locale === 'tr' ? owner.nameTr : locale === 'ar' ? owner.nameAr : owner.nameEn,
        reference: owner.administrationReference,
        type: owner.type,
      },
      version: assignment.version,
    };
  }

  public async assignRoomOwner(
    input: MutateRoomOwnershipPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    try {
      return await serializableContextMutation(this.client, async (transaction) => {
        const room = await transaction.governedDistributionContext.findUnique({
          where: { administrationReference: input.roomReference },
        });
        if (room === null) return 'NOT_FOUND';
        const owner =
          input.ownerReference === undefined
            ? null
            : await transaction.governedDistributionContext.findUnique({
                where: { administrationReference: input.ownerReference },
              });
        if (owner === null) return 'CONTEXT_UNAVAILABLE';
        await lockContextIds(transaction, [room.id, owner.id]);
        const currentRoom = await transaction.governedDistributionContext.findUniqueOrThrow({
          where: { id: room.id },
        });
        if (currentRoom.version !== input.expectedContextVersion) return 'STALE_CONTEXT_VERSION';
        if (currentRoom.type !== 'ROOM') return 'OWNERSHIP_SUBJECT_NOT_ROOM';
        if (!currentRoom.active) return 'CONTEXT_UNAVAILABLE';
        if (owner.type !== 'DEPARTMENT' && owner.type !== 'CLINIC' && owner.type !== 'UNIT') {
          return 'INVALID_ROOM_OWNER_TYPE';
        }
        if (!owner.active) return 'ROOM_OWNER_INACTIVE';
        const existing = await transaction.contextOwnershipAssignment.findFirst({
          where: { roomContextId: room.id, effectiveTo: null },
        });
        if (existing !== null) {
          if (input.changedAt.getTime() <= existing.effectiveFrom.getTime()) {
            return 'ROOM_OWNERSHIP_OVERLAP';
          }
          await transaction.contextOwnershipAssignment.update({
            data: { effectiveTo: input.changedAt, version: { increment: 1 } },
            where: { id: existing.id },
          });
        }
        await transaction.contextOwnershipAssignment.create({
          data: {
            changeReason: input.reason,
            createdById: input.actorId,
            effectiveFrom: input.changedAt,
            ownerContextId: owner.id,
            roomContextId: room.id,
          },
        });
        await transaction.governedDistributionContext.update({
          data: { version: { increment: 1 } },
          where: { id: room.id },
        });
        await appendRequiredAudit(transaction, input.audit);
        return 'APPLIED';
      });
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        error.message.includes('context_ownership_assignment_no_overlap')
      ) {
        return 'ROOM_OWNERSHIP_OVERLAP';
      }
      throw error;
    }
  }

  public async endRoomOwner(
    input: MutateRoomOwnershipPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return serializableContextMutation(this.client, async (transaction) => {
      const room = await transaction.governedDistributionContext.findUnique({
        where: { administrationReference: input.roomReference },
      });
      if (room === null) return 'NOT_FOUND';
      await lockContextIds(transaction, [room.id]);
      const currentRoom = await transaction.governedDistributionContext.findUniqueOrThrow({
        where: { id: room.id },
      });
      if (currentRoom.version !== input.expectedContextVersion) return 'STALE_CONTEXT_VERSION';
      if (currentRoom.type !== 'ROOM') return 'OWNERSHIP_SUBJECT_NOT_ROOM';
      const existing = await transaction.contextOwnershipAssignment.findFirst({
        where: { roomContextId: room.id, effectiveTo: null },
      });
      if (existing === null) return 'ROOM_OWNERSHIP_NOT_FOUND';
      if (input.changedAt.getTime() <= existing.effectiveFrom.getTime()) {
        return 'ROOM_OWNERSHIP_OVERLAP';
      }
      await transaction.contextOwnershipAssignment.update({
        data: { effectiveTo: input.changedAt, version: { increment: 1 } },
        where: { id: existing.id },
      });
      await transaction.governedDistributionContext.update({
        data: { version: { increment: 1 } },
        where: { id: room.id },
      });
      await appendRequiredAudit(transaction, input.audit);
      return 'APPLIED';
    });
  }

  public async appendQrSourceAudit(input: SurveyAuditInput): Promise<void> {
    await this.client.$transaction(async (transaction) => appendRequiredAudit(transaction, input));
  }

  public async listSources(query: QrSourcePageQuery): Promise<QrSourcePageContract> {
    const rows = await this.client.qrSource.findMany({
      include: sourceInclude,
      orderBy: { administrationReference: 'asc' },
      ...(query.cursor === undefined
        ? {}
        : { cursor: { administrationReference: query.cursor }, skip: 1 }),
      take: query.limit + 1,
      where: { removedAt: null, ...(query.status === undefined ? {} : { status: query.status }) },
    });
    const hasMore = rows.length > query.limit;
    const items = rows.slice(0, query.limit).map(toSource);
    const last = items.at(-1);
    return {
      items,
      ...(hasMore && last !== undefined ? { nextCursor: last.reference } : {}),
    };
  }

  public async findSource(reference: string): Promise<QrSourceDetailContract | undefined> {
    const source = await this.client.qrSource.findUnique({
      include: sourceInclude,
      where: { administrationReference: reference, removedAt: null },
    });
    return source === null ? undefined : toSource(source);
  }

  public async findBindingHistory(
    reference: string,
  ): Promise<readonly QrSourceBindingContract[] | undefined> {
    const source = await this.client.qrSource.findUnique({
      select: {
        bindings: {
          include: { surveyVersion: { select: { administrationReference: true } } },
          orderBy: { effectiveFrom: 'desc' },
        },
      },
      where: { administrationReference: reference },
    });
    return source === null ? undefined : source.bindings.map(toBinding);
  }

  public async createSource(
    input: CreateQrSourcePersistenceInput,
  ): Promise<QrSourceMutationResult> {
    try {
      await this.client.$transaction(async (transaction) => {
        await transaction.qrSource.create({
          data: {
            administrationReference: input.administrationReference,
            createdAt: input.createdAt,
            createdById: input.createdById,
            lastModifiedById: input.createdById,
            machineCode: input.machineCode,
            publicReference: input.publicReference,
            updatedAt: input.createdAt,
          },
        });
        await appendRequiredAudit(transaction, input.audit);
      });
      return 'APPLIED';
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      throw error;
    }
  }

  public async placeSource(input: PlaceQrSourcePersistenceInput): Promise<QrSourceMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const source = await transaction.qrSource.findUnique({
            where: { administrationReference: input.sourceReference },
          });
          if (source === null) return 'NOT_FOUND';
          await lockSource(transaction, source.id);
          const current = await transaction.qrSource.findUniqueOrThrow({
            where: { id: source.id },
          });
          if (current.version !== input.expectedVersion) return 'CONFLICT';
          if (current.status === 'RETIRED') return 'INVALID_STATE';
          const room = await transaction.governedDistributionContext.findFirst({
            include: { parent: { include: { parent: { include: { parent: true } } } } },
            where: { active: true, administrationReference: input.contextReference, type: 'ROOM' },
          });
          if (
            room === null ||
            !room.parent?.active ||
            room.parent.type !== 'FLOOR' ||
            !room.parent.parent?.active ||
            room.parent.parent.type !== 'BUILDING' ||
            !room.parent.parent.parent?.active ||
            room.parent.parent.parent.type !== 'HOSPITAL'
          )
            return 'CONTEXT_UNAVAILABLE';
          const owner = await transaction.contextOwnershipAssignment.findFirst({
            where: {
              effectiveFrom: { lte: input.effectiveFrom },
              OR: [{ effectiveTo: null }, { effectiveTo: { gt: input.effectiveFrom } }],
              roomContextId: room.id,
            },
          });
          if (owner === null) return 'ROOM_OWNER_REQUIRED';
          await transaction.$queryRaw<readonly { acquired: number }[]>`
            SELECT 1::integer AS acquired
            FROM (SELECT pg_advisory_xact_lock(hashtextextended(${room.id}, 0))) AS placement_lock
          `;
          const existing = await transaction.qrSourcePlacement.findFirst({
            where: { endedAt: null, qrSourceId: current.id },
          });
          if (existing?.contextId === room.id) {
            await appendRequiredAudit(transaction, input.audit);
            return 'APPLIED';
          }
          if (existing !== null) return 'CONFLICT';
          await transaction.qrSourcePlacement.create({
            data: {
              contextId: room.id,
              createdById: input.createdById,
              effectiveFrom: input.effectiveFrom,
              qrSourceId: current.id,
            },
          });
          await transaction.qrSource.update({
            data: {
              lastModifiedById: input.createdById,
              updatedAt: input.effectiveFrom,
              version: { increment: 1 },
            },
            where: { id: current.id },
          });
          await appendRequiredAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002') || isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async bindSource(input: BindQrSourcePersistenceInput): Promise<QrSourceMutationResult> {
    try {
      return await this.client.$transaction(
        async (transaction) => {
          const source = await transaction.qrSource.findUnique({
            where: { administrationReference: input.sourceReference },
          });
          if (source === null) return 'NOT_FOUND';
          await lockSource(transaction, source.id);
          const current = await transaction.qrSource.findUniqueOrThrow({
            where: { id: source.id },
          });
          if (current.version !== input.expectedVersion) return 'CONFLICT';
          if (current.status === 'RETIRED') return 'INVALID_STATE';
          const surveyVersion = await transaction.surveyVersion.findFirst({
            include: { surveyTemplate: { select: { status: true } } },
            where: { administrationReference: input.surveyVersionReference },
          });
          if (
            surveyVersion?.status !== 'PUBLISHED' ||
            surveyVersion.surveyTemplate.status !== 'ACTIVE'
          ) {
            return 'VERSION_UNAVAILABLE';
          }
          const requestedContext =
            input.context.contextReference === undefined
              ? input.context.departmentReference === undefined
                ? input.context.unitReference === undefined
                  ? input.context.floorReference === undefined
                    ? input.context.locationReference === undefined
                      ? undefined
                      : { reference: input.context.locationReference, type: 'LOCATION' as const }
                    : { reference: input.context.floorReference, type: 'FLOOR' as const }
                  : { reference: input.context.unitReference, type: 'UNIT' as const }
                : { reference: input.context.departmentReference, type: 'DEPARTMENT' as const }
              : { reference: input.context.contextReference };
          if (requestedContext === undefined) return 'CONTEXT_UNAVAILABLE';
          const governedContext = await transaction.governedDistributionContext.findFirst({
            where: {
              active: true,
              administrationReference: requestedContext.reference,
              ...('type' in requestedContext ? { type: requestedContext.type } : {}),
            },
          });
          if (governedContext === null) return 'CONTEXT_UNAVAILABLE';
          if (governedContext.type === 'ROOM') {
            const owner = await transaction.contextOwnershipAssignment.findFirst({
              where: {
                effectiveFrom: { lte: input.effectiveFrom },
                OR: [{ effectiveTo: null }, { effectiveTo: { gt: input.effectiveFrom } }],
                roomContextId: governedContext.id,
              },
            });
            if (owner === null) return 'ROOM_OWNER_REQUIRED';
          }
          const currentPlacement = await transaction.qrSourcePlacement.findFirst({
            where: { endedAt: null, qrSourceId: current.id },
          });
          if (currentPlacement?.contextId !== governedContext.id) {
            await transaction.qrSourcePlacement.updateMany({
              data: { endedAt: input.effectiveFrom },
              where: { endedAt: null, qrSourceId: current.id },
            });
            await transaction.qrSourcePlacement.create({
              data: {
                contextId: governedContext.id,
                createdById: input.createdById,
                effectiveFrom: input.effectiveFrom,
                qrSourceId: current.id,
              },
            });
          }
          await transaction.$queryRaw<readonly { acquired: number }[]>`
            SELECT 1::integer AS acquired
            FROM (SELECT pg_advisory_xact_lock(hashtextextended(
              ${`${surveyVersion.id}:${governedContext.id}`}, 0
            ))) AS duplicate_lock
          `;
          const duplicate = await transaction.qrSourceBinding.findFirst({
            where: {
              contextId: governedContext.id,
              endedAt: null,
              qrSource: {
                id: { not: current.id },
                removedAt: null,
                status: { in: ['ACTIVE', 'INACTIVE', 'SUSPENDED'] },
              },
              surveyVersionId: surveyVersion.id,
            },
          });
          if (duplicate !== null) return 'DUPLICATE';
          await transaction.qrSourceBinding.updateMany({
            data: { endedAt: input.effectiveFrom },
            where: { endedAt: null, qrSourceId: current.id },
          });
          await transaction.qrSourceBinding.create({
            data: {
              createdById: input.createdById,
              contextId: governedContext.id,
              ...(governedContext.type === 'DEPARTMENT'
                ? { departmentReference: governedContext.administrationReference }
                : governedContext.departmentReference === null
                  ? {}
                  : { departmentReference: governedContext.departmentReference }),
              effectiveFrom: input.effectiveFrom,
              ...(governedContext.type === 'FLOOR'
                ? { floorReference: governedContext.administrationReference }
                : {}),
              ...(governedContext.type === 'LOCATION'
                ? { locationReference: governedContext.administrationReference }
                : {}),
              qrSourceId: current.id,
              reason: input.reason,
              surveyVersionId: surveyVersion.id,
              ...(governedContext.type === 'UNIT'
                ? { unitReference: governedContext.administrationReference }
                : {}),
            },
          });
          await transaction.qrSource.update({
            data: {
              lastModifiedById: input.createdById,
              updatedAt: input.effectiveFrom,
              version: { increment: 1 },
            },
            where: { id: current.id },
          });
          await appendRequiredAudit(transaction, input.audit);
          return 'APPLIED';
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002') || isPrismaCode(error, 'P2034')) return 'CONFLICT';
      throw error;
    }
  }

  public async transitionSource(
    input: TransitionQrSourcePersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.client.$transaction(async (transaction) => {
      const source = await transaction.qrSource.findUnique({
        where: { administrationReference: input.sourceReference },
      });
      if (source === null) return 'NOT_FOUND';
      await lockSource(transaction, source.id);
      const current = await transaction.qrSource.findUniqueOrThrow({ where: { id: source.id } });
      if (current.version !== input.expectedVersion) return 'CONFLICT';
      if (current.status === 'RETIRED') return 'INVALID_STATE';
      if (input.targetStatus === 'SUSPENDED' && current.status !== 'ACTIVE') return 'INVALID_STATE';
      if (input.targetStatus === 'ACTIVE') {
        if (current.status !== 'INACTIVE' && current.status !== 'SUSPENDED') return 'INVALID_STATE';
        const validBindings = await transaction.qrSourceBinding.count({
          where: {
            endedAt: null,
            qrSourceId: current.id,
            surveyVersion: { status: 'PUBLISHED', surveyTemplate: { status: 'ACTIVE' } },
          },
        });
        const validPlacements = await transaction.qrSourcePlacement.count({
          where: { context: { active: true }, endedAt: null, qrSourceId: current.id },
        });
        if (validBindings !== 1 && validPlacements !== 1) return 'VERSION_UNAVAILABLE';
      }
      const data =
        input.targetStatus === 'ACTIVE'
          ? {
              activatedAt: current.activatedAt ?? input.modifiedAt,
              lifecycleReason: input.reason,
              status: 'ACTIVE' as const,
              suspendedAt: null,
            }
          : input.targetStatus === 'SUSPENDED'
            ? {
                lifecycleReason: input.reason,
                status: 'SUSPENDED' as const,
                suspendedAt: input.modifiedAt,
              }
            : {
                lifecycleReason: input.reason,
                retiredAt: input.modifiedAt,
                status: 'RETIRED' as const,
              };
      await transaction.qrSource.update({
        data: {
          ...data,
          lastModifiedById: input.modifiedById,
          updatedAt: input.modifiedAt,
          version: { increment: 1 },
        },
        where: { id: current.id },
      });
      if (input.targetStatus === 'RETIRED') {
        await transaction.qrSourcePlacement.updateMany({
          data: { endedAt: input.modifiedAt },
          where: { endedAt: null, qrSourceId: current.id },
        });
      }
      await appendRequiredAudit(transaction, input.audit);
      return 'APPLIED';
    });
  }

  public async removeSources(
    input: RemoveQrSourcesPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.client.$transaction(
      async (transaction) => {
        const references = [...new Set(input.sourceReferences)].sort();
        const sources = await transaction.qrSource.findMany({
          where: { administrationReference: { in: references }, removedAt: null },
        });
        if (sources.length !== references.length) return 'NOT_FOUND';
        for (const source of sources.sort((left, right) => left.id.localeCompare(right.id))) {
          await lockSource(transaction, source.id);
        }
        const current = await transaction.qrSource.findMany({
          where: { administrationReference: { in: references }, removedAt: null },
        });
        if (
          current.length !== references.length ||
          current.some(
            (source) =>
              source.status === 'ACTIVE' ||
              input.expectedVersions[source.administrationReference] !== source.version,
          )
        )
          return 'CONFLICT';
        const ids = current.map((source) => source.id);
        await transaction.qrSourceBinding.updateMany({
          data: { endedAt: input.removedAt },
          where: { endedAt: null, qrSourceId: { in: ids } },
        });
        for (const source of current) {
          await transaction.qrSource.update({
            data: {
              lastModifiedById: input.modifiedById,
              lifecycleReason: 'ADMINISTRATIVE',
              removedAt: input.removedAt,
              retiredAt: source.retiredAt ?? input.removedAt,
              status: 'RETIRED',
              updatedAt: input.removedAt,
              version: { increment: 1 },
            },
            where: { id: source.id },
          });
        }
        for (const event of input.audits) await appendRequiredAudit(transaction, event);
        return 'APPLIED';
      },
      { isolationLevel: 'Serializable' },
    );
  }

  public async rotatePublicReference(
    input: RotateQrSourceReferencePersistenceInput,
  ): Promise<QrSourceMutationResult> {
    try {
      return await this.client.$transaction(async (transaction) => {
        const source = await transaction.qrSource.findUnique({
          where: { administrationReference: input.sourceReference },
        });
        if (source === null) return 'NOT_FOUND';
        await lockSource(transaction, source.id);
        const current = await transaction.qrSource.findUniqueOrThrow({ where: { id: source.id } });
        if (current.version !== input.expectedVersion) return 'CONFLICT';
        if (current.status === 'RETIRED') return 'INVALID_STATE';
        await transaction.qrSource.update({
          data: {
            lastModifiedById: input.modifiedById,
            publicReference: input.newPublicReference,
            updatedAt: input.modifiedAt,
            version: { increment: 1 },
          },
          where: { id: current.id },
        });
        await appendRequiredAudit(transaction, input.audit);
        return 'APPLIED';
      });
    } catch (error: unknown) {
      if (isPrismaCode(error, 'P2002')) return 'DUPLICATE';
      throw error;
    }
  }

  public async findPublicManifest(
    publicReference: string,
    locale: Locale,
  ): Promise<PublicSurveyManifest | undefined> {
    const source = await this.client.qrSource.findFirst({
      select: {
        bindings: {
          select: { surveyVersion: { include: publicVersionInclude } },
          where: {
            endedAt: null,
            surveyVersion: { status: 'PUBLISHED', surveyTemplate: { status: 'ACTIVE' } },
          },
        },
      },
      where: { publicReference, removedAt: null, status: 'ACTIVE' },
    });
    if (source?.bindings.length !== 1) return undefined;
    const binding = source.bindings[0];
    return binding === undefined
      ? undefined
      : toPublicManifest(binding.surveyVersion, publicReference, locale);
  }

  public async findPublicRoomLanding(
    publicReference: string,
    locale: Locale,
  ): Promise<PublicRoomLandingDescriptor | undefined> {
    interface LandingRow {
      readonly active: boolean;
      readonly depth: number;
      readonly displayCode: string | null;
      readonly nameAr: string;
      readonly nameEn: string;
      readonly nameTr: string;
      readonly surveyAvailable: boolean;
      readonly type: string;
    }
    const rows = await this.client.$queryRaw<readonly LandingRow[]>`
      WITH RECURSIVE current_context AS (
        SELECT context."id", context."type"::text AS "type", context."active",
               revision."physical_parent_context_id" AS "parentId",
               revision."display_code" AS "displayCode", revision."name_tr" AS "nameTr",
               revision."name_ar" AS "nameAr", revision."name_en" AS "nameEn",
               COALESCE(version."status"::text = 'PUBLISHED' AND template."status"::text = 'ACTIVE', false) AS "surveyAvailable"
        FROM "qr_source" AS source
        JOIN "qr_source_placement" AS placement
          ON placement."qr_source_id" = source."id" AND placement."ended_at" IS NULL
        JOIN "governed_distribution_context" AS context ON context."id" = placement."context_id"
        JOIN "governed_context_revision" AS revision
          ON revision."context_id" = context."id" AND revision."effective_to" IS NULL
        LEFT JOIN "qr_source_binding" AS binding
          ON binding."qr_source_id" = source."id" AND binding."ended_at" IS NULL
        LEFT JOIN "survey_version" AS version ON version."id" = binding."survey_version_id"
        LEFT JOIN "survey_template" AS template ON template."id" = version."survey_template_id"
        WHERE source."public_reference" = ${publicReference}
          AND source."removed_at" IS NULL AND source."status"::text = 'ACTIVE'
      ), ancestry AS (
        SELECT current_context."id", current_context."type", current_context."active",
               current_context."parentId", current_context."displayCode", current_context."nameTr",
               current_context."nameAr", current_context."nameEn",
               current_context."surveyAvailable", 0 AS "depth", ARRAY[current_context."id"] AS path
        FROM current_context
        UNION ALL
        SELECT parent."id", parent."type"::text, parent."active",
               revision."physical_parent_context_id", revision."display_code", revision."name_tr",
               revision."name_ar", revision."name_en", ancestry."surveyAvailable",
               ancestry."depth" + 1, ancestry.path || parent."id"
        FROM ancestry
        JOIN "governed_distribution_context" AS parent ON parent."id" = ancestry."parentId"
        JOIN "governed_context_revision" AS revision
          ON revision."context_id" = parent."id" AND revision."effective_to" IS NULL
        WHERE ancestry."depth" < 3 AND NOT parent."id" = ANY(ancestry.path)
      )
      SELECT "type", "active", "displayCode", "nameTr", "nameAr", "nameEn",
             "surveyAvailable", "depth" FROM ancestry ORDER BY "depth"
    `;
    if (
      rows.length !== 4 ||
      rows.some((row) => !row.active) ||
      rows.map((row) => row.type).join('/') !== 'ROOM/FLOOR/BUILDING/HOSPITAL'
    )
      return undefined;
    const localized = (row: LandingRow): string =>
      (locale === 'tr' ? row.nameTr : locale === 'ar' ? row.nameAr : row.nameEn).trim();
    const display = (row: LandingRow): string => {
      const code = row.displayCode?.trim();
      return code === undefined || code.length === 0 ? localized(row) : code;
    };
    const [room, floor, building, hospital] = rows;
    if (
      room === undefined ||
      floor === undefined ||
      building === undefined ||
      hospital === undefined
    )
      return undefined;
    return {
      capabilities: {
        facilityIssue: { state: 'AVAILABLE' },
        survey: { state: room.surveyAvailable ? 'AVAILABLE' : 'UNAVAILABLE' },
      },
      direction: locale === 'ar' ? 'rtl' : 'ltr',
      display: {
        building: display(building),
        floor: display(floor),
        hospital: localized(hospital),
        room: display(room),
      },
      kind: 'ROOM',
      locale,
      publicSourceReference: publicReference,
    };
  }

  public async withdrawSurveyVersion(
    input: WithdrawSurveyVersionPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.client.$transaction(async (transaction) => {
      const version = await transaction.surveyVersion.findUnique({
        where: { administrationReference: input.versionReference },
      });
      if (version === null) return 'NOT_FOUND';
      await transaction.$queryRaw<readonly { acquired: number }[]>`
        SELECT 1::integer AS acquired
        FROM (SELECT pg_advisory_xact_lock(hashtextextended(${version.surveyTemplateId}, 0))) AS survey_lock
      `;
      const current = await transaction.surveyVersion.findUniqueOrThrow({
        where: { id: version.id },
      });
      if (current.version !== input.expectedVersion) return 'CONFLICT';
      if (current.status !== 'PUBLISHED' || current.contentHash === null) return 'INVALID_STATE';
      if (input.audit.actorId === undefined) {
        throw new Error('Survey withdrawal requires a staff actor.');
      }
      await transaction.surveyVersion.update({
        data: {
          status: 'WITHDRAWN',
          updatedAt: input.withdrawnAt,
          version: { increment: 1 },
          withdrawnAt: input.withdrawnAt,
        },
        where: { id: current.id },
      });
      await transaction.surveyPublicationRecord.create({
        data: {
          action: 'WITHDRAWN',
          actorId: input.audit.actorId,
          contentHash: current.contentHash,
          correlationId: input.audit.correlationId,
          ...(input.note === undefined ? {} : { note: input.note }),
          occurredAtUtc: input.withdrawnAt,
          surveyVersionId: current.id,
        },
      });
      await appendRequiredAudit(transaction, input.audit);
      await appendRequiredAudit(transaction, input.bindingsAudit);
      return 'APPLIED';
    });
  }
}
