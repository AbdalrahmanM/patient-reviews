import type { ApiEnvironment } from '@medar/config';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Response } from 'express';

import { readApiEnvironment } from '../config/api-environment';
import type { AuthorizedRequest } from '../http/request-context';

import { AuthenticationService } from './authentication.service';
import { clearSessionCookie, readCookie, setSessionCookie } from './session-cookie';

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  private readonly cookieName: string;
  private readonly environment: ApiEnvironment;

  public constructor(
    private readonly authentication: AuthenticationService,
    config: ConfigService<ApiEnvironment, true>,
  ) {
    this.cookieName = config.getOrThrow('AUTH_SESSION_COOKIE_NAME', { infer: true });
    this.environment = readApiEnvironment(config);
  }

  public async use(
    request: AuthorizedRequest,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    const suppliedToken = readCookie(request.headers.cookie, this.cookieName);
    if (suppliedToken === undefined) {
      next();
      return;
    }
    const session = await this.authentication.authenticateSession(suppliedToken, {
      correlationId: request.correlationId,
      requestId: request.requestId,
    });
    if (session === undefined) {
      clearSessionCookie(response, this.environment);
      next();
      return;
    }
    request.authenticatedSession = session;
    request.principal = session.principal;
    if (session.replacementSessionToken !== undefined) {
      setSessionCookie(
        response,
        this.environment,
        session.replacementSessionToken,
        session.absoluteExpiresAt,
      );
    }
    next();
  }
}
