import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { AuthorizedRequest } from '../http/request-context';

import { AuthenticationService } from './authentication.service';
import { SKIP_CSRF_PROTECTION } from './csrf.constants';

const safeMethods = ['GET', 'HEAD', 'OPTIONS'] as const;

@Injectable()
export class CsrfGuard implements CanActivate {
  public constructor(
    private readonly authentication: AuthenticationService,
    private readonly reflector: Reflector,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    const skipProtection =
      this.reflector.getAllAndOverride<boolean | undefined>(SKIP_CSRF_PROTECTION, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;
    if (skipProtection) return true;
    if (safeMethods.some((method) => method === request.method)) {
      return true;
    }
    const session = request.authenticatedSession;
    const header = request.header('x-csrf-token');
    if (
      session !== undefined &&
      this.authentication.validateCsrfToken(header, session.csrfTokenHash)
    ) {
      return true;
    }
    await this.authentication.auditCsrfRejected(session, {
      correlationId: request.correlationId,
      requestId: request.requestId,
    });
    throw new ForbiddenException('CSRF validation failed.');
  }
}
