import type { AuthenticationRepository, VerifiedRequestPrincipal } from '@medar/types';
import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { AuthorizationService } from '../authorization/authorization.service';

import { SessionAdministrationService } from './session-administration.service';

const actor: VerifiedRequestPrincipal = {
  authenticationStrength: 'STEP_UP_VERIFIED',
  internalUserId: '11111111-1111-4111-8111-111111111111',
  kind: 'VERIFIED_INTERNAL',
};
const target = '22222222-2222-4222-8222-222222222222';
const context = { correlationId: 'correlation-1234', requestId: 'request-1234' } as const;

describe('SessionAdministrationService', () => {
  it('requires central user.manage authorization with step-up', async () => {
    const authorization = {
      evaluate: vi.fn(() =>
        Promise.resolve({
          code: 'DENY_STEP_UP_REQUIRED' as const,
          evaluatedAt: new Date(),
          outcome: 'DENY' as const,
          requiredPermission: 'user.manage',
        }),
      ),
    } as unknown as AuthorizationService;
    const force = vi.fn<AuthenticationRepository['forceUserReauthentication']>(() =>
      Promise.resolve(0),
    );
    const repository = {
      forceUserReauthentication: force,
    } as unknown as AuthenticationRepository;
    await expect(
      new SessionAdministrationService(authorization, repository).forceReauthentication(
        { ...actor, authenticationStrength: 'MFA' },
        target,
        context,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(force).not.toHaveBeenCalled();
  });

  it('atomically advances the stamp, revokes all sessions, and supplies safe audits', async () => {
    const authorization = {
      evaluate: vi.fn(() =>
        Promise.resolve({
          code: 'ALLOW' as const,
          evaluatedAt: new Date(),
          outcome: 'ALLOW' as const,
          requiredPermission: 'user.manage',
        }),
      ),
    } as unknown as AuthorizationService;
    const force = vi.fn<AuthenticationRepository['forceUserReauthentication']>(() =>
      Promise.resolve(3),
    );
    const repository = {
      forceUserReauthentication: force,
    } as unknown as AuthenticationRepository;
    await expect(
      new SessionAdministrationService(authorization, repository).forceReauthentication(
        actor,
        target,
        context,
      ),
    ).resolves.toBe(3);
    expect(force).toHaveBeenCalledWith(target, expect.any(Date), [
      expect.objectContaining({ action: 'AUTH_SECURITY_STAMP_CHANGED', targetId: target }),
      expect.objectContaining({ action: 'AUTH_ALL_USER_SESSIONS_REVOKED', targetId: target }),
    ]);
    expect(JSON.stringify(force.mock.calls)).not.toMatch(/token|cookie|sessionId|email/iu);
  });
});
