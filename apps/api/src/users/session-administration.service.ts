import { randomUUID } from 'node:crypto';

import type {
  AuthenticationRepository,
  AuthorizationAuditInput,
  VerifiedRequestPrincipal,
} from '@medar/types';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';

import { AuthorizationService } from '../authorization/authorization.service';
import { AUTHENTICATION_REPOSITORY } from '../database/database.constants';

@Injectable()
export class SessionAdministrationService {
  public constructor(
    private readonly authorization: AuthorizationService,
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly repository: AuthenticationRepository,
  ) {}

  public async forceReauthentication(
    actor: VerifiedRequestPrincipal,
    targetInternalUserId: string,
    context: Readonly<{ correlationId: string; requestId: string }>,
  ): Promise<number> {
    const decision = await this.authorization.evaluate({
      correlationId: context.correlationId,
      principal: actor,
      requestId: context.requestId,
      requirement: {
        auditSuccess: true,
        minimumAuthenticationStrength: 'STEP_UP_VERIFIED',
        permission: 'user.manage',
      },
      resourceScope: { global: true },
      sourceChannel: 'API',
    });
    if (decision.code !== 'ALLOW') throw new ForbiddenException('Access denied.');
    const now = new Date();
    const audit = (action: string): AuthorizationAuditInput => ({
      action,
      actorId: actor.internalUserId,
      actorType: 'STAFF',
      authenticationStrength: actor.authenticationStrength,
      correlationId: context.correlationId,
      eventId: randomUUID(),
      occurredAtUtc: now,
      outcome: 'SUCCESS',
      requestId: context.requestId,
      safeMetadata: { state: 'REAUTHENTICATION_REQUIRED' },
      sourceChannel: 'API',
      targetId: targetInternalUserId,
      targetType: 'InternalUser',
    });
    return this.repository.forceUserReauthentication(targetInternalUserId, now, [
      audit('AUTH_SECURITY_STAMP_CHANGED'),
      audit('AUTH_ALL_USER_SESSIONS_REVOKED'),
    ]);
  }
}
