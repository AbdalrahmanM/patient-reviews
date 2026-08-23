import { afterEach, describe, expect, it, vi } from 'vitest';

import { SurveyAdministrationApi, type SurveyApiError } from './survey-api';

const response = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, status });

afterEach(() => vi.restoreAllMocks());

describe('typed survey administration API client', () => {
  it.each([
    [401, 'authentication'],
    [403, 'denied'],
    [404, 'not-found'],
    [409, 'stale'],
    [412, 'stale'],
  ] as const)('maps HTTP %s to %s without exposing the response body', async (status, kind) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      response(status, { error: { code: 'SAFE_ERROR' } }),
    );
    await expect(
      new SurveyAdministrationApi('https://api.example').surveys(),
    ).rejects.toMatchObject({ kind, status } satisfies Partial<SurveyApiError>);
  });

  it('handles step-up and CSRF errors as explicit safe states', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      response(403, { error: { code: 'STEP_UP_AUTHENTICATION_REQUIRED' } }),
    );
    await expect(
      new SurveyAdministrationApi('https://api.example').surveys(),
    ).rejects.toMatchObject({ kind: 'step-up' });
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, { data: { csrfToken: 'synthetic-csrf' } }))
      .mockResolvedValueOnce(response(403, { error: { code: 'CSRF_INVALID' } }));
    await expect(
      new SurveyAdministrationApi('https://api.example').createSurvey(
        'synthetic_survey',
        'SERVICE',
      ),
    ).rejects.toMatchObject({ kind: 'csrf' });
  });

  it('maps a survey machine-code conflict without exposing server details', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, { data: { csrfToken: 'synthetic-csrf' } }))
      .mockResolvedValueOnce(response(409, { error: { code: 'SURVEY_MACHINE_CODE_CONFLICT' } }));

    await expect(
      new SurveyAdministrationApi('https://api.example').createSurvey('test01', 'SERVICE'),
    ).rejects.toMatchObject({ kind: 'duplicate', status: 409 });
  });

  it('gets a fresh CSRF value for an unsafe request and includes credentials', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, { data: { csrfToken: 'synthetic-csrf' } }))
      .mockResolvedValueOnce(
        response(200, {
          data: {
            draftReference: '11111111-1111-4111-8111-111111111111',
            reference: '22222222-2222-4222-8222-222222222222',
          },
        }),
      );
    await new SurveyAdministrationApi('https://api.example').createSurvey(
      'synthetic_survey',
      'SERVICE',
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      'https://api.example/api/v1/admin/surveys',
      expect.objectContaining({ credentials: 'include', method: 'POST' }),
    );
    const init = request.mock.calls[1]?.[1];
    expect(new Headers(init?.headers).get('x-csrf-token')).toBe('synthetic-csrf');
  });

  it('does not JSON-parse a successful 204 mutation response', async () => {
    const noContent = new Response(null, { status: 204 });
    const json = vi.spyOn(noContent, 'json');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, { data: { csrfToken: 'synthetic-csrf' } }))
      .mockResolvedValueOnce(noContent);

    await expect(
      new SurveyAdministrationApi('https://api.example').transition(
        '55555555-5555-4555-8555-555555555555',
        'suspend',
        'ADMINISTRATIVE',
        3,
      ),
    ).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });

  it('parses the established survey-detail contract without organization-context fields', async () => {
    const surveyReference = '22222222-2222-4222-8222-222222222222';
    const versionReference = '11111111-1111-4111-8111-111111111111';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      response(200, {
        data: {
          category: 'SERVICE',
          createdAt: '2026-08-01T10:00:00.000Z',
          machineCode: 'legacy_pilot_survey',
          purpose: 'GENERAL',
          reference: surveyReference,
          status: 'ACTIVE',
          updatedAt: '2026-08-02T10:00:00.000Z',
          version: 3,
          versions: [
            {
              createdAt: '2026-08-01T10:00:00.000Z',
              publishedAt: '2026-08-02T10:00:00.000Z',
              reference: versionReference,
              status: 'PUBLISHED',
              updatedAt: '2026-08-02T10:00:00.000Z',
              version: 2,
              versionNumber: 1,
            },
          ],
        },
      }),
    );

    await expect(
      new SurveyAdministrationApi('https://api.example').survey(surveyReference),
    ).resolves.toMatchObject({
      machineCode: 'legacy_pilot_survey',
      reference: surveyReference,
      versions: [{ reference: versionReference, status: 'PUBLISHED' }],
    });
  });

  it('sends the exact conditional policy contract with both question designations', async () => {
    const versionReference = '11111111-1111-4111-8111-111111111111';
    const commentReference = '22222222-2222-4222-8222-222222222222';
    const reasonReference = '33333333-3333-4333-8333-333333333333';
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, { data: { csrfToken: 'synthetic-csrf' } }))
      .mockResolvedValueOnce(response(200, { data: { status: 'UPDATED' } }));

    await new SurveyAdministrationApi('https://api.example').updatePolicy(
      versionReference,
      commentReference,
      reasonReference,
      14,
    );

    const init = request.mock.calls[1]?.[1];
    if (typeof init?.body !== 'string') throw new Error('Policy request body is missing.');
    expect(JSON.parse(init.body) as unknown).toEqual({
      effect: 'REQUIRE_FREE_TEXT',
      expectedVersion: 14,
      maximumCharacters: 1000,
      minimumCharacters: 20,
      minimumWords: 4,
      operator: 'LESS_THAN_OR_EQUAL',
      structuredReasonQuestionReference: reasonReference,
      targetQuestionReference: commentReference,
      threshold: 3,
      triggerScope: 'ANY_RATING',
    });
  });

  it('parses localized governed distribution contexts from the protected API', async () => {
    const contextReference = '77777777-7777-4777-8777-777777777777';
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      response(200, {
        data: [
          {
            active: true,
            code: 'cardiology',
            label: 'Cardiology',
            nameAr: 'طب القلب',
            nameEn: 'Cardiology',
            nameTr: 'Kardiyoloji',
            path: 'Hospital / Cardiology',
            reference: contextReference,
            type: 'DEPARTMENT',
            version: 1,
          },
        ],
      }),
    );

    await expect(
      new SurveyAdministrationApi('https://api.example').governedContexts('en'),
    ).resolves.toEqual([
      {
        active: true,
        code: 'cardiology',
        label: 'Cardiology',
        nameAr: 'طب القلب',
        nameEn: 'Cardiology',
        nameTr: 'Kardiyoloji',
        path: 'Hospital / Cardiology',
        reference: contextReference,
        type: 'DEPARTMENT',
        version: 1,
      },
    ]);
    expect(request).toHaveBeenCalledWith(
      'https://api.example/api/v1/admin/distribution-contexts?locale=en',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('parses the Room QR summary from the protected organization projection', async () => {
    const roomReference = '77777777-7777-4777-8777-777777777777';
    const qrReference = '88888888-8888-4888-8888-888888888888';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      response(200, {
        data: [
          {
            active: true,
            code: 'room_a_3_303',
            displayCode: '303',
            label: 'Room 303',
            nameAr: 'غرفة 303',
            nameEn: 'Room 303',
            nameTr: 'Oda 303',
            path: 'Hospital / A / Floor 3 / Room 303',
            qrSourceReference: qrReference,
            qrStatus: 'ACTIVE',
            reference: roomReference,
            type: 'ROOM',
            version: 2,
          },
        ],
      }),
    );
    await expect(
      new SurveyAdministrationApi('https://api.example').organizationContexts('en'),
    ).resolves.toMatchObject([
      { qrSourceReference: qrReference, qrStatus: 'ACTIVE', reference: roomReference },
    ]);
  });

  it('parses current Room placement metadata in QR list summaries', async () => {
    const sourceReference = '88888888-8888-4888-8888-888888888888';
    const roomReference = '77777777-7777-4777-8777-777777777777';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      response(200, {
        data: {
          items: [
            {
              createdAt: '2026-08-22T08:00:00.000Z',
              currentPlacement: { contextReference: roomReference, contextType: 'ROOM' },
              machineCode: 'room_qr_technical_302',
              publicReference: `qrs_${'a'.repeat(43)}`,
              reference: sourceReference,
              status: 'ACTIVE',
              updatedAt: '2026-08-22T08:00:00.000Z',
              version: 1,
            },
          ],
        },
      }),
    );

    await expect(new SurveyAdministrationApi('https://api.example').qrSources()).resolves.toEqual({
      items: [
        expect.objectContaining({
          currentPlacement: { contextReference: roomReference, contextType: 'ROOM' },
          reference: sourceReference,
        }),
      ],
    });
  });

  it('does not filter supported hierarchical context types', async () => {
    const types = [
      'HOSPITAL',
      'BUILDING',
      'DEPARTMENT',
      'CLINIC',
      'FLOOR',
      'ROOM',
      'SERVICE_POINT',
    ] as const;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      response(200, {
        data: types.map((type, index) => ({
          active: true,
          code: `context_${String(index)}`,
          label: type,
          nameAr: type,
          nameEn: type,
          nameTr: type,
          path: `Hospital / ${type}`,
          reference: `${String(index + 1).padStart(8, '0')}-1111-4111-8111-111111111111`,
          type,
          version: 1,
        })),
      }),
    );

    const contexts = await new SurveyAdministrationApi('https://api.example').governedContexts(
      'en',
    );
    expect(contexts.map((context) => context.type)).toEqual(types);
  });

  it('contains no response submission method or endpoint', () => {
    const client = new SurveyAdministrationApi('https://api.example');
    expect('submit' in client).toBe(false);
    expect(JSON.stringify(Object.getOwnPropertyNames(Object.getPrototypeOf(client)))).not.toContain(
      'response',
    );
  });

  it.each([
    ['svg', 'image/svg+xml'],
    ['png', 'image/png'],
  ] as const)('loads a protected %s artifact with credentials', async (format, contentType) => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response('synthetic', { headers: { 'content-type': contentType }, status: 200 }),
      );
    await expect(
      new SurveyAdministrationApi('https://api.example').artifact(
        '55555555-5555-4555-8555-555555555555',
        format,
      ),
    ).resolves.toBeInstanceOf(Blob);
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining(`/qr.${format}`),
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('reports artifact authentication failure without consuming unsafe content', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(401, { error: { code: 'AUTH' } }));
    await expect(
      new SurveyAdministrationApi('https://api.example').artifact(
        '55555555-5555-4555-8555-555555555555',
        'svg',
      ),
    ).rejects.toMatchObject({ kind: 'authentication', status: 401 });
  });
});
