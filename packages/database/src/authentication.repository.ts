import type {
  AuthenticatedSession,
  AuthenticationRepository,
  AuthorizationAuditInput,
  ConsumedAuthTransaction,
  CreateAuthSessionInput,
  CreateAuthTransactionInput,
  JitIdentityInput,
  JitIdentityResult,
  RevokeAuthSessionInput,
  RotateAuthSessionInput,
} from '@medar/types';

import { appendAuditEvent } from './authorization.repository';
import { type PrismaClient } from './generated/prisma/client';

const cleanupBatchSize = 500;

export class PrismaAuthenticationRepository implements AuthenticationRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async appendAuthenticationAuditEvent(input: AuthorizationAuditInput): Promise<void> {
    await this.client.$transaction(async (transaction) => appendAuditEvent(transaction, input));
  }

  public async createAuthTransaction(input: CreateAuthTransactionInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.authTransaction.create({
        data: {
          correlationId: input.correlationId,
          expiresAt: input.expiresAt,
          id: input.id,
          locale: input.locale,
          nonceHash: input.nonceHash,
          pkceVerifierAuthTag: input.pkceVerifierAuthTag,
          pkceVerifierCiphertext: input.pkceVerifierCiphertext,
          pkceVerifierIv: input.pkceVerifierIv,
          requestId: input.requestId,
          returnPath: input.returnPath,
          stateHash: input.stateHash,
        },
      });
      await appendAuditEvent(transaction, input.audit);
    });
  }

  public async consumeAuthTransaction(
    stateHash: string,
    consumedAt: Date,
  ): Promise<ConsumedAuthTransaction | undefined> {
    return this.client.$transaction(async (transaction) => {
      const updated = await transaction.authTransaction.updateMany({
        data: { consumedAt, status: 'CONSUMED' },
        where: { expiresAt: { gt: consumedAt }, stateHash, status: 'PENDING' },
      });
      if (updated.count !== 1) {
        return undefined;
      }
      const value = await transaction.authTransaction.findUniqueOrThrow({ where: { stateHash } });
      return {
        correlationId: value.correlationId,
        id: value.id,
        locale: value.locale as ConsumedAuthTransaction['locale'],
        nonceHash: value.nonceHash,
        pkceVerifierAuthTag: value.pkceVerifierAuthTag,
        pkceVerifierCiphertext: value.pkceVerifierCiphertext,
        pkceVerifierIv: value.pkceVerifierIv,
        requestId: value.requestId,
        returnPath: value.returnPath,
      };
    });
  }

  public async markAuthTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.authTransaction.updateMany({
        data: { failedAt, failureReasonCode: reasonCode, status: 'FAILED' },
        where: { id, status: 'CONSUMED' },
      });
      await appendAuditEvent(transaction, audit);
    });
  }

  public async jitResolveIdentity(input: JitIdentityInput): Promise<JitIdentityResult> {
    const existing = await this.findIdentity(input.tenantId, input.externalSubjectId);
    if (existing !== undefined) {
      await this.client.externalIdentity.update({
        data: { lastObservedAt: input.observedAt },
        where: { id: existing.externalIdentityId },
      });
      return existing;
    }

    try {
      return await this.client.$transaction(async (transaction) => {
        await transaction.internalUser.create({ data: { id: input.internalUserId } });
        await transaction.externalIdentity.create({
          data: {
            externalSubjectId: input.externalSubjectId,
            id: input.externalIdentityId,
            internalUserId: input.internalUserId,
            lastObservedAt: input.observedAt,
            provider: 'MICROSOFT_ENTRA',
            tenantId: input.tenantId,
          },
        });
        for (const audit of input.auditEvents) {
          await appendAuditEvent(transaction, audit);
        }
        return {
          created: true,
          externalIdentityId: input.externalIdentityId,
          identityStatus: 'ACTIVE' as const,
          internalUserId: input.internalUserId,
          userStatus: 'ACTIVE' as const,
        };
      });
    } catch (error: unknown) {
      const concurrent = await this.findIdentity(input.tenantId, input.externalSubjectId);
      if (concurrent !== undefined) {
        return concurrent;
      }
      throw error;
    }
  }

  public async createAuthSession(input: CreateAuthSessionInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.authSession.create({
        data: {
          absoluteExpiresAt: input.absoluteExpiresAt,
          authenticationStrength: input.authenticationStrength,
          createdAt: input.createdAt,
          createdCorrelationId: input.auditEvents[0].correlationId,
          createdRequestId: input.auditEvents[0].requestId,
          csrfTokenHash: input.csrfTokenHash,
          externalIdentityId: input.externalIdentityId,
          id: input.id,
          idleExpiresAt: input.idleExpiresAt,
          internalUserId: input.internalUserId,
          lastSeenAt: input.createdAt,
          locale: input.locale,
          rotatedAt: input.createdAt,
          tokenHash: input.tokenHash,
        },
      });
      for (const audit of input.auditEvents) {
        await appendAuditEvent(transaction, audit);
      }
    });
  }

  public async findActiveSessionByTokenHash(
    tokenHash: string,
  ): Promise<AuthenticatedSession | undefined> {
    const session = await this.client.authSession.findUnique({
      include: { externalIdentity: true, internalUser: true },
      where: { tokenHash },
    });
    if (session?.revokedAt !== null) {
      return undefined;
    }
    return {
      absoluteExpiresAt: session.absoluteExpiresAt,
      authenticationStrength:
        session.authenticationStrength as AuthenticatedSession['authenticationStrength'],
      csrfTokenHash: session.csrfTokenHash,
      externalIdentityId: session.externalIdentityId,
      identityStatus: session.externalIdentity.status,
      idleExpiresAt: session.idleExpiresAt,
      internalUserId: session.internalUserId,
      lastSeenAt: session.lastSeenAt,
      locale: session.locale as AuthenticatedSession['locale'],
      rotatedAt: session.rotatedAt,
      sessionId: session.id,
      userStatus: session.internalUser.status,
      version: session.version,
    };
  }

  public async rotateAuthSession(input: RotateAuthSessionInput): Promise<boolean> {
    return this.client.$transaction(async (transaction) => {
      const updated = await transaction.authSession.updateMany({
        data: {
          csrfTokenHash: input.csrfTokenHash,
          idleExpiresAt: input.idleExpiresAt,
          lastSeenAt: input.rotatedAt,
          rotatedAt: input.rotatedAt,
          tokenHash: input.tokenHash,
          version: { increment: 1 },
        },
        where: { id: input.sessionId, revokedAt: null, version: input.version },
      });
      if (updated.count !== 1) {
        return false;
      }
      await appendAuditEvent(transaction, input.audit);
      return true;
    });
  }

  public async replaceCsrfToken(sessionId: string, csrfTokenHash: string): Promise<boolean> {
    const updated = await this.client.authSession.updateMany({
      data: { csrfTokenHash, version: { increment: 1 } },
      where: { id: sessionId, revokedAt: null },
    });
    return updated.count === 1;
  }

  public async revokeAuthSession(input: RevokeAuthSessionInput): Promise<boolean> {
    return this.client.$transaction(async (transaction) => {
      const updated = await transaction.authSession.updateMany({
        data: {
          revocationReasonCode: input.reasonCode,
          revokedAt: input.revokedAt,
          version: { increment: 1 },
        },
        where: { id: input.sessionId, revokedAt: null },
      });
      if (updated.count !== 1) {
        return false;
      }
      for (const audit of input.auditEvents) {
        await appendAuditEvent(transaction, audit);
      }
      return true;
    });
  }

  public async touchAuthSession(
    sessionId: string,
    lastSeenAt: Date,
    idleExpiresAt: Date,
  ): Promise<void> {
    await this.client.authSession.updateMany({
      data: { idleExpiresAt, lastSeenAt },
      where: { id: sessionId, lastSeenAt: { lt: lastSeenAt }, revokedAt: null },
    });
  }

  public async hasActiveAssignment(internalUserId: string, now: Date): Promise<boolean> {
    return (
      (await this.client.userAssignment.count({
        where: {
          effectiveFrom: { lte: now },
          expiresAt: { gt: now },
          internalUserId,
          role: { status: 'ACTIVE' },
          status: 'ACTIVE',
        },
      })) > 0 ||
      (await this.client.userAssignment.count({
        where: {
          effectiveFrom: { lte: now },
          expiresAt: null,
          internalUserId,
          role: { status: 'ACTIVE' },
          status: 'ACTIVE',
        },
      })) > 0
    );
  }

  public async cleanupAuthenticationState(
    now: Date,
  ): Promise<{ readonly sessions: number; readonly transactions: number }> {
    const transactionRows = await this.client.authTransaction.findMany({
      select: { id: true },
      take: cleanupBatchSize,
      where: { expiresAt: { lte: now } },
    });
    const sessionRows = await this.client.authSession.findMany({
      select: { id: true },
      take: cleanupBatchSize,
      where: {
        OR: [
          { absoluteExpiresAt: { lte: now } },
          { idleExpiresAt: { lte: now } },
          { revokedAt: { not: null } },
        ],
      },
    });
    const [transactions, sessions] = await this.client.$transaction([
      this.client.authTransaction.deleteMany({
        where: { id: { in: transactionRows.map(({ id }) => id) } },
      }),
      this.client.authSession.deleteMany({
        where: { id: { in: sessionRows.map(({ id }) => id) } },
      }),
    ]);
    return { sessions: sessions.count, transactions: transactions.count };
  }

  private async findIdentity(
    tenantId: string,
    externalSubjectId: string,
  ): Promise<JitIdentityResult | undefined> {
    const identity = await this.client.externalIdentity.findUnique({
      include: { internalUser: true },
      where: {
        provider_tenantId_externalSubjectId: {
          externalSubjectId,
          provider: 'MICROSOFT_ENTRA',
          tenantId,
        },
      },
    });
    return identity === null
      ? undefined
      : {
          created: false,
          externalIdentityId: identity.id,
          identityStatus: identity.status,
          internalUserId: identity.internalUserId,
          userStatus: identity.internalUser.status,
        };
  }
}
