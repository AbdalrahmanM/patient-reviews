import type {
  AdminAuthorizationCatalog,
  AdminEffectiveAccess,
  AdminAssignmentSummary,
  AdminDenySummary,
  AdminDoctorEligibilitySummary,
  AdminIdentitySummary,
  AdministrationMutationResult,
  AdministrationPage,
  AdministrationPageQuery,
  AdministrationRepository,
  AdminSessionMutationInput,
  AdminSessionSummary,
  AdminUserDetail,
  AdminUserListQuery,
  AdminUserSummary,
  AuthorizationAdministrationRepository,
  AuthenticationRepository,
  AuthenticatedSession,
  AuthorizationAuditInput,
  AuthorizationSnapshot,
  ConsumedAuthTransaction,
  ConsumedStepUpTransaction,
  CreateAuthSessionInput,
  CreateAuthTransactionInput,
  CreateStepUpTransactionInput,
  CreateDoctorEligibilityPersistenceInput,
  CreateExplicitDenyPersistenceInput,
  CreateInternalUserIdentityPersistenceInput,
  DisableInternalUserPersistenceInput,
  ExpireAssignmentPersistenceInput,
  ElevateSessionInput,
  GrantAssignmentPersistenceInput,
  JitIdentityInput,
  JitIdentityResult,
  RevokeAuthSessionInput,
  RevokeAssignmentPersistenceInput,
  RotateAuthSessionInput,
  SessionSummary,
  CreateAdminAssignmentInput,
  CreateAdminDenyInput,
  CreateAdminDoctorEligibilityInput,
  ReplaceAdminAssignmentScopesInput,
  RevokeAdminAssignmentInput,
  RevokeAdminDenyInput,
  RevokeAdminDoctorEligibilityInput,
  SetIdentityStatusInput,
  SetUserStatusInput,
  UpdateAdminAssignmentPeriodInput,
  SurveyRepository,
  SurveyAuditInput,
  SurveyPageQuery,
  SurveyPageContract,
  SurveyDetailContract,
  SurveyVersionContract,
  SurveyMutationResult,
  ArchiveSurveyPersistenceInput,
  RemoveSurveyPersistenceInput,
  CreateSurveyPersistenceInput,
  CorrectSurveyPurposePersistenceInput,
  CreateSurveyDraftPersistenceInput,
  SaveSurveyDraftPersistenceInput,
  PublishSurveyDraftPersistenceInput,
  QrSourceRepository,
  QrSourcePageQuery,
  QrSourcePageContract,
  QrSourceDetailContract,
  QrSourceBindingContract,
  PublicSurveyManifest,
  PublicRoomLandingDescriptor,
  Locale,
  CreateQrSourcePersistenceInput,
  GovernedDistributionContextContract,
  ManageDistributionContextPersistenceInput,
  MutateRoomOwnershipPersistenceInput,
  RoomOwnershipContract,
  RemoveQrSourcesPersistenceInput,
  BindQrSourcePersistenceInput,
  BulkQrCommandInput,
  BulkQrPreview,
  BulkRoomCommandInput,
  BulkRoomPreview,
  BulkRoomSurveyBindingCommandInput,
  BulkRoomSurveyBindingPreview,
  PlaceQrSourcePersistenceInput,
  TransitionQrSourcePersistenceInput,
  RotateQrSourceReferencePersistenceInput,
  WithdrawSurveyVersionPersistenceInput,
  QrSourceMutationResult,
  ResponseRepository,
  ResponseSubmissionContext,
  PersistResponseInput,
  PersistResponseResult,
  PublicSubmissionAvailability,
  CaseRepository,
  CaseDetail,
  CaseListQuery,
  CasePage,
  CaseScope,
  TransitionCaseInput,
  CaseMutationResult,
  EvaluationDetail,
  EvaluationListQuery,
  EvaluationPage,
  FacilityIssueRepository,
  FacilityIssueAcknowledgement,
  FacilityIssueSubmission,
  FacilityIssueDetail,
  FacilityIssueListQuery,
  FacilityIssuePage,
  FacilityIssueTransitionInput,
  FacilityIssueMutationResult,
  AuthorizationResourceScope,
} from '@medar/types';

import { PrismaAdministrationRepository } from './administration.repository';
import { PrismaAuthenticationRepository } from './authentication.repository';
import { PrismaAuthorizationRepository } from './authorization.repository';
import { PrismaCaseRepository } from './case.repository';
import { PrismaFacilityIssueRepository } from './facility-issue.repository';
import { createPrismaClient } from './prisma-client';
import { PrismaQrSourceRepository } from './qr-source.repository';
import { PrismaResponseRepository } from './response.repository';
import { PrismaSurveyRepository } from './survey.repository';

export interface DatabasePort {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isReady(): Promise<boolean>;
}

export const evaluateDatabaseReadiness = async (
  readinessQuery: () => Promise<unknown>,
): Promise<boolean> => {
  try {
    await readinessQuery();
    return true;
  } catch (_error: unknown) {
    return false;
  }
};

export class DatabaseClient
  implements
    AdministrationRepository,
    AuthenticationRepository,
    AuthorizationAdministrationRepository,
    QrSourceRepository,
    ResponseRepository,
    SurveyRepository,
    CaseRepository,
    FacilityIssueRepository,
    DatabasePort
{
  readonly #client;
  readonly #authorizationRepository;
  readonly #authenticationRepository;
  readonly #administrationRepository;
  readonly #surveyRepository;
  readonly #qrSourceRepository;
  readonly #responseRepository;
  readonly #caseRepository;
  readonly #facilityIssueRepository;

  public constructor(databaseUrl: string) {
    this.#client = createPrismaClient(databaseUrl);
    this.#authorizationRepository = new PrismaAuthorizationRepository(this.#client);
    this.#authenticationRepository = new PrismaAuthenticationRepository(this.#client);
    this.#administrationRepository = new PrismaAdministrationRepository(this.#client);
    this.#surveyRepository = new PrismaSurveyRepository(this.#client);
    this.#qrSourceRepository = new PrismaQrSourceRepository(this.#client);
    this.#responseRepository = new PrismaResponseRepository(this.#client);
    this.#caseRepository = new PrismaCaseRepository(this.#client);
    this.#facilityIssueRepository = new PrismaFacilityIssueRepository(this.#client);
  }

  public async connect(): Promise<void> {
    await this.#client.$connect();
  }

  public async disconnect(): Promise<void> {
    await this.#client.$disconnect();
  }

  public async isReady(): Promise<boolean> {
    return evaluateDatabaseReadiness(async () => this.#client.$queryRaw`SELECT 1`);
  }

  public async appendSurveyAudit(input: SurveyAuditInput): Promise<void> {
    await this.#surveyRepository.appendSurveyAudit(input);
  }

  public async listSurveys(query: SurveyPageQuery): Promise<SurveyPageContract> {
    return this.#surveyRepository.listSurveys(query);
  }

  public async findSurvey(reference: string): Promise<SurveyDetailContract | undefined> {
    return this.#surveyRepository.findSurvey(reference);
  }

  public async findVersion(reference: string): Promise<SurveyVersionContract | undefined> {
    return this.#surveyRepository.findVersion(reference);
  }

  public async createSurvey(input: CreateSurveyPersistenceInput): Promise<SurveyMutationResult> {
    return this.#surveyRepository.createSurvey(input);
  }

  public async correctSurveyPurpose(
    input: CorrectSurveyPurposePersistenceInput,
  ): Promise<SurveyMutationResult> {
    return this.#surveyRepository.correctSurveyPurpose(input);
  }

  public async archiveSurvey(input: ArchiveSurveyPersistenceInput): Promise<SurveyMutationResult> {
    return this.#surveyRepository.archiveSurvey(input);
  }

  public async removeSurvey(input: RemoveSurveyPersistenceInput): Promise<SurveyMutationResult> {
    return this.#surveyRepository.removeSurvey(input);
  }

  public async createDraftFromPublished(
    input: CreateSurveyDraftPersistenceInput,
  ): Promise<SurveyMutationResult> {
    return this.#surveyRepository.createDraftFromPublished(input);
  }

  public async saveDraft(input: SaveSurveyDraftPersistenceInput): Promise<SurveyMutationResult> {
    return this.#surveyRepository.saveDraft(input);
  }

  public async publishDraft(
    input: PublishSurveyDraftPersistenceInput,
  ): Promise<SurveyMutationResult> {
    return this.#surveyRepository.publishDraft(input);
  }

  public async appendQrSourceAudit(input: SurveyAuditInput): Promise<void> {
    await this.#qrSourceRepository.appendQrSourceAudit(input);
  }

  public async listSources(query: QrSourcePageQuery): Promise<QrSourcePageContract> {
    return this.#qrSourceRepository.listSources(query);
  }

  public async removeSources(
    input: RemoveQrSourcesPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.removeSources(input);
  }

  public async listGovernedContexts(
    locale: Locale,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    return this.#qrSourceRepository.listGovernedContexts(locale);
  }

  public async listAllGovernedContexts(
    locale: Locale,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    return this.#qrSourceRepository.listAllGovernedContexts(locale);
  }

  public async createGovernedContext(
    input: ManageDistributionContextPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.createGovernedContext(input);
  }

  public async updateGovernedContext(
    input: ManageDistributionContextPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.updateGovernedContext(input);
  }

  public async findCurrentRoomOwner(
    reference: string,
    locale: Locale,
  ): Promise<RoomOwnershipContract | undefined> {
    return this.#qrSourceRepository.findCurrentRoomOwner(reference, locale);
  }

  public async assignRoomOwner(
    input: MutateRoomOwnershipPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.assignRoomOwner(input);
  }

  public async endRoomOwner(
    input: MutateRoomOwnershipPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.endRoomOwner(input);
  }

  public async findSource(reference: string): Promise<QrSourceDetailContract | undefined> {
    return this.#qrSourceRepository.findSource(reference);
  }

  public async findBindingHistory(
    reference: string,
  ): Promise<readonly QrSourceBindingContract[] | undefined> {
    return this.#qrSourceRepository.findBindingHistory(reference);
  }

  public async findPublicManifest(
    publicReference: string,
    locale: Locale,
  ): Promise<PublicSurveyManifest | undefined> {
    return this.#qrSourceRepository.findPublicManifest(publicReference, locale);
  }

  public async findPublicRoomLanding(
    publicReference: string,
    locale: Locale,
  ): Promise<PublicRoomLandingDescriptor | undefined> {
    return this.#qrSourceRepository.findPublicRoomLanding(publicReference, locale);
  }

  public async createSource(
    input: CreateQrSourcePersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.createSource(input);
  }

  public async bindSource(input: BindQrSourcePersistenceInput): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.bindSource(input);
  }

  public async bulkCreateRooms(input: BulkRoomCommandInput): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.bulkCreateRooms(input);
  }
  public async bulkProvisionRoomQr(input: BulkQrCommandInput): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.bulkProvisionRoomQr(input);
  }
  public async bindBulkRoomSurvey(
    input: BulkRoomSurveyBindingCommandInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.bindBulkRoomSurvey(input);
  }
  public async previewBulkRooms(
    floorReference: string,
    displayCodes: readonly string[],
  ): Promise<BulkRoomPreview | undefined> {
    return this.#qrSourceRepository.previewBulkRooms(floorReference, displayCodes);
  }
  public async previewBulkRoomQr(
    roomReferences: readonly string[],
    surveyVersionReference?: string,
  ): Promise<BulkQrPreview> {
    return this.#qrSourceRepository.previewBulkRoomQr(roomReferences, surveyVersionReference);
  }
  public async previewBulkRoomSurveyBinding(
    roomReferences: readonly string[],
    surveyVersionReference: string,
  ): Promise<BulkRoomSurveyBindingPreview> {
    return this.#qrSourceRepository.previewBulkRoomSurveyBinding(
      roomReferences,
      surveyVersionReference,
    );
  }

  public async placeSource(input: PlaceQrSourcePersistenceInput): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.placeSource(input);
  }

  public async transitionSource(
    input: TransitionQrSourcePersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.transitionSource(input);
  }

  public async rotatePublicReference(
    input: RotateQrSourceReferencePersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.rotatePublicReference(input);
  }

  public async withdrawSurveyVersion(
    input: WithdrawSurveyVersionPersistenceInput,
  ): Promise<QrSourceMutationResult> {
    return this.#qrSourceRepository.withdrawSurveyVersion(input);
  }

  public async findSubmissionContext(
    publicSourceReference: string,
  ): Promise<ResponseSubmissionContext | undefined> {
    return this.#responseRepository.findSubmissionContext(publicSourceReference);
  }

  public async findSubmissionAvailability(
    publicSourceReference: string,
    anonymousClientHash: string,
    now: Date,
  ): Promise<PublicSubmissionAvailability | undefined> {
    return this.#responseRepository.findSubmissionAvailability(
      publicSourceReference,
      anonymousClientHash,
      now,
    );
  }

  public async persistResponse(input: PersistResponseInput): Promise<PersistResponseResult> {
    return this.#responseRepository.persistResponse(input);
  }

  public async findEvaluation(
    reference: string,
    locale: Locale,
    historical?: boolean,
  ): Promise<EvaluationDetail | undefined> {
    return this.#responseRepository.findEvaluation(reference, locale, historical);
  }

  public async listEvaluations(
    query: EvaluationListQuery,
    scopes: readonly CaseScope[],
    global: boolean,
    doctorData: boolean,
    locale: Locale,
    historical?: boolean,
  ): Promise<EvaluationPage> {
    return this.#responseRepository.listEvaluations(
      query,
      scopes,
      global,
      doctorData,
      locale,
      historical,
    );
  }

  public async findCase(reference: string): Promise<CaseDetail | undefined> {
    return this.#caseRepository.findCase(reference);
  }

  public async listCases(
    query: CaseListQuery,
    scopes: readonly CaseScope[],
    global: boolean,
    doctorData: boolean,
  ): Promise<CasePage> {
    return this.#caseRepository.listCases(query, scopes, global, doctorData);
  }

  public async transitionCase(input: TransitionCaseInput): Promise<CaseMutationResult> {
    return this.#caseRepository.transitionCase(input);
  }

  public async createDailyAlertBatches(
    reportingDate: string,
    now: Date,
  ): Promise<{ readonly batchesCreated: number; readonly casesIncluded: number }> {
    return this.#caseRepository.createDailyAlertBatches(reportingDate, now);
  }

  public async submit(
    publicSourceReference: string,
    input: FacilityIssueSubmission,
    reportedAt: Date,
    correlationId: string,
    requestId: string,
  ): Promise<FacilityIssueAcknowledgement | undefined> {
    return this.#facilityIssueRepository.submit(
      publicSourceReference,
      input,
      reportedAt,
      correlationId,
      requestId,
    );
  }

  public async findIssue(
    reference: string,
    locale: Locale,
  ): Promise<FacilityIssueDetail | undefined> {
    return this.#facilityIssueRepository.findIssue(reference, locale);
  }

  public async listIssues(
    query: FacilityIssueListQuery,
    scopes: readonly AuthorizationResourceScope[],
    global: boolean,
  ): Promise<FacilityIssuePage> {
    return this.#facilityIssueRepository.listIssues(query, scopes, global);
  }

  public async transition(
    input: FacilityIssueTransitionInput,
  ): Promise<FacilityIssueMutationResult> {
    return this.#facilityIssueRepository.transition(input);
  }

  public async findAuthorizationSnapshot(
    internalUserId: string,
  ): Promise<AuthorizationSnapshot | undefined> {
    return this.#authorizationRepository.findAuthorizationSnapshot(internalUserId);
  }

  public async appendAuditEvent(input: AuthorizationAuditInput): Promise<void> {
    await this.#authorizationRepository.appendAuditEvent(input);
  }

  public async grantAssignment(input: GrantAssignmentPersistenceInput): Promise<void> {
    await this.#authorizationRepository.grantAssignment(input);
  }

  public async revokeAssignment(input: RevokeAssignmentPersistenceInput): Promise<void> {
    await this.#authorizationRepository.revokeAssignment(input);
  }

  public async expireAssignment(input: ExpireAssignmentPersistenceInput): Promise<void> {
    await this.#authorizationRepository.expireAssignment(input);
  }

  public async createExplicitDeny(input: CreateExplicitDenyPersistenceInput): Promise<void> {
    await this.#authorizationRepository.createExplicitDeny(input);
  }

  public async createDoctorEligibility(
    input: CreateDoctorEligibilityPersistenceInput,
  ): Promise<void> {
    await this.#authorizationRepository.createDoctorEligibility(input);
  }

  public async disableInternalUser(input: DisableInternalUserPersistenceInput): Promise<void> {
    await this.#authorizationRepository.disableInternalUser(input);
  }

  public async createInternalUserWithIdentity(
    input: CreateInternalUserIdentityPersistenceInput,
  ): Promise<void> {
    await this.#authorizationRepository.createInternalUserWithIdentity(input);
  }

  public async appendAuthenticationAuditEvent(input: AuthorizationAuditInput): Promise<void> {
    await this.#authenticationRepository.appendAuthenticationAuditEvent(input);
  }

  public async createAuthTransaction(input: CreateAuthTransactionInput): Promise<void> {
    await this.#authenticationRepository.createAuthTransaction(input);
  }

  public async consumeAuthTransaction(
    stateHash: string,
    consumedAt: Date,
  ): Promise<ConsumedAuthTransaction | undefined> {
    return this.#authenticationRepository.consumeAuthTransaction(stateHash, consumedAt);
  }

  public async createStepUpTransaction(input: CreateStepUpTransactionInput): Promise<void> {
    await this.#authenticationRepository.createStepUpTransaction(input);
  }

  public async consumeStepUpTransaction(
    stateHash: string,
    sessionId: string,
    consumedAt: Date,
  ): Promise<ConsumedStepUpTransaction | undefined> {
    return this.#authenticationRepository.consumeStepUpTransaction(
      stateHash,
      sessionId,
      consumedAt,
    );
  }

  public async elevateSession(input: ElevateSessionInput): Promise<boolean> {
    return this.#authenticationRepository.elevateSession(input);
  }

  public async downgradeSessionStrength(
    sessionId: string,
    downgradedAt: Date,
    audit: AuthorizationAuditInput,
  ): Promise<boolean> {
    return this.#authenticationRepository.downgradeSessionStrength(sessionId, downgradedAt, audit);
  }

  public async markAuthTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void> {
    await this.#authenticationRepository.markAuthTransactionFailed(id, failedAt, reasonCode, audit);
  }

  public async markStepUpTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void> {
    await this.#authenticationRepository.markStepUpTransactionFailed(
      id,
      failedAt,
      reasonCode,
      audit,
    );
  }

  public async jitResolveIdentity(input: JitIdentityInput): Promise<JitIdentityResult> {
    return this.#authenticationRepository.jitResolveIdentity(input);
  }

  public async createAuthSession(input: CreateAuthSessionInput): Promise<void> {
    await this.#authenticationRepository.createAuthSession(input);
  }

  public async findActiveSessionByTokenHash(
    tokenHash: string,
  ): Promise<AuthenticatedSession | undefined> {
    return this.#authenticationRepository.findActiveSessionByTokenHash(tokenHash);
  }

  public async findExternalIdentityObjectId(
    externalIdentityId: string,
  ): Promise<string | undefined> {
    return this.#authenticationRepository.findExternalIdentityObjectId(externalIdentityId);
  }

  public async forceUserReauthentication(
    internalUserId: string,
    invalidAfter: Date,
    auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]],
  ): Promise<number> {
    return this.#authenticationRepository.forceUserReauthentication(
      internalUserId,
      invalidAfter,
      auditEvents,
    );
  }

  public async listUserSessions(internalUserId: string): Promise<readonly SessionSummary[]> {
    return this.#authenticationRepository.listUserSessions(internalUserId);
  }

  public async revokeUserSessionByReference(
    internalUserId: string,
    reference: string,
    revokedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<{ readonly current: boolean; readonly revoked: boolean }> {
    return this.#authenticationRepository.revokeUserSessionByReference(
      internalUserId,
      reference,
      revokedAt,
      reasonCode,
      audit,
    );
  }

  public async revokeOtherUserSessions(
    internalUserId: string,
    currentSessionId: string,
    revokedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<number> {
    return this.#authenticationRepository.revokeOtherUserSessions(
      internalUserId,
      currentSessionId,
      revokedAt,
      reasonCode,
      audit,
    );
  }

  public async rotateAuthSession(input: RotateAuthSessionInput): Promise<boolean> {
    return this.#authenticationRepository.rotateAuthSession(input);
  }

  public async revokeAuthSession(input: RevokeAuthSessionInput): Promise<boolean> {
    return this.#authenticationRepository.revokeAuthSession(input);
  }

  public async replaceCsrfToken(sessionId: string, csrfTokenHash: string): Promise<boolean> {
    return this.#authenticationRepository.replaceCsrfToken(sessionId, csrfTokenHash);
  }

  public async touchAuthSession(
    sessionId: string,
    lastSeenAt: Date,
    idleExpiresAt: Date,
  ): Promise<void> {
    await this.#authenticationRepository.touchAuthSession(sessionId, lastSeenAt, idleExpiresAt);
  }

  public async hasActiveAssignment(internalUserId: string, now: Date): Promise<boolean> {
    return this.#authenticationRepository.hasActiveAssignment(internalUserId, now);
  }

  public async cleanupAuthenticationState(
    now: Date,
  ): Promise<{ readonly sessions: number; readonly transactions: number }> {
    return this.#authenticationRepository.cleanupAuthenticationState(now);
  }

  public async listUsers(query: AdminUserListQuery): Promise<AdministrationPage<AdminUserSummary>> {
    return this.#administrationRepository.listUsers(query);
  }

  public async getUser(userReference: string, now: Date): Promise<AdminUserDetail | undefined> {
    return this.#administrationRepository.getUser(userReference, now);
  }

  public async listIdentities(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminIdentitySummary> | undefined> {
    return this.#administrationRepository.listIdentities(userReference, query);
  }

  public async listAssignments(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminAssignmentSummary> | undefined> {
    return this.#administrationRepository.listAssignments(userReference, query);
  }

  public async listDenies(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDenySummary> | undefined> {
    return this.#administrationRepository.listDenies(userReference, query);
  }

  public async listDoctorEligibility(
    userReference: string,
    query: AdministrationPageQuery,
  ): Promise<AdministrationPage<AdminDoctorEligibilitySummary> | undefined> {
    return this.#administrationRepository.listDoctorEligibility(userReference, query);
  }

  public async listSessions(
    userReference: string,
    query: AdministrationPageQuery,
    now: Date,
  ): Promise<AdministrationPage<AdminSessionSummary> | undefined> {
    return this.#administrationRepository.listSessions(userReference, query, now);
  }

  public async getAuthorizationCatalog(): Promise<AdminAuthorizationCatalog> {
    return this.#administrationRepository.getAuthorizationCatalog();
  }

  public async findEffectiveAccess(
    userReference: string,
    now: Date,
  ): Promise<AdminEffectiveAccess | undefined> {
    return this.#administrationRepository.findEffectiveAccess(userReference, now);
  }

  public async resolveInternalUserId(userReference: string): Promise<string | undefined> {
    return this.#administrationRepository.resolveInternalUserId(userReference);
  }

  public async setUserStatus(input: SetUserStatusInput): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.setUserStatus(input);
  }

  public async setIdentityStatus(
    input: SetIdentityStatusInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.setIdentityStatus(input);
  }

  public async createAdminAssignment(
    input: CreateAdminAssignmentInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.createAdminAssignment(input);
  }

  public async revokeAdminAssignment(
    input: RevokeAdminAssignmentInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.revokeAdminAssignment(input);
  }

  public async replaceAdminAssignmentScopes(
    input: ReplaceAdminAssignmentScopesInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.replaceAdminAssignmentScopes(input);
  }

  public async updateAdminAssignmentPeriod(
    input: UpdateAdminAssignmentPeriodInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.updateAdminAssignmentPeriod(input);
  }

  public async createAdminDeny(input: CreateAdminDenyInput): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.createAdminDeny(input);
  }

  public async revokeAdminDeny(input: RevokeAdminDenyInput): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.revokeAdminDeny(input);
  }

  public async createAdminDoctorEligibility(
    input: CreateAdminDoctorEligibilityInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.createAdminDoctorEligibility(input);
  }

  public async revokeAdminDoctorEligibility(
    input: RevokeAdminDoctorEligibilityInput,
  ): Promise<AdministrationMutationResult> {
    return this.#administrationRepository.revokeAdminDoctorEligibility(input);
  }

  public async revokeAdminSession(input: AdminSessionMutationInput): Promise<boolean | undefined> {
    return this.#administrationRepository.revokeAdminSession(input);
  }

  public async revokeAllAdminSessions(
    input: AdminSessionMutationInput,
  ): Promise<number | undefined> {
    return this.#administrationRepository.revokeAllAdminSessions(input);
  }
}

export { seedCanonicalAuthorization, type CanonicalSeedResult } from './canonical-seed';
export { PrismaFacilityIssueRepository } from './facility-issue.repository';
