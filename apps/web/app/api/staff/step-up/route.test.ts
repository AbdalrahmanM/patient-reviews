import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from './route';

const publicOrigin = 'https://medar-web.example.test';

const request = (returnPath = '/tr/staff/surveys/survey-1?stepUp=complete'): Request => {
  const form = new FormData();
  form.set('csrfToken', 'synthetic-csrf-token');
  form.set('purpose', 'OTHER_APPROVED_SENSITIVE_ACTION');
  form.set('returnPath', returnPath);
  return new Request('http://0.0.0.0:3000/api/staff/step-up', {
    body: form,
    headers: {
      cookie: 'm_s=synthetic-session',
      host: 'medar-web.example.test',
      'x-forwarded-host': 'medar-web.example.test',
      'x-forwarded-proto': 'https',
    },
    method: 'POST',
  });
};

describe('staff step-up web handoff', () => {
  beforeEach(() => {
    vi.stubEnv('HOSTNAME', '0.0.0.0');
    vi.stubEnv('PORT', '3000');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://medar-api.example.test');
    vi.stubEnv('STAFF_WEB_ORIGIN', publicOrigin);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('uses the canonical HTTPS staff origin when the API handoff fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 502 })));

    const response = await POST(request());

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(`${publicOrigin}/tr/staff/step-up-failed`);
    expect(response.headers.get('location')).not.toMatch(/0\.0\.0\.0|localhost|:3000/u);
  });

  it('preserves the CSRF-protected approved-purpose handoff and Entra redirect', async () => {
    const fetchMock = vi
      .fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValue(
        new Response(null, {
          headers: { location: 'https://login.microsoftonline.com/tenant/oauth2/v2.0/authorize' },
          status: 303,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const response = await POST(request());

    expect(response.headers.get('location')).toBe(
      'https://login.microsoftonline.com/tenant/oauth2/v2.0/authorize',
    );
    const [input, init] = fetchMock.mock.calls[0] ?? [];
    expect(input).toBe('https://medar-api.example.test/api/v1/auth/step-up');
    expect(init?.body).toBe(
      JSON.stringify({
        purpose: 'OTHER_APPROVED_SENSITIVE_ACTION',
        returnPath: '/tr/staff/surveys/survey-1?stepUp=complete',
      }),
    );
    expect(init?.headers).toMatchObject({ 'x-csrf-token': 'synthetic-csrf-token' });
    expect(init?.method).toBe('POST');
    expect(init?.redirect).toBe('manual');
  });
});
