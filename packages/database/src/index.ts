import type {
  AuthorizationAdministrationRepository,
  AuthorizationAuditInput,
  AuthorizationSnapshot,
  CreateDoctorEligibilityPersistenceInput,
  CreateExplicitDenyPersistenceInput,
  CreateInternalUserIdentityPersistenceInput,
  DisableInternalUserPersistenceInput,
  ExpireAssignmentPersistenceInput,
  GrantAssignmentPersistenceInput,
  RevokeAssignmentPersistenceInput,
} from '@medar/types';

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

export class DatabaseClient implements DatabasePort, AuthorizationAdministrationRepository {
  readonly #client;
  readonly #authorizationRepository;

  public constructor(databaseUrl: string) {
    this.#client = createPrismaClient(databaseUrl);
    this.#authorizationRepository = new PrismaAuthorizationRepository(this.#client);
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
}

export { seedCanonicalAuthorization, type CanonicalSeedResult } from './canonical-seed';
