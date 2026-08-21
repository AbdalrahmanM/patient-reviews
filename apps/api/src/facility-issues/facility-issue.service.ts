import type {
  AuthorizationRepository,
  AuthorizationResourceScope,
  FacilityIssueAcknowledgement,
  FacilityIssueDetail,
  FacilityIssuePage,
  FacilityIssueRepository,
  VerifiedRequestPrincipal,
} from '@medar/types';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { AuthorizationService } from '../authorization/authorization.service';
import {
  AUTHORIZATION_REPOSITORY,
  FACILITY_ISSUE_REPOSITORY,
} from '../database/database.constants';

import { subcategoriesByCategory } from './facility-issue.domain';
import type {
  FacilityIssueListDto,
  FacilityIssueTransitionDto,
  SubmitFacilityIssueDto,
} from './facility-issue.dto';

export interface FacilityIssueRequestContext {
  readonly correlationId: string;
  readonly requestId: string;
  readonly principal?: VerifiedRequestPrincipal;
}

@Injectable()
export class FacilityIssueService {
  readonly #attempts = new Map<string, number[]>();
  public constructor(
    @Inject(FACILITY_ISSUE_REPOSITORY) private readonly issues: FacilityIssueRepository,
    @Inject(AUTHORIZATION_REPOSITORY)
    private readonly authorizationRepository: AuthorizationRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  public async submit(
    reference: string,
    body: SubmitFacilityIssueDto,
    clientKey: string,
    context: FacilityIssueRequestContext,
  ): Promise<FacilityIssueAcknowledgement> {
    const allowed = subcategoriesByCategory[body.category];
    if (body.subcategory !== undefined && !allowed.includes(body.subcategory))
      throw new BadRequestException('INVALID_FACILITY_ISSUE_SUBCATEGORY');
    this.rateLimit(`${reference}:${clientKey}`);
    const result = await this.issues.submit(
      reference,
      body,
      new Date(),
      context.correlationId,
      context.requestId,
    );
    if (result === undefined) throw new NotFoundException('SERVICE_POINT_UNAVAILABLE');
    return result;
  }

  public async detail(
    reference: string,
    locale: 'tr' | 'ar' | 'en',
    context: FacilityIssueRequestContext,
  ): Promise<FacilityIssueDetail> {
    const issue = await this.issues.findIssue(reference, locale);
    if (issue === undefined) throw new NotFoundException('FACILITY_ISSUE_NOT_FOUND');
    await this.require(context, issue.scope, 'facility_issue.read');
    return issue;
  }

  public async list(
    query: FacilityIssueListDto,
    context: FacilityIssueRequestContext,
  ): Promise<FacilityIssuePage> {
    if (context.principal === undefined)
      throw new ForbiddenException('FACILITY_ISSUE_ACCESS_DENIED');
    const snapshot = await this.authorizationRepository.findAuthorizationSnapshot(
      context.principal.internalUserId,
    );
    if (snapshot?.userStatus !== 'ACTIVE')
      throw new ForbiddenException('FACILITY_ISSUE_ACCESS_DENIED');
    const now = new Date();
    const assignments = snapshot.assignments.filter(
      (item) =>
        item.status === 'ACTIVE' &&
        item.effectiveFrom <= now &&
        item.revokedAt === undefined &&
        (item.expiresAt === undefined || now < item.expiresAt) &&
        (item.rolePermissionCodes.includes('facility_issue.read') ||
          item.directPermissionCodes.includes('facility_issue.read')),
    );
    if (assignments.length === 0) throw new ForbiddenException('FACILITY_ISSUE_ACCESS_DENIED');
    const globalDenied = snapshot.explicitDenies.some(
      (deny) =>
        deny.permissionCode === 'facility_issue.read' &&
        deny.scope.type === 'GLOBAL' &&
        deny.revokedAt === undefined &&
        deny.effectiveFrom <= now &&
        (deny.expiresAt === undefined || now < deny.expiresAt),
    );
    const global =
      !globalDenied &&
      assignments.some((item) => item.scopes.some((entry) => entry.type === 'GLOBAL'));
    const scopes: AuthorizationResourceScope[] = [];
    for (const assignment of assignments)
      for (const entry of assignment.scopes) {
        if (entry.referenceId === undefined) continue;
        if (entry.type === 'DEPARTMENT') scopes.push({ departmentId: entry.referenceId });
        if (entry.type === 'UNIT') scopes.push({ unitId: entry.referenceId });
        if (entry.type === 'CONTEXT') scopes.push({ contextIds: [entry.referenceId] });
      }
    return this.issues.listIssues(query, scopes, global);
  }

  public async transition(
    reference: string,
    body: FacilityIssueTransitionDto,
    context: FacilityIssueRequestContext,
  ): Promise<void> {
    const issue = await this.issues.findIssue(reference, 'tr');
    if (issue === undefined) throw new NotFoundException('FACILITY_ISSUE_NOT_FOUND');
    const permission =
      body.targetStatus === 'CLOSED' ? 'facility_issue.close' : 'facility_issue.update_status';
    await this.require(context, issue.scope, permission);
    if (context.principal === undefined)
      throw new ForbiddenException('FACILITY_ISSUE_ACCESS_DENIED');
    const result = await this.issues.transition({
      actor: context.principal,
      correlationId: context.correlationId,
      expectedVersion: body.expectedVersion,
      issueReference: reference,
      occurredAt: new Date(),
      ...(body.reason === undefined ? {} : { reason: body.reason }),
      requestId: context.requestId,
      targetStatus: body.targetStatus,
    });
    if (result === 'CONFLICT') throw new ConflictException('FACILITY_ISSUE_VERSION_CONFLICT');
    if (result === 'INVALID_STATE')
      throw new ConflictException('INVALID_FACILITY_ISSUE_TRANSITION');
    if (result === 'NOT_FOUND') throw new NotFoundException('FACILITY_ISSUE_NOT_FOUND');
  }

  private async require(
    context: FacilityIssueRequestContext,
    resourceScope: AuthorizationResourceScope,
    permission: string,
  ): Promise<void> {
    const decision = await this.authorization.evaluate({
      correlationId: context.correlationId,
      ...(context.principal === undefined ? {} : { principal: context.principal }),
      requestId: context.requestId,
      requirement: { permission },
      resourceScope,
      sourceChannel: 'API',
    });
    if (decision.outcome !== 'ALLOW') throw new ForbiddenException('FACILITY_ISSUE_ACCESS_DENIED');
  }
  private rateLimit(key: string): void {
    const cutoff = Date.now() - 60_000;
    const attempts = (this.#attempts.get(key) ?? []).filter((item) => item > cutoff);
    if (attempts.length >= 10)
      throw new HttpException('FACILITY_ISSUE_RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
    attempts.push(Date.now());
    this.#attempts.set(key, attempts);
  }
}
