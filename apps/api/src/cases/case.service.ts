import type {
  AuthorizationRepository,
  AuthorizationResourceScope,
  CaseDetail,
  CasePage,
  CaseRepository,
  CaseScope,
  VerifiedRequestPrincipal,
} from '@medar/types';
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { AuthorizationService } from '../authorization/authorization.service';
import { AUTHORIZATION_REPOSITORY, CASE_REPOSITORY } from '../database/database.constants';

import type { CaseListDto, CaseTransitionDto } from './case.dto';

export interface CaseRequestContext {
  readonly correlationId: string;
  readonly requestId: string;
  readonly principal?: VerifiedRequestPrincipal;
}
const resource = (item: CaseDetail): AuthorizationResourceScope => ({
  ...item.scope,
  objectId: item.reference,
});

@Injectable()
export class CaseService {
  public constructor(
    @Inject(CASE_REPOSITORY) private readonly cases: CaseRepository,
    @Inject(AUTHORIZATION_REPOSITORY)
    private readonly authorizationRepository: AuthorizationRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  public async detail(reference: string, context: CaseRequestContext): Promise<CaseDetail> {
    const item = await this.cases.findCase(reference);
    if (item === undefined) throw new NotFoundException('CASE_NOT_FOUND');
    await this.require(context, item, 'case.read');
    return item;
  }

  public async list(query: CaseListDto, context: CaseRequestContext): Promise<CasePage> {
    if (context.principal === undefined) throw new ForbiddenException('CASE_ACCESS_DENIED');
    const snapshot = await this.authorizationRepository.findAuthorizationSnapshot(
      context.principal.internalUserId,
    );
    if (snapshot?.userStatus !== 'ACTIVE') throw new ForbiddenException('CASE_ACCESS_DENIED');
    const now = new Date();
    const assignments = snapshot.assignments.filter(
      (assignment) =>
        assignment.status === 'ACTIVE' &&
        assignment.effectiveFrom <= now &&
        assignment.revokedAt === undefined &&
        (assignment.expiresAt === undefined || now < assignment.expiresAt) &&
        (assignment.rolePermissionCodes.includes('case.read') ||
          assignment.directPermissionCodes.includes('case.read')),
    );
    if (assignments.length === 0) throw new ForbiddenException('CASE_ACCESS_DENIED');
    const globallyDenied = snapshot.explicitDenies.some(
      (deny) =>
        deny.permissionCode === 'case.read' &&
        deny.scope.type === 'GLOBAL' &&
        deny.revokedAt === undefined &&
        deny.effectiveFrom <= now &&
        (deny.expiresAt === undefined || now < deny.expiresAt),
    );
    const global =
      !globallyDenied &&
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
    return this.cases.listCases(query, scopes, global, doctorData);
  }

  public async transition(
    reference: string,
    body: CaseTransitionDto,
    context: CaseRequestContext,
  ): Promise<void> {
    const item = await this.cases.findCase(reference);
    if (item === undefined) throw new NotFoundException('CASE_NOT_FOUND');
    const permission =
      body.targetStatus === 'CLOSED'
        ? 'case.close'
        : body.targetStatus === 'REOPENED'
          ? 'case.reopen'
          : 'case.update_status';
    await this.require(context, item, permission);
    if (context.principal === undefined) throw new ForbiddenException('CASE_ACCESS_DENIED');
    const result = await this.cases.transitionCase({
      actorId: context.principal.internalUserId,
      caseReference: reference,
      correlationId: context.correlationId,
      expectedVersion: body.expectedVersion,
      occurredAt: new Date(),
      ...(body.reason === undefined ? {} : { reason: body.reason }),
      requestId: context.requestId,
      targetStatus: body.targetStatus,
    });
    if (result === 'CONFLICT') throw new ConflictException('CASE_VERSION_CONFLICT');
    if (result === 'INVALID_STATE') throw new ConflictException('INVALID_CASE_TRANSITION');
    if (result === 'NOT_FOUND') throw new NotFoundException('CASE_NOT_FOUND');
  }

  private async require(
    context: CaseRequestContext,
    item: CaseDetail,
    permission: string,
  ): Promise<void> {
    const decision = await this.authorization.evaluate({
      correlationId: context.correlationId,
      ...(context.principal === undefined ? {} : { principal: context.principal }),
      requestId: context.requestId,
      requirement: { doctorData: item.category === 'DOCTORS', permission },
      resourceScope: resource(item),
      sourceChannel: 'API',
    });
    if (decision.outcome !== 'ALLOW') throw new ForbiddenException('CASE_ACCESS_DENIED');
  }
}
