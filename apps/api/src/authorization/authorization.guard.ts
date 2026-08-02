import type { CanonicalPermissionCode } from '@medar/security';
import type { AuthenticationStrength } from '@medar/types';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { AuthorizedRequest } from '../http/request-context';

import {
  AUDIT_AUTHORIZATION_SUCCESS,
  MINIMUM_AUTHENTICATION_STRENGTH,
  REQUIRED_PERMISSION,
  REQUIRES_DOCTOR_DATA,
  REQUIRES_GLOBAL_SCOPE,
} from './authorization.constants';
import { exceptionForAuthorizationDecision } from './authorization.exception';
import { AuthorizationAuditPersistenceError, AuthorizationService } from './authorization.service';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  public constructor(
    private readonly reflector: Reflector,
    private readonly authorizationService: AuthorizationService,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    const permission = this.reflector.getAllAndOverride<CanonicalPermissionCode | undefined>(
      REQUIRED_PERMISSION,
      [context.getHandler(), context.getClass()],
    );
    const requiredPermission = permission ?? 'authorization.metadata_missing';

    const requiresGlobalScope =
      this.reflector.getAllAndOverride<boolean | undefined>(REQUIRES_GLOBAL_SCOPE, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;
    const minimumAuthenticationStrength = this.reflector.getAllAndOverride<
      AuthenticationStrength | undefined
    >(MINIMUM_AUTHENTICATION_STRENGTH, [context.getHandler(), context.getClass()]);

    try {
      const decision = await this.authorizationService.evaluate({
        correlationId: request.correlationId,
        ...(request.principal === undefined ? {} : { principal: request.principal }),
        requestId: request.requestId,
        requirement: {
          auditSuccess:
            this.reflector.getAllAndOverride<boolean | undefined>(AUDIT_AUTHORIZATION_SUCCESS, [
              context.getHandler(),
              context.getClass(),
            ]) ?? false,
          doctorData:
            this.reflector.getAllAndOverride<boolean | undefined>(REQUIRES_DOCTOR_DATA, [
              context.getHandler(),
              context.getClass(),
            ]) ?? false,
          ...(minimumAuthenticationStrength === undefined ? {} : { minimumAuthenticationStrength }),
          permission: requiredPermission,
        },
        resourceScope: requiresGlobalScope
          ? { global: true }
          : (request.authorizationResourceScope ?? {}),
        sourceChannel: 'API',
      });
      request.authorizationDecision = decision;
      if (decision.outcome === 'ALLOW') {
        return true;
      }

      throw exceptionForAuthorizationDecision(decision.code);
    } catch (error: unknown) {
      if (error instanceof AuthorizationAuditPersistenceError) {
        throw new ServiceUnavailableException('Authorization evidence could not be persisted.');
      }
      throw error;
    }
  }
}
