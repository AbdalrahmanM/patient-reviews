import type {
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
} from '@medar/types';

import { PrismaAuthenticationRepository } from './authentication.repository';
import { PrismaAuthorizationRepository } from './authorization.repository';
import { createPrismaClient } from './prisma-client';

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
  implements DatabasePort, AuthorizationAdministrationRepository, AuthenticationRepository
{
  readonly #client;
  readonly #authorizationRepository;
  readonly #authenticationRepository;

  public constructor(databaseUrl: string) {
    this.#client = createPrismaClient(databaseUrl);
    this.#authorizationRepository = new PrismaAuthorizationRepository(this.#client);
    this.#authenticationRepository = new PrismaAuthenticationRepository(this.#client);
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
}

export { seedCanonicalAuthorization, type CanonicalSeedResult } from './canonical-seed';
