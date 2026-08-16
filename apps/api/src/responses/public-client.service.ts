import { createHash, randomBytes } from 'node:crypto';

import type { ApiEnvironment } from '@medar/config';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

import { readCookie } from '../authentication/session-cookie';

export const PUBLIC_CLIENT_COOKIE_NAME = 'm_pc';
export const PUBLIC_CLIENT_COOKIE_MAX_AGE_SECONDS = 2_592_000;
const publicClientPattern = /^[A-Za-z0-9_-]{43}$/u;

export interface PublicClientIdentity {
  readonly hash: string;
}

@Injectable()
export class PublicClientService {
  readonly #sameSite: ApiEnvironment['AUTH_COOKIE_SAME_SITE'];
  readonly #secure: boolean;

  public constructor(config: ConfigService<ApiEnvironment, true>) {
    this.#sameSite = config.getOrThrow('AUTH_COOKIE_SAME_SITE', { infer: true });
    this.#secure = config.getOrThrow('AUTH_COOKIE_SECURE', { infer: true });
  }

  public identify(request: Request, response: Response): PublicClientIdentity {
    const existing = readCookie(request.headers.cookie, PUBLIC_CLIENT_COOKIE_NAME);
    const value =
      existing !== undefined && publicClientPattern.test(existing)
        ? existing
        : randomBytes(32).toString('base64url');
    if (existing !== value) {
      response.cookie(PUBLIC_CLIENT_COOKIE_NAME, value, {
        httpOnly: true,
        maxAge: PUBLIC_CLIENT_COOKIE_MAX_AGE_SECONDS * 1000,
        path: '/api/v1/public/survey-sources',
        sameSite: this.#sameSite,
        secure: this.#secure,
      });
    }
    return { hash: createHash('sha256').update(value).digest('hex') };
  }
}
