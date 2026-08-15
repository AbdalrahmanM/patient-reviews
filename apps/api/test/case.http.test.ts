import type { DatabasePort } from '@medar/database';
import type {
  AuthorizationRepository,
  AuthorizationSnapshot,
  CaseDetail,
  CaseRepository,
  CaseScope,
  VerifiedRequestPrincipal,
} from '@medar/types';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request, { type Test as SuperTestOperation } from 'supertest';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';

import { AppModule } from '../src/app.module';
import {
  AuthenticationService,
  type SessionAuthenticationResult,
} from '../src/authentication/authentication.service';
import { configureApiApplication } from '../src/bootstrap';
import {
  AUTHORIZATION_REPOSITORY,
  CASE_REPOSITORY,
  DATABASE_PORT,
} from '../src/database/database.constants';

import { apiTestEnvironment as environment } from './api-test-environment';

const userId = '11111111-1111-4111-8111-111111111111';
const departmentA = '22222222-2222-4222-8222-222222222222';
const departmentB = '33333333-3333-4333-8333-333333333333';
const caseA = '44444444-4444-4444-8444-444444444444';
const caseB = '55555555-5555-4555-8555-555555555555';
const doctorCase = '66666666-6666-4666-8666-666666666666';

const principal: VerifiedRequestPrincipal = {
  authenticationStrength: 'STANDARD',
  externalIdentityId: '77777777-7777-4777-8777-777777777777',
  internalUserId: userId,
  kind: 'VERIFIED_INTERNAL',
};
const session: SessionAuthenticationResult = {
  absoluteExpiresAt: new Date('2026-08-10T20:00:00.000Z'),
  csrfTokenHash: 'synthetic-csrf-hash',
  externalIdentityId: '77777777-7777-4777-8777-777777777777',
  locale: 'en',
  principal,
  sessionId: '88888888-8888-4888-8888-888888888888',
  sessionReference: '99999999-9999-4999-8999-999999999999',
  version: 1,
};

const detail = (input: {
  readonly category?: CaseDetail['category'];
  readonly reference: string;
  readonly scope?: CaseScope;
  readonly status?: CaseDetail['status'];
  readonly version?: number;
}): CaseDetail => ({
  sourceSurveyRemoved: false,
  category: input.category ?? 'DEPARTMENT',
  createdAt: new Date('2026-08-09T08:00:00.000Z'),
  openedAt: new Date('2026-08-09T08:00:00.000Z'),
  priority: 'HIGH',
  reference: input.reference,
  responseReference: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  scope: input.scope ?? { departmentId: departmentA },
  status: input.status ?? 'NEW',
  submittedLocale: 'en',
  triggerAnswers: [{ questionCode: 'overall_rating', ratingValue: 2 }],
  updatedAt: new Date('2026-08-09T08:00:00.000Z'),
  version: input.version ?? 1,
});

const snapshot = (input?: {
  readonly deniedPermission?: string;
  readonly doctorEligible?: boolean;
  readonly permissions?: readonly string[];
  readonly roleCode?: string;
  readonly scope?: { readonly referenceId?: string; readonly type: 'DEPARTMENT' | 'GLOBAL' };
  readonly status?: 'ACTIVE' | 'DISABLED';
}): AuthorizationSnapshot => ({
  assignments: [
    {
      directPermissionCodes: [],
      effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      roleCode: input?.roleCode ?? 'DEPARTMENT_MANAGER',
      rolePermissionCodes: input?.permissions ?? ['case.read', 'case.update_status'],
      scopes: [input?.scope ?? { referenceId: departmentA, type: 'DEPARTMENT' }],
      status: 'ACTIVE',
    },
  ],
  doctorEligibility:
    input?.doctorEligible === true
      ? [
          {
            effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
            status: 'ACTIVE',
          },
        ]
      : [],
  explicitDenies:
    input?.deniedPermission === undefined
      ? []
      : [
          {
            effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
            permissionCode: input.deniedPermission,
            scope: { type: 'GLOBAL' },
          },
        ],
  internalUserId: userId,
  userStatus: input?.status ?? 'ACTIVE',
});

interface Harness {
  readonly application: NestExpressApplication;
  readonly appendAuditEventMock: Mock<AuthorizationRepository['appendAuditEvent']>;
  readonly caseRepository: CaseRepository;
  readonly listCasesMock: Mock<CaseRepository['listCases']>;
  readonly transitionCaseMock: Mock<CaseRepository['transitionCase']>;
}
const openApplications: NestExpressApplication[] = [];

const requireRecord = (value: unknown): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('Expected an object response body.');
  }
  return value as Record<string, unknown>;
};

const createApplication = async (input?: {
  readonly authorization?: AuthorizationSnapshot;
  readonly cases?: readonly CaseDetail[];
  readonly transitionResult?: 'APPLIED' | 'CONFLICT' | 'INVALID_STATE' | 'NOT_FOUND';
}): Promise<Harness> => {
  const cases = input?.cases ?? [
    detail({ reference: caseA }),
    detail({ reference: caseB, scope: { departmentId: departmentB } }),
  ];
  const database: DatabasePort = {
    connect: () => Promise.resolve(),
    disconnect: () => Promise.resolve(),
    isReady: () => Promise.resolve(true),
  };
  const authentication = {
    auditCsrfRejected: vi.fn(() => Promise.resolve()),
    authenticateSession: vi.fn((token: string) =>
      Promise.resolve(token === 'case-session' ? session : undefined),
    ),
    validateCsrfToken: vi.fn((token: string | undefined) => token === 'synthetic-csrf-token'),
  } as unknown as AuthenticationService;
  const appendAuditEventMock = vi.fn<AuthorizationRepository['appendAuditEvent']>(() =>
    Promise.resolve(),
  );
  const authorizationRepository = {
    appendAuditEvent: appendAuditEventMock,
    findAuthorizationSnapshot: vi.fn<AuthorizationRepository['findAuthorizationSnapshot']>(() =>
      Promise.resolve(input?.authorization ?? snapshot()),
    ),
  } as AuthorizationRepository;
  const listCasesMock = vi.fn<CaseRepository['listCases']>(
    (query, allowedScopes, global, doctorData) => {
      const visible = cases.filter(
        (item) =>
          (item.category !== 'DOCTORS' || doctorData) &&
          (global ||
            allowedScopes.some(
              (scope) =>
                scope.departmentId !== undefined && scope.departmentId === item.scope.departmentId,
            )),
      );
      return Promise.resolve({ items: visible.slice(0, query.limit) });
    },
  );
  const transitionCaseMock = vi.fn<CaseRepository['transitionCase']>(() =>
    Promise.resolve(input?.transitionResult ?? 'APPLIED'),
  );
  const caseRepository = {
    createDailyAlertBatches: vi.fn<CaseRepository['createDailyAlertBatches']>(() =>
      Promise.resolve({ batchesCreated: 0, casesIncluded: 0 }),
    ),
    findCase: vi.fn<CaseRepository['findCase']>((reference) =>
      Promise.resolve(cases.find((item) => item.reference === reference)),
    ),
    listCases: listCasesMock,
    transitionCase: transitionCaseMock,
  } satisfies CaseRepository;
  const moduleReference = await Test.createTestingModule({
    imports: [AppModule.register(environment)],
  })
    .overrideProvider(DATABASE_PORT)
    .useValue(database)
    .overrideProvider(AuthenticationService)
    .useValue(authentication)
    .overrideProvider(AUTHORIZATION_REPOSITORY)
    .useValue(authorizationRepository)
    .overrideProvider(CASE_REPOSITORY)
    .useValue(caseRepository)
    .compile();
  const application = moduleReference.createNestApplication<NestExpressApplication>();
  configureApiApplication(application, environment);
  await application.init();
  openApplications.push(application);
  return {
    application,
    appendAuditEventMock,
    caseRepository,
    listCasesMock,
    transitionCaseMock,
  };
};

const authenticated = (operation: SuperTestOperation): SuperTestOperation =>
  operation.set('Cookie', 'm_s=case-session');
const mutation = (operation: SuperTestOperation): SuperTestOperation =>
  authenticated(operation).set('x-csrf-token', 'synthetic-csrf-token');

afterEach(async () => {
  await Promise.all(openApplications.splice(0).map(async (application) => application.close()));
});

describe('Case HTTP/RBAC/security boundary', () => {
  it('denies unauthenticated list, detail, and mutation and exposes no public administration route', async () => {
    const { application } = await createApplication();
    const server = application.getHttpServer();
    expect((await request(server).get('/api/v1/cases')).status).toBe(403);
    expect((await request(server).get(`/api/v1/cases/${caseA}`)).status).toBe(403);
    expect(
      (
        await request(server)
          .patch(`/api/v1/cases/${caseA}/status`)
          .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      ).status,
    ).toBe(403);
    await request(server).get('/api/v1/public/cases').expect(404);
  });

  it('denies inactive staff and users missing case.read', async () => {
    for (const authorization of [snapshot({ status: 'DISABLED' }), snapshot({ permissions: [] })]) {
      const { application } = await createApplication({ authorization });
      await authenticated(request(application.getHttpServer()).get('/api/v1/cases')).expect(403);
    }
  });

  it('denies mutation without case.update_status', async () => {
    const { application } = await createApplication({
      authorization: snapshot({ permissions: ['case.read'] }),
    });
    await mutation(request(application.getHttpServer()).patch(`/api/v1/cases/${caseA}/status`))
      .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      .expect(403);
  });

  it('makes an explicit deny authoritative and records privacy-minimized authorization audit metadata', async () => {
    const { application, appendAuditEventMock } = await createApplication({
      authorization: snapshot({ deniedPermission: 'case.read' }),
    });
    await authenticated(request(application.getHttpServer()).get(`/api/v1/cases/${caseA}`)).expect(
      403,
    );
    expect(appendAuditEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        safeMetadata: { doctorData: false, requiredPermission: 'case.read' },
      }),
    );
    expect(JSON.stringify(appendAuditEventMock.mock.calls)).not.toMatch(
      /comment|patient|phone|email|overall_rating|ratingValue/iu,
    );
  });

  it('allows an authorized in-scope detail and returns only the safe contract', async () => {
    const { application } = await createApplication();
    const response = await authenticated(
      request(application.getHttpServer()).get(`/api/v1/cases/${caseA}`),
    ).expect(200);
    const body: unknown = response.body;
    const data = requireRecord(requireRecord(body)['data']);
    expect(data).toMatchObject({
      reference: caseA,
      scope: { departmentId: departmentA },
    });
    expect(typeof data['responseReference']).toBe('string');
    expect(JSON.stringify(body)).not.toMatch(
      /internalUserId|caseId|responseId|answerId|payloadDigest|idempotency|token|cookie|sql|prisma|stack/iu,
    );
  });

  it('denies cross-department detail and BOLA access through another opaque reference', async () => {
    const { application } = await createApplication();
    await authenticated(request(application.getHttpServer()).get(`/api/v1/cases/${caseB}`)).expect(
      403,
    );
  });

  it('passes governed scopes into the database list and never returns an out-of-scope case', async () => {
    const { application, listCasesMock } = await createApplication();
    const response = await authenticated(
      request(application.getHttpServer()).get('/api/v1/cases?limit=25'),
    ).expect(200);
    const body: unknown = response.body;
    const items = requireRecord(requireRecord(body)['data'])['items'];
    if (!Array.isArray(items)) throw new TypeError('Expected Case list items.');
    expect(items.map((item: unknown) => requireRecord(item)['reference'])).toEqual([caseA]);
    expect(listCasesMock).toHaveBeenCalledWith(
      expect.anything(),
      [{ departmentId: departmentA }],
      false,
      false,
    );
  });

  it('keeps department and service-equivalent scope references isolated', async () => {
    const { application } = await createApplication({
      authorization: snapshot({ scope: { referenceId: departmentB, type: 'DEPARTMENT' } }),
    });
    await authenticated(request(application.getHttpServer()).get(`/api/v1/cases/${caseA}`)).expect(
      403,
    );
    await authenticated(request(application.getHttpServer()).get(`/api/v1/cases/${caseB}`)).expect(
      200,
    );
  });

  it('restricts doctor cases to an approved role with active doctor eligibility', async () => {
    const doctor = detail({ category: 'DOCTORS', reference: doctorCase });
    for (const roleCode of [
      'DEPARTMENT_MANAGER',
      'NURSING_LEADERSHIP',
      'QUALITY_PATIENT_EXPERIENCE',
    ]) {
      const { application } = await createApplication({
        authorization: snapshot({ doctorEligible: true, roleCode }),
        cases: [doctor],
      });
      await authenticated(
        request(application.getHttpServer()).get(`/api/v1/cases/${doctorCase}`),
      ).expect(403);
    }
    const { application } = await createApplication({
      authorization: snapshot({ doctorEligible: true, roleCode: 'CHIEF_MEDICAL_OFFICER' }),
      cases: [doctor],
    });
    await authenticated(
      request(application.getHttpServer()).get(`/api/v1/cases/${doctorCase}`),
    ).expect(200);
  });

  it('requires doctor eligibility even for an otherwise approved canonical role', async () => {
    const { application } = await createApplication({
      authorization: snapshot({ roleCode: 'GENERAL_MANAGER', scope: { type: 'GLOBAL' } }),
      cases: [detail({ category: 'DOCTORS', reference: doctorCase })],
    });
    await authenticated(
      request(application.getHttpServer()).get(`/api/v1/cases/${doctorCase}`),
    ).expect(403);
  });

  it('enforces bounded pagination and rejects invalid filters, sorting, and opaque references', async () => {
    const { application } = await createApplication();
    const server = application.getHttpServer();
    await authenticated(request(server).get('/api/v1/cases?limit=100')).expect(200);
    await authenticated(request(server).get('/api/v1/cases?limit=101')).expect(400);
    await authenticated(request(server).get('/api/v1/cases?status=UNKNOWN')).expect(400);
    await authenticated(request(server).get('/api/v1/cases?sort=createdAt')).expect(400);
    await authenticated(request(server).get('/api/v1/cases/not-a-reference')).expect(400);
  });

  it('denies missing and invalid CSRF before a case mutation', async () => {
    const { application, transitionCaseMock } = await createApplication();
    const server = application.getHttpServer();
    await authenticated(request(server).patch(`/api/v1/cases/${caseA}/status`))
      .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      .expect(403);
    await authenticated(request(server).patch(`/api/v1/cases/${caseA}/status`))
      .set('x-csrf-token', 'invalid')
      .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      .expect(403);
    expect(transitionCaseMock).not.toHaveBeenCalled();
  });

  it('accepts valid CSRF, permission, scope, lifecycle transition, and expected version', async () => {
    const { application, transitionCaseMock } = await createApplication();
    await mutation(request(application.getHttpServer()).patch(`/api/v1/cases/${caseA}/status`))
      .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      .expect(200, { data: { status: 'UPDATED' } });
    expect(transitionCaseMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: userId,
        caseReference: caseA,
        expectedVersion: 1,
        targetStatus: 'IN_REVIEW',
      }),
    );
  });

  it('rejects invalid and terminal-state transitions with safe conflict errors', async () => {
    for (const current of ['NEW', 'CLOSED'] as const) {
      const { application } = await createApplication({
        cases: [detail({ reference: caseA, status: current })],
        transitionResult: 'INVALID_STATE',
      });
      const response = await mutation(
        request(application.getHttpServer()).patch(`/api/v1/cases/${caseA}/status`),
      )
        .send({ expectedVersion: 1, targetStatus: current === 'NEW' ? 'CONTACTED' : 'IN_REVIEW' })
        .expect(409);
      const body: unknown = response.body;
      expect(body).toMatchObject({
        error: { message: 'The operation could not be completed.' },
      });
      expect(JSON.stringify(body)).not.toMatch(/prisma|sql|constraint|stack|query/iu);
    }
  });

  it('rejects a stale expected version with a privacy-safe conflict', async () => {
    const { application } = await createApplication({ transitionResult: 'CONFLICT' });
    const response = await mutation(
      request(application.getHttpServer()).patch(`/api/v1/cases/${caseA}/status`),
    )
      .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      .expect(409);
    const body: unknown = response.body;
    expect(body).toMatchObject({
      error: { message: 'The operation could not be completed.' },
    });
    expect(JSON.stringify(body)).not.toMatch(/prisma|sql|constraint|stack|query/iu);
  });

  it('rejects unknown fields and client-supplied authority without invoking persistence', async () => {
    const { application, transitionCaseMock } = await createApplication({
      authorization: snapshot({ permissions: [] }),
    });
    await mutation(request(application.getHttpServer()).patch(`/api/v1/cases/${caseA}/status`))
      .send({
        expectedVersion: 1,
        targetStatus: 'IN_REVIEW',
        roleCode: 'GENERAL_MANAGER',
        permissions: ['case.update_status'],
        scope: { type: 'GLOBAL' },
      })
      .expect(400);
    expect(transitionCaseMock).not.toHaveBeenCalled();
  });

  it('has no response or answer mutation path in Case operations', async () => {
    const { application, caseRepository } = await createApplication();
    await authenticated(request(application.getHttpServer()).get(`/api/v1/cases/${caseA}`)).expect(
      200,
    );
    await mutation(request(application.getHttpServer()).patch(`/api/v1/cases/${caseA}/status`))
      .send({ expectedVersion: 1, targetStatus: 'IN_REVIEW' })
      .expect(200);
    expect(Object.keys(caseRepository).sort()).toEqual([
      'createDailyAlertBatches',
      'findCase',
      'listCases',
      'transitionCase',
    ]);
  });
});
