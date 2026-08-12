import type { ApiEnvironment } from '@medar/config';
import type { ApiSuccess } from '@medar/types';
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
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

  @Post('step-up')
  public async stepUp(
    @Body() body: Readonly<{ purpose?: string; returnPath?: string }>,
    @Req() request: AuthorizedRequest,
    @Res() response: Response,
  ): Promise<void> {
    const session = request.authenticatedSession;
    if (session === undefined) throw new UnauthorizedException();
    const result = await this.authentication.startStepUp(
      body.purpose ?? '',
      body.returnPath,
      session,
      request,
    );
    response.setHeader('cache-control', 'no-store');
    response.redirect(303, result.authorizationUrl);
  }

  @Post('step-up/browser')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  public async stepUpBrowser(
    @Body() body: Readonly<{ purpose?: string; returnPath?: string }>,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<{ readonly authorizationUrl: string }>> {
    const session = request.authenticatedSession;
    if (session === undefined) throw new UnauthorizedException();
    const result = await this.authentication.startStepUp(
      body.purpose ?? '',
      body.returnPath,
      session,
      request,
    );
    return { data: { authorizationUrl: result.authorizationUrl } };
  }

  @Get('step-up/callback')
  public async stepUpCallback(
    @Query('code') code: string | undefined,
    @Query('error') providerError: string | undefined,
    @Query('state') state: string | undefined,
    @Req() request: AuthorizedRequest,
    @Res() response: Response,
  ): Promise<void> {
    const session = request.authenticatedSession;
    response.setHeader('cache-control', 'no-store');
    if (session === undefined) {
      clearSessionCookie(response, this.environment);
      response.redirect(
        302,
        `${this.environment.STAFF_WEB_ORIGIN}/tr/staff/reauthentication-required`,
      );
      return;
    }
    try {
      const result = await this.authentication.completeStepUpCallback(
        {
          ...(code === undefined ? {} : { code }),
          ...(providerError === undefined ? {} : { error: providerError }),
          ...(state === undefined ? {} : { state }),
        },
        session,
        request,
      );
      setSessionCookie(response, this.environment, result.sessionToken, result.absoluteExpiresAt);
      response.redirect(
        302,
        new URL(result.returnPath, this.environment.STAFF_WEB_ORIGIN).toString(),
      );
    } catch (_error: unknown) {
      response.redirect(
        302,
        `${this.environment.STAFF_WEB_ORIGIN}/${session.locale}/staff/step-up-failed`,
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

  @Get('sessions')
  public async sessions(
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<readonly Readonly<Record<string, unknown>>[]>> {
    const session = request.authenticatedSession;
    if (session === undefined) throw new UnauthorizedException();
    return { data: await this.authentication.listSessions(session, request) };
  }

  @Post('sessions/revoke-others')
  public async revokeOthers(
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<{ readonly revoked: number }>> {
    const session = request.authenticatedSession;
    if (session === undefined) throw new UnauthorizedException();
    return { data: { revoked: await this.authentication.revokeOtherSessions(session, request) } };
  }

  @Post('sessions/:sessionReference/revoke')
  public async revokeSession(
    @Param('sessionReference', new ParseUUIDPipe({ version: '4' })) sessionReference: string,
    @Req() request: AuthorizedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<{ readonly revoked: boolean }>> {
    const session = request.authenticatedSession;
    if (session === undefined) throw new UnauthorizedException();
    const result = await this.authentication.revokeOwnSession(sessionReference, session, request);
    if (result.current) clearSessionCookie(response, this.environment);
    return { data: { revoked: result.revoked } };
  }
}
