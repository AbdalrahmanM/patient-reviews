import { randomUUID } from 'node:crypto';

import type {
  AuthorizationAssignmentSnapshot,
  AuthorizationAuditInput,
  AuthorizationDecisionCode,
  AuthorizationRepository,
  AuthorizationResourceScope,
  ScopeReference,
} from '@medar/types';
import { Inject, Injectable } from '@nestjs/common';

import { AUTHORIZATION_REPOSITORY } from '../database/database.constants';

import { AuthenticationStrengthPolicy } from './authentication-strength.policy';
import { AUTHORIZATION_CLOCK } from './authorization.constants';
import type {
  AuthorizationClock,
  AuthorizationEvaluationContext,
  AuthorizationEvaluationResult,
} from './authorization.types';
import { DoctorDataPolicy } from './doctor-data.policy';
import { PermissionPolicy } from './permission.policy';
import { ScopePolicy } from './scope.policy';

export class AuthorizationAuditPersistenceError extends Error {
  public constructor() {
    super('Required authorization audit persistence failed.');
    this.name = 'AuthorizationAuditPersistenceError';
  }
}

const isAssignmentActive = (assignment: AuthorizationAssignmentSnapshot, at: Date): boolean =>
  assignment.status === 'ACTIVE' &&
  assignment.effectiveFrom <= at &&
  (assignment.expiresAt === undefined || at < assignment.expiresAt) &&
  assignment.revokedAt === undefined;

const primaryScope = (scope: AuthorizationResourceScope): ScopeReference => {
  const candidates: readonly [ScopeReference['type'], string | undefined][] = [
    ['OBJECT', scope.objectId],
    ['QR_SOURCE', scope.qrSourceId],
    ['LOCATION', scope.locationId],
    ['CONTEXT', scope.contextIds?.at(-1)],
    ['FLOOR', scope.floorId],
    ['UNIT', scope.unitId],
    ['DEPARTMENT', scope.departmentId],
    ['ORGANIZATION', scope.organizationId],
  ];
  const candidate = candidates.find(([, referenceId]) => referenceId !== undefined);
  if (candidate?.[1] === undefined) {
    return { type: 'GLOBAL' };
  }
  return { referenceId: candidate[1], type: candidate[0] };
};

@Injectable()
export class AuthorizationService {
  public constructor(
    @Inject(AUTHORIZATION_REPOSITORY)
    private readonly repository: AuthorizationRepository,
    @Inject(AUTHORIZATION_CLOCK) private readonly clock: AuthorizationClock,
    private readonly permissionPolicy: PermissionPolicy,
    private readonly scopePolicy: ScopePolicy,
    private readonly doctorDataPolicy: DoctorDataPolicy,
    private readonly authenticationStrengthPolicy: AuthenticationStrengthPolicy,
  ) {}

  public async evaluate(
    context: AuthorizationEvaluationContext,
  ): Promise<AuthorizationEvaluationResult> {
    const evaluatedAt = this.clock.now();
    if (context.principal === undefined) {
      return this.finish(context, evaluatedAt, 'DENY_NO_PRINCIPAL');
    }

    const snapshot = await this.repository.findAuthorizationSnapshot(
      context.principal.internalUserId,
    );
    if (snapshot === undefined) {
      return this.finish(context, evaluatedAt, 'DENY_USER_NOT_FOUND');
    }

    if (snapshot.userStatus !== 'ACTIVE') {
      return this.finish(context, evaluatedAt, 'DENY_USER_INACTIVE');
    }

    const activeAssignments = snapshot.assignments.filter((assignment) =>
      isAssignmentActive(assignment, evaluatedAt),
    );
    if (activeAssignments.length === 0) {
      return this.finish(context, evaluatedAt, 'DENY_NO_ACTIVE_ASSIGNMENT');
    }

    const explicitDeny = snapshot.explicitDenies.some(
      (deny) =>
        deny.permissionCode === context.requirement.permission &&
        deny.effectiveFrom <= evaluatedAt &&
        (deny.expiresAt === undefined || evaluatedAt < deny.expiresAt) &&
        deny.revokedAt === undefined &&
        this.scopePolicy.denyMatches(deny.scope, context.resourceScope),
    );
    if (explicitDeny) {
      return this.finish(context, evaluatedAt, 'DENY_EXPLICIT');
    }

    const permissionAssignments = this.permissionPolicy.assignmentsGranting(
      activeAssignments,
      context.requirement.permission,
    );
    if (permissionAssignments.length === 0) {
      return this.finish(context, evaluatedAt, 'DENY_PERMISSION');
    }

    const scopedAssignments = this.scopePolicy.assignmentsInScope(
      permissionAssignments,
      context.resourceScope,
    );
    if (scopedAssignments.length === 0) {
      return this.finish(context, evaluatedAt, 'DENY_SCOPE');
    }

    if (
      context.requirement.doctorData === true &&
      !this.doctorDataPolicy.permits(scopedAssignments, snapshot.doctorEligibility, evaluatedAt)
    ) {
      return this.finish(context, evaluatedAt, 'DENY_DOCTOR_ELIGIBILITY');
    }

    const minimumStrength = context.requirement.minimumAuthenticationStrength ?? 'STANDARD';
    if (
      !this.authenticationStrengthPolicy.permits(
        context.principal.authenticationStrength,
        minimumStrength,
      )
    ) {
      return this.finish(context, evaluatedAt, 'DENY_STEP_UP_REQUIRED');
    }

    return this.finish(context, evaluatedAt, 'ALLOW');
  }

  private async finish(
    context: AuthorizationEvaluationContext,
    evaluatedAt: Date,
    code: AuthorizationDecisionCode,
  ): Promise<AuthorizationEvaluationResult> {
    const result: AuthorizationEvaluationResult = {
      ...(context.principal === undefined
        ? {}
        : { authenticationStrength: context.principal.authenticationStrength }),
      code,
      evaluatedAt,
      outcome: code === 'ALLOW' ? 'ALLOW' : 'DENY',
      requiredPermission: context.requirement.permission,
    };

    if (code !== 'ALLOW' || context.requirement.auditSuccess === true) {
      try {
        await this.repository.appendAuditEvent(this.auditInput(context, result));
      } catch (_error: unknown) {
        throw new AuthorizationAuditPersistenceError();
      }
    }

    return result;
  }

  private auditInput(
    context: AuthorizationEvaluationContext,
    result: AuthorizationEvaluationResult,
  ): AuthorizationAuditInput {
    const scope = primaryScope(context.resourceScope);
    return {
      action:
        result.outcome === 'ALLOW' ? 'authorization.access_allowed' : 'authorization.access_denied',
      ...(context.principal === undefined ? {} : { actorId: context.principal.internalUserId }),
      actorType: 'STAFF',
      ...(context.principal === undefined
        ? {}
        : { authenticationStrength: context.principal.authenticationStrength }),
      correlationId: context.correlationId,
      eventId: randomUUID(),
      occurredAtUtc: result.evaluatedAt,
      outcome: result.outcome === 'ALLOW' ? 'SUCCESS' : 'DENIED',
      reasonCode: result.code,
      requestId: context.requestId,
      safeMetadata: {
        doctorData: context.requirement.doctorData === true,
        requiredPermission: context.requirement.permission,
      },
      scope,
      sourceChannel: context.sourceChannel,
      ...(scope.referenceId === undefined ? {} : { targetId: scope.referenceId }),
      targetType: 'authorization_request',
    };
  }
}
