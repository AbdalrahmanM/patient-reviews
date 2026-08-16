import { createHash } from 'node:crypto';

import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { apiTestEnvironment } from '../../test/api-test-environment';

import {
  PUBLIC_CLIENT_COOKIE_MAX_AGE_SECONDS,
  PUBLIC_CLIENT_COOKIE_NAME,
  PublicClientService,
} from './public-client.service';

describe('PublicClientService', () => {
  it('issues a separate opaque production-secure HttpOnly cookie and returns only its hash', () => {
    const cookie = vi.fn();
    const service = new PublicClientService(
      new ConfigService({ ...apiTestEnvironment, AUTH_COOKIE_SECURE: true }),
    );
    const identity = service.identify(
      { headers: {} } as Request,
      { cookie } as unknown as Response,
    );
    expect(identity.hash).toMatch(/^[0-9a-f]{64}$/u);
    expect(cookie).toHaveBeenCalledWith(
      PUBLIC_CLIENT_COOKIE_NAME,
      expect.stringMatching(/^[A-Za-z0-9_-]{43}$/u),
      {
        httpOnly: true,
        maxAge: PUBLIC_CLIENT_COOKIE_MAX_AGE_SECONDS * 1000,
        path: '/api/v1/public/survey-sources',
        sameSite: 'lax',
        secure: true,
      },
    );
  });

  it('reuses a valid cookie without reissuing it and never returns the raw value', () => {
    const raw = 'A'.repeat(43);
    const cookie = vi.fn();
    const service = new PublicClientService(new ConfigService(apiTestEnvironment));
    const identity = service.identify(
      { headers: { cookie: `${PUBLIC_CLIENT_COOKIE_NAME}=${raw}; m_s=staff-session` } } as Request,
      { cookie } as unknown as Response,
    );
    expect(identity).toEqual({ hash: createHash('sha256').update(raw).digest('hex') });
    expect(JSON.stringify(identity)).not.toContain(raw);
    expect(cookie).not.toHaveBeenCalled();
  });
});
