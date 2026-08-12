// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';

import { AdministrationApi, AdministrationApiError, parseUser } from './administration-api';

const reference = '11111111-1111-4111-8111-111111111111';
const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, status });

afterEach(() => vi.unstubAllGlobals());

describe('administration API boundary', () => {
  it('parses a privacy-minimized user and rejects malformed responses', () => {
    expect(
      parseUser({
        createdAt: '2026-08-03T10:00:00.000Z',
        reference,
        status: 'ACTIVE',
        updatedAt: '2026-08-03T10:00:00.000Z',
        version: 1,
      }),
    ).toMatchObject({ reference, status: 'ACTIVE' });
    expect(() => parseUser({ id: 'database-id', reference: 'bad' })).toThrow(
      AdministrationApiError,
    );
  });

  it('does not obtain or attach CSRF for safe reads', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(json({ data: { items: [] } })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(new AdministrationApi('https://api.example').users()).resolves.toEqual({
      items: [],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).has('x-csrf-token')).toBe(false);
    expect(init?.credentials).toBe('include');
  });

  it('obtains a fresh CSRF token and attaches it only to the unsafe request', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ data: { csrfToken: 'csrf-value' } }))
      .mockResolvedValueOnce(json({ data: { status: 'DISABLED' } }));
    vi.stubGlobal('fetch', fetchMock);
    await new AdministrationApi('https://api.example').mutate(
      `/api/v1/admin/users/${reference}/disable`,
      { expectedVersion: 1, reasonCode: 'EMPLOYMENT_ENDED' },
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).has('x-csrf-token')).toBe(false);
    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('x-csrf-token')).toBe(
      'csrf-value',
    );
  });

  it('starts step-up directly at the API with the session-bound CSRF token', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ data: { csrfToken: 'csrf-value' } }))
      .mockResolvedValueOnce(
        json({ data: { authorizationUrl: 'https://login.example.test/authorize?state=opaque' } }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      new AdministrationApi('https://api.example').startStepUp(
        'OTHER_APPROVED_SENSITIVE_ACTION',
        '/en/staff/surveys/example?stepUp=complete',
      ),
    ).resolves.toBe('https://login.example.test/authorize?state=opaque');
    expect(fetchMock.mock.calls[1]?.[0]).toBe('https://api.example/api/v1/auth/step-up/browser');
    const init = fetchMock.mock.calls[1]?.[1];
    expect(init?.credentials).toBe('include');
    expect(new Headers(init?.headers).get('x-csrf-token')).toBe('csrf-value');
    expect(init?.body).toBe(
      JSON.stringify({
        purpose: 'OTHER_APPROVED_SENSITIVE_ACTION',
        returnPath: '/en/staff/surveys/example?stepUp=complete',
      }),
    );
  });

  it.each([
    [401, 'AUTHENTICATION_REQUIRED', 'authentication'],
    [403, 'FORBIDDEN', 'denied'],
    [403, 'STEP_UP_AUTHENTICATION_REQUIRED', 'step-up'],
    [404, 'NOT_FOUND', 'not-found'],
    [409, 'ADMINISTRATION_STALE_WRITE', 'stale'],
    [409, 'ADMINISTRATION_LAST_SUPER_ADMIN', 'last-super-admin'],
  ] as const)('maps safe HTTP %s / %s errors', async (status, code, kind) => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() =>
        Promise.resolve(json({ error: { code, correlationId: 'safe', message: 'safe' } }, status)),
      ),
    );
    await expect(new AdministrationApi('https://api.example').users()).rejects.toMatchObject({
      kind,
    });
  });
});
