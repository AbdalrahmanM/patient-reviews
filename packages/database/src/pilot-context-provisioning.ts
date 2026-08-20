import { randomUUID } from 'node:crypto';

import type { GovernedContextType } from '@medar/types';

import { appendAuditEvent } from './authorization.repository';
import { isAllowedNewContextParent } from './context-hierarchy';
import { createPrismaClient } from './prisma-client';

export interface PilotContextProvisioningInput {
  readonly databaseUrl: string;
  readonly departmentReference?: string;
  readonly machineCode: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly nameTr: string;
  readonly parentReference?: string;
  readonly type: GovernedContextType;
}

const codePattern = /^[a-z][a-z0-9_]{2,79}$/u;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export const provisionPilotContext = async (
  input: PilotContextProvisioningInput,
): Promise<{ readonly created: boolean; readonly reference: string }> => {
  if (!codePattern.test(input.machineCode)) throw new Error('Machine code is invalid.');
  if ([input.nameTr, input.nameAr, input.nameEn].some((name) => name.trim().length === 0)) {
    throw new Error('TR, AR, and EN names are required.');
  }
  if (input.departmentReference !== undefined && !uuidPattern.test(input.departmentReference)) {
    throw new Error('Department reference must be a UUID.');
  }
  if (input.parentReference !== undefined && !uuidPattern.test(input.parentReference)) {
    throw new Error('Parent reference must be a UUID.');
  }
  const client = createPrismaClient(input.databaseUrl);
  try {
    return await client.$transaction(async (transaction) => {
      const existing = await transaction.governedDistributionContext.findUnique({
        where: { machineCode: input.machineCode },
      });
      if (existing !== null) {
        if (
          existing.type !== input.type ||
          existing.nameTr !== input.nameTr ||
          existing.nameAr !== input.nameAr ||
          existing.nameEn !== input.nameEn ||
          existing.departmentReference !== (input.departmentReference ?? null)
        ) {
          throw new Error('A different governed context already uses this machine code.');
        }
        return { created: false, reference: existing.administrationReference };
      }
      const reference = randomUUID();
      const parent =
        input.parentReference === undefined
          ? null
          : await transaction.governedDistributionContext.findUnique({
              where: { administrationReference: input.parentReference },
            });
      if (input.parentReference !== undefined && parent === null)
        throw new Error('Parent context was not found.');
      if (!isAllowedNewContextParent(input.type, parent?.type)) {
        throw new Error('INVALID_CONTEXT_PARENT_TYPE');
      }
      const created = await transaction.governedDistributionContext.create({
        data: {
          administrationReference: reference,
          ...(input.departmentReference === undefined
            ? {}
            : { departmentReference: input.departmentReference }),
          machineCode: input.machineCode,
          nameAr: input.nameAr,
          nameEn: input.nameEn,
          nameTr: input.nameTr,
          ...(parent === null ? {} : { parentId: parent.id }),
          type: input.type,
        },
      });
      await transaction.governedContextRevision.create({
        data: {
          changeReason: 'PILOT_CONTEXT_BOOTSTRAP',
          contextId: created.id,
          effectiveFrom: created.createdAt,
          nameAr: created.nameAr,
          nameEn: created.nameEn,
          nameTr: created.nameTr,
          ...(parent === null ? {} : { physicalParentContextId: parent.id }),
          revision: 1,
        },
      });
      const eventId = randomUUID();
      await appendAuditEvent(transaction, {
        action: 'ORGANIZATION_PILOT_DISTRIBUTION_CONTEXT_PROVISIONED',
        actorType: 'SYSTEM',
        correlationId: eventId,
        eventId,
        occurredAtUtc: new Date(),
        outcome: 'SUCCESS',
        reasonCode: 'PILOT_CONTEXT_BOOTSTRAP',
        requestId: eventId,
        safeMetadata: { scopeTypes: [input.type], state: 'APPLIED' },
        sourceChannel: 'WORKER',
        targetId: created.id,
        targetType: 'GovernedDistributionContext',
      });
      return { created: true, reference };
    });
  } finally {
    await client.$disconnect();
  }
};
