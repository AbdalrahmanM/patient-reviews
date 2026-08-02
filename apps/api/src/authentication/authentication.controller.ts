import type { ApiEnvironment } from '@medar/config';
import type { ApiSuccess } from '@medar/types';
import { Controller, Get, Post, Query, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

import { readApiEnvironment } from '../config/api-environment';
import type { AuthorizedRequest } from '../http/request-context';

import { AuthenticationService } from './authentication.service';
import { AuthenticationBoundaryError } from './authentication.types';
import { clearSessionCookie, setSessionCookie } from './session-cookie';

@Controller('auth')
export class AuthenticationController {
  private readonly environment: ApiEnvironment;

  public constructor(
    private readonly authentication: AuthenticationService,
    config: ConfigService<ApiEnvironment, true>,
  ) {
    this.environment = readApiEnvironment(config);
  }

  @Get('login')
  public async login(
    @Query('locale') locale: string | undefined,
    @Query('returnPath') returnPath: string | undefined,
    @Req() request: AuthorizedRequest,
    @Res() response: Response,
  ): Promise<void> {
    const result = await this.authentication.startLogin(locale ?? 'tr', returnPath, request);
    response.setHeader('cache-control', 'no-store');
    response.redirect(302, result.authorizationUrl);
  }

  @Get('callback')
  public async callback(
    @Query('code') code: string | undefined,
    @Query('error') providerError: string | undefined,
    @Query('state') state: string | undefined,
    @Req() request: AuthorizedRequest,
    @Res() response: Response,
  ): Promise<void> {
    response.setHeader('cache-control', 'no-store');
    try {
      const result = await this.authentication.completeCallback(
        {
          ...(code === undefined ? {} : { code }),
          ...(providerError === undefined ? {} : { error: providerError }),
          ...(state === undefined ? {} : { state }),
        },
        request,
      );
      setSessionCookie(response, this.environment, result.sessionToken, result.absoluteExpiresAt);
      response.redirect(
        302,
        new URL(result.returnPath, this.environment.STAFF_WEB_ORIGIN).toString(),
      );
    } catch (error: unknown) {
      const locale = error instanceof AuthenticationBoundaryError ? error.locale : 'tr';
      clearSessionCookie(response, this.environment);
      response.redirect(
        302,
        `${this.environment.STAFF_WEB_ORIGIN}/${locale}/staff/authentication-error`,
      );
    }
  }

  @Get('session')
  public async session(
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<Readonly<Record<string, unknown>>>> {
    const session = request.authenticatedSession;
    if (session === undefined) {
      return { data: { authenticated: false } };
    }
    return { data: await this.authentication.getSessionStatus(session) };
  }

  @Get('csrf')
  public async csrf(
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<{ readonly csrfToken: string }>> {
    const session = request.authenticatedSession;
    if (session === undefined) {
      throw new UnauthorizedException();
    }
    return { data: { csrfToken: await this.authentication.issueCsrfToken(session.sessionId) } };
  }

  @Post('logout')
  public async logout(
    @Req() request: AuthorizedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<{ readonly providerLogoutUrl: string }>> {
    const session = request.authenticatedSession;
    if (session === undefined) {
      throw new UnauthorizedException();
    }
    const providerLogoutUrl = await this.authentication.logout(session, request);
    clearSessionCookie(response, this.environment);
    response.setHeader('cache-control', 'no-store');
    return { data: { providerLogoutUrl } };
  }
}
