import { randomUUID } from 'node:crypto';

import type { ApiEnvironment } from '@medar/config';
import {
  createOpaqueToken,
  createPkceChallenge,
  hashOpaqueToken,
  isValidLocalReturnPath,
  matchesOpaqueTokenHash,
  protectValue,
  unprotectValue,
} from '@medar/security';
import type {
  AuthenticationRepository,
  AuthorizationAuditInput,
  Locale,
  VerifiedRequestPrincipal,
} from '@medar/types';
import type { StepUpPurpose } from '@medar/types';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { readApiEnvironment } from '../config/api-environment';
import { AUTHENTICATION_REPOSITORY } from '../database/database.constants';

import {
  AUTHENTICATION_CLOCK,
  AuthenticationBoundaryError,
  type AuthenticationClock,
  OIDC_CLIENT,
  type OidcClientPort,
} from './authentication.types';

const locales = ['tr', 'ar', 'en'] as const;

export interface AuthenticationRequestContext {
  readonly correlationId: string;
  readonly requestId: string;
}

export interface LoginStartResult {
  readonly authorizationUrl: string;
}

export interface CallbackResult {
  readonly absoluteExpiresAt: Date;
  readonly locale: Locale;
  readonly returnPath: string;
  readonly sessionToken: string;
}

export interface SessionAuthenticationResult {
  readonly absoluteExpiresAt: Date;
  readonly csrfTokenHash: string;
  readonly externalIdentityId: string;
  readonly locale: Locale;
  readonly principal: VerifiedRequestPrincipal;
  readonly replacementSessionToken?: string;
  readonly sessionId: string;
  readonly sessionReference: string;
  readonly version: number;
}

const stepUpPolicies: Readonly<Record<StepUpPurpose, { readonly retryRequired: boolean }>> = {
  PHONE_DECRYPT: { retryRequired: true },
  SECURITY_ADMINISTRATION: { retryRequired: true },
  SESSION_REVOCATION: { retryRequired: true },
  SENSITIVE_EXPORT: { retryRequired: true },
  OTHER_APPROVED_SENSITIVE_ACTION: { retryRequired: true },
};

const isStepUpPurpose = (value: string): value is StepUpPurpose =>
  Object.hasOwn(stepUpPolicies, value);

const isLocale = (value: string): value is Locale => locales.some((locale) => locale === value);

@Injectable()
export class AuthenticationService {
  private readonly environment: ApiEnvironment;

  public constructor(
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly repository: AuthenticationRepository,
    @Inject(OIDC_CLIENT) private readonly oidcClient: OidcClientPort,
    @Inject(AUTHENTICATION_CLOCK) private readonly clock: AuthenticationClock,
    config: ConfigService<ApiEnvironment, true>,
  ) {
    this.environment = readApiEnvironment(config);
  }

  public async startLogin(
    localeValue: string,
    returnPathValue: string | undefined,
    context: AuthenticationRequestContext,
  ): Promise<LoginStartResult> {
    if (!isLocale(localeValue)) {
      throw new AuthenticationBoundaryError('AUTH_LOCALE_REJECTED');
    }
    const returnPath = returnPathValue ?? `/${localeValue}/staff`;
    if (!isValidLocalReturnPath(returnPath) || !returnPath.startsWith(`/${localeValue}/staff`)) {
      throw new AuthenticationBoundaryError('AUTH_RETURN_PATH_REJECTED', localeValue);
    }
    const now = this.clock.now();
    const state = createOpaqueToken(32);
    const nonce = createOpaqueToken(32);
    const verifier = createOpaqueToken(48);
    const protectedVerifier = protectValue(
      verifier,
      this.environment.AUTH_TRANSACTION_ENCRYPTION_KEY,
    );
    await this.repository.createAuthTransaction({
      audit: this.audit('AUTH_LOGIN_STARTED', 'SUCCESS', context, now, undefined, 'STARTED'),
      correlationId: context.correlationId,
      expiresAt: new Date(now.getTime() + this.environment.AUTH_TRANSACTION_TTL_SECONDS * 1_000),
      id: randomUUID(),
      locale: localeValue,
      nonceHash: hashOpaqueToken(nonce),
      pkceVerifierAuthTag: protectedVerifier.authTag,
      pkceVerifierCiphertext: protectedVerifier.ciphertext,
      pkceVerifierIv: protectedVerifier.iv,
      requestId: context.requestId,
      returnPath,
      stateHash: hashOpaqueToken(state),
    });
    const authorizationUrl = await this.oidcClient.createAuthorizationUrl({
      codeChallenge: createPkceChallenge(verifier),
      nonce,
      state,
    });
    return { authorizationUrl };
  }

  public async completeCallback(
    input: Readonly<{ code?: string; error?: string; state?: string }>,
    context: AuthenticationRequestContext,
  ): Promise<CallbackResult> {
    const now = this.clock.now();
    if (input.error !== undefined || input.code === undefined || input.state === undefined) {
      await this.repository.appendAuthenticationAuditEvent(
        this.audit(
          'AUTH_CALLBACK_REJECTED',
          'DENIED',
          context,
          now,
          undefined,
          'CALLBACK_MALFORMED',
        ),
      );
      throw new AuthenticationBoundaryError('AUTH_CALLBACK_REJECTED');
    }
    const transaction = await this.repository.consumeAuthTransaction(
      hashOpaqueToken(input.state),
      now,
    );
    if (transaction === undefined) {
      await this.repository.appendAuthenticationAuditEvent(
        this.audit(
          'AUTH_CALLBACK_REJECTED',
          'DENIED',
          context,
          now,
          undefined,
          'TRANSACTION_REJECTED',
        ),
      );
      throw new AuthenticationBoundaryError('AUTH_CALLBACK_REJECTED');
    }

    try {
      const verifier = unprotectValue(
        {
          authTag: transaction.pkceVerifierAuthTag,
          ciphertext: transaction.pkceVerifierCiphertext,
          iv: transaction.pkceVerifierIv,
        },
        this.environment.AUTH_TRANSACTION_ENCRYPTION_KEY,
      );
      const identity = await this.oidcClient.exchangeAndValidateCode(
        input.code,
        verifier,
        transaction.nonceHash,
      );
      const internalUserId = randomUUID();
      const externalIdentityId = randomUUID();
      const identityResult = await this.repository.jitResolveIdentity({
        auditEvents: [
          this.audit(
            'AUTH_JIT_USER_CREATED',
            'SUCCESS',
            transaction,
            now,
            internalUserId,
            'JIT_CREATED',
          ),
          this.audit(
            'AUTH_EXTERNAL_IDENTITY_LINKED',
            'SUCCESS',
            transaction,
            now,
            internalUserId,
            'IDENTITY_LINKED',
          ),
        ],
        externalIdentityId,
        externalSubjectId: identity.objectId,
        internalUserId,
        observedAt: now,
        tenantId: identity.tenantId,
      });
      if (identityResult.userStatus !== 'ACTIVE' || identityResult.identityStatus !== 'ACTIVE') {
        const reasonCode =
          identityResult.userStatus !== 'ACTIVE'
            ? 'LOCAL_USER_DISABLED'
            : 'EXTERNAL_IDENTITY_INACTIVE';
        await this.repository.markAuthTransactionFailed(
          transaction.id,
          now,
          reasonCode,
          this.audit(
            'AUTH_DISABLED_USER_REJECTED',
            'DENIED',
            transaction,
            now,
            identityResult.internalUserId,
            reasonCode,
          ),
        );
        throw new AuthenticationBoundaryError('AUTH_ACCESS_UNAVAILABLE', transaction.locale);
      }

      const sessionId = randomUUID();
      const sessionToken = createOpaqueToken(32);
      const csrfToken = createOpaqueToken(32);
      const absoluteExpiresAt = new Date(
        now.getTime() + this.environment.AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS * 1_000,
      );
      const idleExpiresAt = new Date(
        Math.min(
          now.getTime() + this.environment.AUTH_SESSION_IDLE_TIMEOUT_SECONDS * 1_000,
          absoluteExpiresAt.getTime(),
        ),
      );
      await this.repository.createAuthSession({
        absoluteExpiresAt,
        auditEvents: [
          this.audit(
            'AUTH_SESSION_CREATED',
            'SUCCESS',
            transaction,
            now,
            identityResult.internalUserId,
            'CREATED',
          ),
          this.audit(
            'AUTH_LOGIN_SUCCEEDED',
            'SUCCESS',
            transaction,
            now,
            identityResult.internalUserId,
            'AUTHENTICATED',
          ),
        ],
        authenticationStrength: identity.authenticationStrength,
        authorizationVersionAtIssue: identityResult.authorizationVersion,
        baselineAuthenticationStrength: identity.authenticationStrength,
        createdAt: now,
        csrfTokenHash: hashOpaqueToken(csrfToken),
        externalIdentityId: identityResult.externalIdentityId,
        id: sessionId,
        idleExpiresAt,
        internalUserId: identityResult.internalUserId,
        locale: transaction.locale,
        securityStampAtIssue: identityResult.securityStamp,
        sessionReference: randomUUID(),
        tokenHash: hashOpaqueToken(sessionToken),
      });
      return {
        absoluteExpiresAt,
        locale: transaction.locale,
        returnPath: transaction.returnPath,
        sessionToken,
      };
    } catch (error: unknown) {
      if (!(
        error instanceof AuthenticationBoundaryError &&
        error.reasonCode === 'AUTH_ACCESS_UNAVAILABLE'
      )) {
        const reasonCode =
          error instanceof AuthenticationBoundaryError ? error.reasonCode : 'AUTH_CALLBACK_FAILED';
        await this.repository.markAuthTransactionFailed(
          transaction.id,
          now,
          reasonCode,
          this.audit(
            reasonCode === 'OIDC_TENANT_REJECTED' ? 'AUTH_TENANT_REJECTED' : 'AUTH_LOGIN_FAILED',
            'DENIED',
            transaction,
            now,
            undefined,
            reasonCode,
          ),
        );
      }
      throw error instanceof AuthenticationBoundaryError
        ? new AuthenticationBoundaryError(error.reasonCode, transaction.locale)
        : new AuthenticationBoundaryError('AUTH_CALLBACK_FAILED', transaction.locale);
    }
  }

  public async authenticateSession(
    suppliedToken: string,
    context: AuthenticationRequestContext,
  ): Promise<SessionAuthenticationResult | undefined> {
    const now = this.clock.now();
    const session = await this.repository.findActiveSessionByTokenHash(
      hashOpaqueToken(suppliedToken),
    );
    if (session === undefined) {
      return undefined;
    }
    if (session.idleExpiresAt <= now || session.absoluteExpiresAt <= now) {
      await this.repository.revokeAuthSession({
        auditEvents: [
          this.audit(
            'AUTH_SESSION_EXPIRED',
            'DENIED',
            context,
            now,
            session.internalUserId,
            'EXPIRED',
          ),
          this.audit(
            'AUTH_SESSION_REVOKED',
            'SUCCESS',
            context,
            now,
            session.internalUserId,
            'EXPIRED',
          ),
        ],
        reasonCode: 'EXPIRED',
        revokedAt: now,
        sessionId: session.sessionId,
      });
      return undefined;
    }
    if (session.userStatus !== 'ACTIVE' || session.identityStatus !== 'ACTIVE') {
      const reasonCode =
        session.userStatus !== 'ACTIVE' ? 'LOCAL_USER_DISABLED' : 'EXTERNAL_IDENTITY_INACTIVE';
      await this.repository.revokeAuthSession({
        auditEvents: [
          this.audit(
            'AUTH_DISABLED_USER_REJECTED',
            'DENIED',
            context,
            now,
            session.internalUserId,
            reasonCode,
          ),
          this.audit(
            'AUTH_SESSION_REVOKED',
            'SUCCESS',
            context,
            now,
            session.internalUserId,
            reasonCode,
          ),
        ],
        reasonCode,
        revokedAt: now,
        sessionId: session.sessionId,
      });
      return undefined;
    }
    if (
      session.securityStampAtIssue !== session.securityStamp ||
      session.authorizationVersionAtIssue !== session.authorizationVersion ||
      session.createdAt < session.sessionsValidAfter
    ) {
      await this.repository.revokeAuthSession({
        auditEvents: [
          this.audit(
            'AUTH_STALE_SESSION_REJECTED',
            'DENIED',
            context,
            now,
            session.internalUserId,
            'REAUTHENTICATION_REQUIRED',
          ),
          this.audit(
            'AUTH_SESSION_REAUTH_REQUIRED',
            'DENIED',
            context,
            now,
            session.internalUserId,
            'REAUTHENTICATION_REQUIRED',
          ),
        ],
        reasonCode: 'REAUTHENTICATION_REQUIRED',
        revokedAt: now,
        sessionId: session.sessionId,
      });
      return undefined;
    }

    let currentStrength = session.authenticationStrength;
    if (
      currentStrength === 'STEP_UP_VERIFIED' &&
      (session.stepUpExpiresAt === undefined || session.stepUpExpiresAt <= now)
    ) {
      const downgraded = await this.repository.downgradeSessionStrength(
        session.sessionId,
        now,
        this.audit(
          'AUTH_SESSION_STRENGTH_DOWNGRADED',
          'SUCCESS',
          context,
          now,
          session.internalUserId,
          'STEP_UP_EXPIRED',
        ),
      );
      if (!downgraded) return undefined;
      await this.repository.appendAuthenticationAuditEvent(
        this.audit(
          'AUTH_STEP_UP_EXPIRED',
          'DENIED',
          context,
          now,
          session.internalUserId,
          'STEP_UP_EXPIRED',
        ),
      );
      currentStrength = session.baselineAuthenticationStrength;
    }

    const principal: VerifiedRequestPrincipal = {
      authenticationStrength: currentStrength,
      externalIdentityId: session.externalIdentityId,
      internalUserId: session.internalUserId,
      kind: 'VERIFIED_INTERNAL',
    };
    const idleExpiresAt = new Date(
      Math.min(
        now.getTime() + this.environment.AUTH_SESSION_IDLE_TIMEOUT_SECONDS * 1_000,
        session.absoluteExpiresAt.getTime(),
      ),
    );
    if (
      now.getTime() - session.rotatedAt.getTime() >=
      this.environment.AUTH_SESSION_ROTATION_SECONDS * 1_000
    ) {
      const replacementSessionToken = createOpaqueToken(32);
      const rotated = await this.repository.rotateAuthSession({
        audit: this.audit(
          'AUTH_SESSION_ROTATED',
          'SUCCESS',
          context,
          now,
          session.internalUserId,
          'ROTATED',
        ),
        csrfTokenHash: hashOpaqueToken(createOpaqueToken(32)),
        idleExpiresAt,
        rotatedAt: now,
        sessionId: session.sessionId,
        tokenHash: hashOpaqueToken(replacementSessionToken),
        version: session.version,
      });
      if (!rotated) {
        return undefined;
      }
      return {
        absoluteExpiresAt: session.absoluteExpiresAt,
        csrfTokenHash: '',
        externalIdentityId: session.externalIdentityId,
        locale: session.locale,
        principal,
        replacementSessionToken,
        sessionId: session.sessionId,
        sessionReference: session.sessionReference,
        version: session.version + 1,
      };
    }
    if (now.getTime() - session.lastSeenAt.getTime() >= 60_000) {
      await this.repository.touchAuthSession(session.sessionId, now, idleExpiresAt);
    }
    return {
      absoluteExpiresAt: session.absoluteExpiresAt,
      csrfTokenHash: session.csrfTokenHash,
      externalIdentityId: session.externalIdentityId,
      locale: session.locale,
      principal,
      sessionId: session.sessionId,
      sessionReference: session.sessionReference,
      version: session.version,
    };
  }

  public async startStepUp(
    purpose: string,
    returnPathValue: string | undefined,
    session: SessionAuthenticationResult,
    context: AuthenticationRequestContext,
  ): Promise<LoginStartResult> {
    if (!isStepUpPurpose(purpose)) {
      throw new AuthenticationBoundaryError('AUTH_STEP_UP_PURPOSE_REJECTED', session.locale);
    }
    const returnPath = returnPathValue ?? `/${session.locale}/staff`;
    if (!isValidLocalReturnPath(returnPath) || !returnPath.startsWith(`/${session.locale}/staff`)) {
      throw new AuthenticationBoundaryError('AUTH_RETURN_PATH_REJECTED', session.locale);
    }
    const now = this.clock.now();
    const state = createOpaqueToken(32);
    const nonce = createOpaqueToken(32);
    const verifier = createOpaqueToken(48);
    const protectedVerifier = protectValue(
      verifier,
      this.environment.AUTH_TRANSACTION_ENCRYPTION_KEY,
    );
    await this.repository.createStepUpTransaction({
      audit: this.audit(
        'AUTH_STEP_UP_STARTED',
        'SUCCESS',
        context,
        now,
        session.principal.internalUserId,
        'STARTED',
      ),
      correlationId: context.correlationId,
      expiresAt: new Date(
        now.getTime() + this.environment.AUTH_STEP_UP_TRANSACTION_TTL_SECONDS * 1_000,
      ),
      externalIdentityId: session.externalIdentityId,
      id: randomUUID(),
      internalUserId: session.principal.internalUserId,
      locale: session.locale,
      nonceHash: hashOpaqueToken(nonce),
      pkceVerifierAuthTag: protectedVerifier.authTag,
      pkceVerifierCiphertext: protectedVerifier.ciphertext,
      pkceVerifierIv: protectedVerifier.iv,
      purpose,
      requestId: context.requestId,
      returnPath,
      sessionId: session.sessionId,
      stateHash: hashOpaqueToken(state),
    });
    return {
      authorizationUrl: await this.oidcClient.createStepUpAuthorizationUrl({
        codeChallenge: createPkceChallenge(verifier),
        nonce,
        policyHint: this.environment.ENTRA_STEP_UP_POLICY_HINT,
        state,
      }),
    };
  }

  public async completeStepUpCallback(
    input: Readonly<{ code?: string; error?: string; state?: string }>,
    session: SessionAuthenticationResult,
    context: AuthenticationRequestContext,
  ): Promise<CallbackResult> {
    const now = this.clock.now();
    if (input.error !== undefined || input.code === undefined || input.state === undefined) {
      await this.repository.appendAuthenticationAuditEvent(
        this.audit(
          'AUTH_STEP_UP_REJECTED',
          'DENIED',
          context,
          now,
          session.principal.internalUserId,
          'CALLBACK_MALFORMED',
        ),
      );
      throw new AuthenticationBoundaryError('AUTH_STEP_UP_REJECTED', session.locale);
    }
    const transaction = await this.repository.consumeStepUpTransaction(
      hashOpaqueToken(input.state),
      session.sessionId,
      now,
    );
    if (transaction === undefined) {
      await this.repository.appendAuthenticationAuditEvent(
        this.audit(
          'AUTH_STEP_UP_REJECTED',
          'DENIED',
          context,
          now,
          session.principal.internalUserId,
          'TRANSACTION_REJECTED',
        ),
      );
      throw new AuthenticationBoundaryError('AUTH_STEP_UP_REJECTED', session.locale);
    }
    try {
      const verifier = unprotectValue(
        {
          authTag: transaction.pkceVerifierAuthTag,
          ciphertext: transaction.pkceVerifierCiphertext,
          iv: transaction.pkceVerifierIv,
        },
        this.environment.AUTH_TRANSACTION_ENCRYPTION_KEY,
      );
      const identity = await this.oidcClient.exchangeAndValidateStepUpCode(
        input.code,
        verifier,
        transaction.nonceHash,
      );
      if (
        identity.objectId.toLowerCase() !==
          (await this.expectedObjectId(transaction.externalIdentityId)) ||
        transaction.internalUserId !== session.principal.internalUserId ||
        transaction.externalIdentityId !== session.externalIdentityId
      ) {
        await this.repository.appendAuthenticationAuditEvent(
          this.audit(
            'AUTH_STEP_UP_ACCOUNT_MISMATCH',
            'DENIED',
            context,
            now,
            session.principal.internalUserId,
            'ACCOUNT_MISMATCH',
          ),
        );
        throw new AuthenticationBoundaryError('AUTH_STEP_UP_ACCOUNT_MISMATCH', session.locale);
      }
      const token = createOpaqueToken(32);
      const expiresAt = new Date(
        Math.min(
          now.getTime() + this.environment.AUTH_STEP_UP_FRESHNESS_SECONDS * 1_000,
          session.absoluteExpiresAt.getTime(),
        ),
      );
      const elevated = await this.repository.elevateSession({
        audit: this.audit(
          'AUTH_STEP_UP_SUCCEEDED',
          'SUCCESS',
          context,
          now,
          session.principal.internalUserId,
          'VERIFIED',
        ),
        csrfTokenHash: hashOpaqueToken(createOpaqueToken(32)),
        expiresAt,
        purpose: transaction.purpose,
        sessionId: session.sessionId,
        tokenHash: hashOpaqueToken(token),
        verifiedAt: now,
        version: session.version,
      });
      if (!elevated) throw new AuthenticationBoundaryError('AUTH_STEP_UP_REJECTED', session.locale);
      return {
        absoluteExpiresAt: session.absoluteExpiresAt,
        locale: session.locale,
        returnPath: transaction.returnPath,
        sessionToken: token,
      };
    } catch (error: unknown) {
      const reasonCode =
        error instanceof AuthenticationBoundaryError ? error.reasonCode : 'AUTH_STEP_UP_FAILED';
      await this.repository.markStepUpTransactionFailed(
        transaction.id,
        now,
        reasonCode,
        this.audit(
          'AUTH_STEP_UP_FAILED',
          'DENIED',
          context,
          now,
          session.principal.internalUserId,
          reasonCode,
        ),
      );
      throw error instanceof AuthenticationBoundaryError
        ? error
        : new AuthenticationBoundaryError('AUTH_STEP_UP_FAILED', session.locale);
    }
  }

  private async expectedObjectId(externalIdentityId: string): Promise<string> {
    const identity = await this.repository.findExternalIdentityObjectId(externalIdentityId);
    if (identity === undefined) throw new AuthenticationBoundaryError('AUTH_STEP_UP_REJECTED');
    return identity.toLowerCase();
  }

  public async getSessionStatus(
    session: SessionAuthenticationResult,
  ): Promise<Readonly<Record<string, unknown>>> {
    const hasAccess = await this.repository.hasActiveAssignment(
      session.principal.internalUserId,
      this.clock.now(),
    );
    return {
      accessStatus: hasAccess ? 'AUTHORIZED' : 'NO_ASSIGNMENT',
      authenticated: true,
      authenticationStrength: session.principal.authenticationStrength,
      locale: session.locale,
      userReference: session.principal.internalUserId,
    };
  }

  public async issueCsrfToken(sessionId: string): Promise<string> {
    const token = createOpaqueToken(32);
    const updated = await this.repository.replaceCsrfToken(sessionId, hashOpaqueToken(token));
    if (!updated) {
      throw new AuthenticationBoundaryError('AUTHENTICATION_REQUIRED');
    }
    return token;
  }

  public validateCsrfToken(suppliedToken: string | undefined, expectedHash: string): boolean {
    return (
      suppliedToken !== undefined &&
      expectedHash.length > 0 &&
      matchesOpaqueTokenHash(suppliedToken, expectedHash)
    );
  }

  public async auditCsrfRejected(
    session: SessionAuthenticationResult | undefined,
    context: AuthenticationRequestContext,
  ): Promise<void> {
    await this.repository.appendAuthenticationAuditEvent(
      this.audit(
        'AUTH_CSRF_REJECTED',
        'DENIED',
        context,
        this.clock.now(),
        session?.principal.internalUserId,
        'CSRF_REJECTED',
      ),
    );
  }

  public async logout(
    session: SessionAuthenticationResult,
    context: AuthenticationRequestContext,
  ): Promise<string> {
    const now = this.clock.now();
    await this.repository.revokeAuthSession({
      auditEvents: [
        this.audit(
          'AUTH_SESSION_REVOKED',
          'SUCCESS',
          context,
          now,
          session.principal.internalUserId,
          'LOGOUT',
        ),
        this.audit(
          'AUTH_LOGOUT_SUCCEEDED',
          'SUCCESS',
          context,
          now,
          session.principal.internalUserId,
          'LOGOUT',
        ),
      ],
      reasonCode: 'LOGOUT',
      revokedAt: now,
      sessionId: session.sessionId,
    });
    return this.oidcClient.getProviderLogoutUrl();
  }

  public async listSessions(
    session: SessionAuthenticationResult,
    context: AuthenticationRequestContext,
  ): Promise<readonly Readonly<Record<string, unknown>>[]> {
    const rows = await this.repository.listUserSessions(session.principal.internalUserId);
    await this.repository.appendAuthenticationAuditEvent(
      this.audit(
        'AUTH_SESSION_LIST_ACCESSED',
        'SUCCESS',
        context,
        this.clock.now(),
        session.principal.internalUserId,
        'LISTED',
      ),
    );
    return rows.map((row) => ({
      absoluteExpiresAt: row.absoluteExpiresAt,
      authenticationStrength: row.authenticationStrength,
      createdAt: row.createdAt,
      current: row.reference === session.sessionReference,
      lastSeenAt: row.lastSeenAt,
      reference: row.reference,
      revoked: row.revoked,
    }));
  }

  public async revokeOtherSessions(
    session: SessionAuthenticationResult,
    context: AuthenticationRequestContext,
  ): Promise<number> {
    const now = this.clock.now();
    return this.repository.revokeOtherUserSessions(
      session.principal.internalUserId,
      session.sessionId,
      now,
      'REVOKED_BY_USER',
      this.audit(
        'AUTH_OTHER_SESSIONS_REVOKED',
        'SUCCESS',
        context,
        now,
        session.principal.internalUserId,
        'REVOKED',
      ),
    );
  }

  public async revokeOwnSession(
    reference: string,
    session: SessionAuthenticationResult,
    context: AuthenticationRequestContext,
  ): Promise<{ readonly current: boolean; readonly revoked: boolean }> {
    const now = this.clock.now();
    const current = reference === session.sessionReference;
    const result = await this.repository.revokeUserSessionByReference(
      session.principal.internalUserId,
      reference,
      now,
      'REVOKED_BY_USER',
      this.audit(
        'AUTH_SESSION_REVOKED_BY_USER',
        'SUCCESS',
        context,
        now,
        session.principal.internalUserId,
        'REVOKED',
      ),
    );
    return { current: result.revoked && current, revoked: result.revoked };
  }

  private audit(
    action: string,
    outcome: AuthorizationAuditInput['outcome'],
    context: AuthenticationRequestContext,
    occurredAtUtc: Date,
    actorId: string | undefined,
    state: string,
  ): AuthorizationAuditInput {
    return {
      action,
      ...(actorId === undefined ? {} : { actorId }),
      actorType: actorId === undefined ? 'PUBLIC' : 'STAFF',
      correlationId: context.correlationId,
      eventId: randomUUID(),
      occurredAtUtc,
      outcome,
      ...(outcome === 'SUCCESS' ? {} : { reasonCode: state }),
      requestId: context.requestId,
      safeMetadata: { state },
      sourceChannel: 'STAFF_WEB',
      ...(actorId === undefined ? {} : { targetId: actorId }),
      targetType: actorId === undefined ? 'Authentication' : 'InternalUser',
    };
  }
}
