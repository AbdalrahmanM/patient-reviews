import type { ApiEnvironment } from '@medar/config';
import type { Response } from 'express';

export const readCookie = (cookieHeader: string | undefined, name: string): string | undefined => {
  if (cookieHeader === undefined) {
    return undefined;
  }
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 1 || part.slice(0, separator).trim() !== name) {
      continue;
    }
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch (_error: unknown) {
      return undefined;
    }
  }
  return undefined;
};

export const setSessionCookie = (
  response: Response,
  environment: ApiEnvironment,
  token: string,
  absoluteExpiresAt: Date,
): void => {
  response.cookie(environment.AUTH_SESSION_COOKIE_NAME, token, {
    expires: absoluteExpiresAt,
    httpOnly: true,
    path: '/',
    sameSite: environment.AUTH_COOKIE_SAME_SITE,
    secure: environment.AUTH_COOKIE_SECURE,
  });
};

export const clearSessionCookie = (response: Response, environment: ApiEnvironment): void => {
  response.clearCookie(environment.AUTH_SESSION_COOKIE_NAME, {
    httpOnly: true,
    path: '/',
    sameSite: environment.AUTH_COOKIE_SAME_SITE,
    secure: environment.AUTH_COOKIE_SECURE,
  });
};
