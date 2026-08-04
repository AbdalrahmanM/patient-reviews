import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import type { AuthorizedRequest } from '../http/request-context';

import { AuthenticationService } from './authentication.service';

const safeMethods = ['GET', 'HEAD', 'OPTIONS'] as const;

@Injectable()
export class CsrfGuard implements CanActivate {
  public constructor(private readonly authentication: AuthenticationService) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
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
