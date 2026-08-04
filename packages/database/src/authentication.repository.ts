import type {
  AuthenticatedSession,
  AuthenticationRepository,
  AuthorizationAuditInput,
  ConsumedAuthTransaction,
  CreateAuthSessionInput,
  CreateAuthTransactionInput,
  CreateStepUpTransactionInput,
  ConsumedStepUpTransaction,
  ElevateSessionInput,
  JitIdentityInput,
  JitIdentityResult,
  RevokeAuthSessionInput,
  RotateAuthSessionInput,
  SessionSummary,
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

  public async markStepUpTransactionFailed(
    id: string,
    failedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.stepUpTransaction.updateMany({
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
          authorizationVersion: 1,
          externalIdentityId: input.externalIdentityId,
          identityStatus: 'ACTIVE' as const,
          internalUserId: input.internalUserId,
          securityStamp: 1,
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
          authorizationVersionAtIssue: input.authorizationVersionAtIssue,
          baselineAuthenticationStrength: input.baselineAuthenticationStrength,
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
          securityStampAtIssue: input.securityStampAtIssue,
          sessionReference: input.sessionReference,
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
      authenticationStrength: session.authenticationStrength,
      authorizationVersion: session.internalUser.authorizationVersion,
      authorizationVersionAtIssue: session.authorizationVersionAtIssue,
      baselineAuthenticationStrength:
        session.baselineAuthenticationStrength as AuthenticatedSession['baselineAuthenticationStrength'],
      csrfTokenHash: session.csrfTokenHash,
      createdAt: session.createdAt,
      externalIdentityId: session.externalIdentityId,
      identityStatus: session.externalIdentity.status,
      idleExpiresAt: session.idleExpiresAt,
      internalUserId: session.internalUserId,
      lastSeenAt: session.lastSeenAt,
      locale: session.locale as AuthenticatedSession['locale'],
      rotatedAt: session.rotatedAt,
      sessionId: session.id,
      sessionReference: session.sessionReference,
      securityStamp: session.internalUser.securityStamp,
      securityStampAtIssue: session.securityStampAtIssue,
      sessionsValidAfter: session.internalUser.sessionsValidAfter,
      ...(session.stepUpExpiresAt === null ? {} : { stepUpExpiresAt: session.stepUpExpiresAt }),
      ...(session.stepUpPurpose === null
        ? {}
        : {
            stepUpPurpose: session.stepUpPurpose as NonNullable<
              AuthenticatedSession['stepUpPurpose']
            >,
          }),
      ...(session.stepUpVerifiedAt === null ? {} : { stepUpVerifiedAt: session.stepUpVerifiedAt }),
      userStatus: session.internalUser.status,
      version: session.version,
    };
  }

  public async findExternalIdentityObjectId(
    externalIdentityId: string,
  ): Promise<string | undefined> {
    const identity = await this.client.externalIdentity.findUnique({
      select: { externalSubjectId: true },
      where: { id: externalIdentityId },
    });
    return identity?.externalSubjectId;
  }

  public async forceUserReauthentication(
    internalUserId: string,
    invalidAfter: Date,
    auditEvents: readonly [AuthorizationAuditInput, ...AuthorizationAuditInput[]],
  ): Promise<number> {
    return this.client.$transaction(async (transaction) => {
      await transaction.internalUser.update({
        data: { securityStamp: { increment: 1 }, sessionsValidAfter: invalidAfter },
        where: { id: internalUserId },
      });
      const revoked = await transaction.authSession.updateMany({
        data: {
          revocationReasonCode: 'FORCED_REAUTHENTICATION',
          revokedAt: invalidAfter,
          version: { increment: 1 },
        },
        where: { internalUserId, revokedAt: null },
      });
      for (const audit of auditEvents) await appendAuditEvent(transaction, audit);
      return revoked.count;
    });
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

  public async createStepUpTransaction(input: CreateStepUpTransactionInput): Promise<void> {
    await this.client.$transaction(async (transaction) => {
      await transaction.stepUpTransaction.create({
        data: {
          correlationId: input.correlationId,
          expiresAt: input.expiresAt,
          externalIdentityId: input.externalIdentityId,
          id: input.id,
          internalUserId: input.internalUserId,
          locale: input.locale,
          nonceHash: input.nonceHash,
          pkceVerifierAuthTag: input.pkceVerifierAuthTag,
          pkceVerifierCiphertext: input.pkceVerifierCiphertext,
          pkceVerifierIv: input.pkceVerifierIv,
          purpose: input.purpose,
          requestId: input.requestId,
          returnPath: input.returnPath,
          sessionId: input.sessionId,
          stateHash: input.stateHash,
        },
      });
      await appendAuditEvent(transaction, input.audit);
    });
  }

  public async consumeStepUpTransaction(
    stateHash: string,
    sessionId: string,
    consumedAt: Date,
  ): Promise<ConsumedStepUpTransaction | undefined> {
    return this.client.$transaction(async (transaction) => {
      const updated = await transaction.stepUpTransaction.updateMany({
        data: { consumedAt, status: 'CONSUMED' },
        where: { expiresAt: { gt: consumedAt }, sessionId, stateHash, status: 'PENDING' },
      });
      if (updated.count !== 1) return undefined;
      const value = await transaction.stepUpTransaction.findUniqueOrThrow({ where: { stateHash } });
      return {
        correlationId: value.correlationId,
        externalIdentityId: value.externalIdentityId,
        id: value.id,
        internalUserId: value.internalUserId,
        locale: value.locale as ConsumedStepUpTransaction['locale'],
        nonceHash: value.nonceHash,
        pkceVerifierAuthTag: value.pkceVerifierAuthTag,
        pkceVerifierCiphertext: value.pkceVerifierCiphertext,
        pkceVerifierIv: value.pkceVerifierIv,
        purpose: value.purpose,
        requestId: value.requestId,
        returnPath: value.returnPath,
        sessionId: value.sessionId,
      };
    });
  }

  public async elevateSession(input: ElevateSessionInput): Promise<boolean> {
    return this.client.$transaction(async (transaction) => {
      const updated = await transaction.authSession.updateMany({
        data: {
          authenticationStrength: 'STEP_UP_VERIFIED',
          csrfTokenHash: input.csrfTokenHash,
          stepUpExpiresAt: input.expiresAt,
          stepUpPurpose: input.purpose,
          stepUpVerifiedAt: input.verifiedAt,
          tokenHash: input.tokenHash,
          rotatedAt: input.verifiedAt,
          version: { increment: 1 },
        },
        where: { id: input.sessionId, revokedAt: null, version: input.version },
      });
      if (updated.count !== 1) return false;
      await appendAuditEvent(transaction, input.audit);
      return true;
    });
  }

  public async downgradeSessionStrength(
    sessionId: string,
    downgradedAt: Date,
    audit: AuthorizationAuditInput,
  ): Promise<boolean> {
    return this.client.$transaction(async (transaction) => {
      const session = await transaction.authSession.findUnique({ where: { id: sessionId } });
      if (session?.authenticationStrength !== 'STEP_UP_VERIFIED') return false;
      const updated = await transaction.authSession.updateMany({
        data: {
          authenticationStrength: session.baselineAuthenticationStrength,
          stepUpExpiresAt: null,
          stepUpPurpose: null,
          stepUpVerifiedAt: null,
          version: { increment: 1 },
        },
        where: { id: sessionId, revokedAt: null, version: session.version },
      });
      if (updated.count !== 1) return false;
      await appendAuditEvent(transaction, audit);
      return true;
    });
  }

  public async listUserSessions(internalUserId: string): Promise<readonly SessionSummary[]> {
    const sessions = await this.client.authSession.findMany({
      orderBy: { createdAt: 'desc' },
      where: { internalUserId },
    });
    return sessions.map((session) => ({
      absoluteExpiresAt: session.absoluteExpiresAt,
      authenticationStrength: session.authenticationStrength,
      createdAt: session.createdAt,
      lastSeenAt: session.lastSeenAt,
      reference: session.sessionReference,
      revoked: session.revokedAt !== null,
    }));
  }

  public async revokeUserSessionByReference(
    internalUserId: string,
    reference: string,
    revokedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<{ readonly current: boolean; readonly revoked: boolean }> {
    return this.client.$transaction(async (transaction) => {
      const session = await transaction.authSession.findUnique({
        where: { sessionReference: reference },
      });
      if (session?.internalUserId !== internalUserId || session.revokedAt !== null) {
        return { current: false, revoked: false };
      }
      await transaction.authSession.update({
        data: { revocationReasonCode: reasonCode, revokedAt, version: { increment: 1 } },
        where: { id: session.id },
      });
      await appendAuditEvent(transaction, audit);
      return { current: false, revoked: true };
    });
  }

  public async revokeOtherUserSessions(
    internalUserId: string,
    currentSessionId: string,
    revokedAt: Date,
    reasonCode: string,
    audit: AuthorizationAuditInput,
  ): Promise<number> {
    return this.client.$transaction(async (transaction) => {
      const result = await transaction.authSession.updateMany({
        data: { revocationReasonCode: reasonCode, revokedAt, version: { increment: 1 } },
        where: { id: { not: currentSessionId }, internalUserId, revokedAt: null },
      });
      await appendAuditEvent(transaction, audit);
      return result.count;
    });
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
    const stepUpRows = await this.client.stepUpTransaction.findMany({
      select: { id: true },
      take: cleanupBatchSize,
      where: {
        OR: [{ expiresAt: { lte: now } }, { sessionId: { in: sessionRows.map(({ id }) => id) } }],
      },
    });
    return this.client.$transaction(async (transaction) => {
      const stepUpTransactions = await transaction.stepUpTransaction.deleteMany({
        where: { id: { in: stepUpRows.map(({ id }) => id) } },
      });
      const transactions = await transaction.authTransaction.deleteMany({
        where: { id: { in: transactionRows.map(({ id }) => id) } },
      });
      const sessions = await transaction.authSession.deleteMany({
        where: { id: { in: sessionRows.map(({ id }) => id) } },
      });
      return {
        sessions: sessions.count,
        transactions: transactions.count + stepUpTransactions.count,
      };
    });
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
          authorizationVersion: identity.internalUser.authorizationVersion,
          externalIdentityId: identity.id,
          identityStatus: identity.status,
          internalUserId: identity.internalUserId,
          securityStamp: identity.internalUser.securityStamp,
          userStatus: identity.internalUser.status,
        };
  }
}
