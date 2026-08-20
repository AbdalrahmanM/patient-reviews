import type { CanonicalPermissionCode } from '@medar/security';
import type {
  AuthorizationRepository,
  CaseScope,
  EvaluationDetail,
  EvaluationPage,
  ResponseRepository,
  VerifiedRequestPrincipal,
} from '@medar/types';
import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';

import { AuthorizationService } from '../authorization/authorization.service';
import { AUTHORIZATION_REPOSITORY, RESPONSE_REPOSITORY } from '../database/database.constants';

import type { EvaluationListDto } from './evaluation.dto';

export interface EvaluationRequestContext {
  readonly correlationId: string;
  readonly requestId: string;
  readonly principal?: VerifiedRequestPrincipal;
}

@Injectable()
export class EvaluationService {
  public constructor(
    @Inject(RESPONSE_REPOSITORY) private readonly responses: ResponseRepository,
    @Inject(AUTHORIZATION_REPOSITORY)
    private readonly authorizationRepository: AuthorizationRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  public async list(
    query: EvaluationListDto,
    context: EvaluationRequestContext,
  ): Promise<EvaluationPage> {
    const access = await this.access(context);
    return this.responses.listEvaluations(
      query,
      access.scopes,
      access.global,
      access.doctorData,
      query.locale,
    );
  }

  public async listHistorical(
    query: EvaluationListDto,
    context: EvaluationRequestContext,
  ): Promise<EvaluationPage> {
    const access = await this.access(context, 'historical_response.read');
    return this.responses.listEvaluations(
      query,
      access.scopes,
      access.global,
      access.doctorData,
      query.locale,
      true,
    );
  }

  public async detail(
    reference: string,
    locale: 'tr' | 'ar' | 'en',
    context: EvaluationRequestContext,
  ): Promise<EvaluationDetail> {
    const item = await this.responses.findEvaluation(reference, locale);
    if (item === undefined) throw new NotFoundException('EVALUATION_NOT_FOUND');
    const decision = await this.authorization.evaluate({
      correlationId: context.correlationId,
      ...(context.principal === undefined ? {} : { principal: context.principal }),
      requestId: context.requestId,
      requirement: { doctorData: item.category === 'DOCTORS', permission: 'response.read' },
      resourceScope: { ...item.scope, objectId: item.reference },
      sourceChannel: 'API',
    });
    if (decision.outcome !== 'ALLOW') throw new ForbiddenException('EVALUATION_ACCESS_DENIED');
    return item;
  }

  public async detailHistorical(
    reference: string,
    locale: 'tr' | 'ar' | 'en',
    context: EvaluationRequestContext,
  ): Promise<EvaluationDetail> {
    const item = await this.responses.findEvaluation(reference, locale, true);
    if (item === undefined) throw new NotFoundException('EVALUATION_NOT_FOUND');
    const decision = await this.authorization.evaluate({
      correlationId: context.correlationId,
      ...(context.principal === undefined ? {} : { principal: context.principal }),
      requestId: context.requestId,
      requirement: {
        doctorData: item.category === 'DOCTORS',
        permission: 'historical_response.read',
      },
      resourceScope: { ...item.scope, objectId: item.reference },
      sourceChannel: 'API',
    });
    if (decision.outcome !== 'ALLOW') throw new ForbiddenException('EVALUATION_ACCESS_DENIED');
    return item;
  }

  private async access(
    context: EvaluationRequestContext,
    permission: CanonicalPermissionCode = 'response.read',
  ): Promise<{
    readonly scopes: readonly CaseScope[];
    readonly global: boolean;
    readonly doctorData: boolean;
  }> {
    if (context.principal === undefined) throw new ForbiddenException('EVALUATION_ACCESS_DENIED');
    const snapshot = await this.authorizationRepository.findAuthorizationSnapshot(
      context.principal.internalUserId,
    );
    if (snapshot?.userStatus !== 'ACTIVE') throw new ForbiddenException('EVALUATION_ACCESS_DENIED');
    const now = new Date();
    const assignments = snapshot.assignments.filter(
      (assignment) =>
        assignment.status === 'ACTIVE' &&
        assignment.effectiveFrom <= now &&
        assignment.revokedAt === undefined &&
        (assignment.expiresAt === undefined || now < assignment.expiresAt) &&
        (assignment.rolePermissionCodes.includes(permission) ||
          assignment.directPermissionCodes.includes(permission)),
    );
    if (assignments.length === 0) throw new ForbiddenException('EVALUATION_ACCESS_DENIED');
    const denied = snapshot.explicitDenies.some(
      (deny) =>
        deny.permissionCode === permission &&
        deny.scope.type === 'GLOBAL' &&
        deny.revokedAt === undefined &&
        deny.effectiveFrom <= now &&
        (deny.expiresAt === undefined || now < deny.expiresAt),
    );
    const global =
      !denied &&
      assignments.some((assignment) => assignment.scopes.some((scope) => scope.type === 'GLOBAL'));
    const scopes: CaseScope[] = [];
    for (const assignment of assignments)
      for (const scope of assignment.scopes) {
        if (scope.referenceId === undefined) continue;
        if (scope.type === 'DEPARTMENT') scopes.push({ departmentId: scope.referenceId });
        if (scope.type === 'UNIT') scopes.push({ unitId: scope.referenceId });
        if (scope.type === 'FLOOR') scopes.push({ floorId: scope.referenceId });
        if (scope.type === 'LOCATION') scopes.push({ locationId: scope.referenceId });
        if (scope.type === 'CONTEXT') scopes.push({ contextIds: [scope.referenceId] });
      }
    const eligibleRole = assignments.some((assignment) =>
      ['SUPER_ADMIN', 'GENERAL_MANAGER', 'CHIEF_MEDICAL_OFFICER'].includes(assignment.roleCode),
    );
    const doctorData =
      eligibleRole &&
      snapshot.doctorEligibility.some(
        (entry) =>
          entry.status === 'ACTIVE' &&
          entry.effectiveFrom <= now &&
          entry.revokedAt === undefined &&
          (entry.expiresAt === undefined || now < entry.expiresAt),
      );
    return { scopes, global, doctorData };
  }
}
