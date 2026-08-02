import type {
  AuthorizationAdministrationRepository,
  AuthenticationRepository,
  AuthenticatedSession,
  AuthorizationAuditInput,
  AuthorizationSnapshot,
  ConsumedAuthTransaction,
  CreateAuthSessionInput,
  CreateAuthTransactionInput,
  CreateDoctorEligibilityPersistenceInput,
  CreateExplicitDenyPersistenceInput,
  CreateInternalUserIdentityPersistenceInput,
  DisableInternalUserPersistenceInput,
  ExpireAssignmentPersistenceInput,
  GrantAssignmentPersistenceInput,
  JitIdentityInput,
  JitIdentityResult,
  RevokeAuthSessionInput,
  RevokeAssignmentPersistenceInput,
  RotateAuthSessionInput,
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

  public async markAuthTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void> {
    await this.#authenticationRepository.markAuthTransactionFailed(id, failedAt, reasonCode, audit);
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
