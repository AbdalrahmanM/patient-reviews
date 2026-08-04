import type { DatabasePort } from '@medar/database';
import type {
  AdministrationRepository,
  AuthenticationRepository,
  AuthorizationRepository,
  AuthorizationSnapshot,
  SurveyRepository,
  VerifiedRequestPrincipal,
} from '@medar/types';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppModule } from '../src/app.module';
import {
  AuthenticationService,
  type SessionAuthenticationResult,
} from '../src/authentication/authentication.service';
import { configureApiApplication } from '../src/bootstrap';
import {
  ADMINISTRATION_REPOSITORY,
  AUTHENTICATION_REPOSITORY,
  AUTHORIZATION_REPOSITORY,
  DATABASE_PORT,
  SURVEY_REPOSITORY,
} from '../src/database/database.constants';

import { apiTestEnvironment as environment } from './api-test-environment';

const internalUserId = '11111111-1111-4111-8111-111111111111';
const targetUserId = '22222222-2222-4222-8222-222222222222';
const assignmentReference = '77777777-7777-4777-8777-777777777777';
const denyReference = '88888888-8888-4888-8888-888888888888';
const eligibilityReference = '99999999-9999-4999-8999-999999999999';
const identityReference = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sessionReference = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const principal = (
  authenticationStrength: 'STANDARD' | 'STEP_UP_VERIFIED',
): VerifiedRequestPrincipal => ({
  authenticationStrength,
  externalIdentityId: '33333333-3333-4333-8333-333333333333',
  internalUserId,
  kind: 'VERIFIED_INTERNAL',
});

const session = (
  authenticationStrength: 'STANDARD' | 'STEP_UP_VERIFIED',
): SessionAuthenticationResult => ({
  absoluteExpiresAt: new Date('2026-08-04T20:00:00.000Z'),
  csrfTokenHash: 'synthetic-csrf-hash',
  externalIdentityId: '33333333-3333-4333-8333-333333333333',
  locale: 'en',
  principal: principal(authenticationStrength),
  sessionId: '44444444-4444-4444-8444-444444444444',
  sessionReference: '55555555-5555-4555-8555-555555555555',
  version: 1,
});

const snapshot = (permissions: readonly string[]): AuthorizationSnapshot => ({
  assignments: [
    {
      directPermissionCodes: [],
      effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
      id: '66666666-6666-4666-8666-666666666666',
      roleCode: 'SUPER_ADMIN',
      rolePermissionCodes: permissions,
      scopes: [{ type: 'GLOBAL' }],
      status: 'ACTIVE',
    },
  ],
  doctorEligibility: [],
  explicitDenies: [],
  internalUserId,
  userStatus: 'ACTIVE',
});

const openApplications: NestExpressApplication[] = [];

const createApplication = async (input?: {
  readonly permissions?: readonly string[];
  readonly setUserStatusResult?: 'APPLIED' | 'CONFLICT';
}): Promise<NestExpressApplication> => {
  const database: DatabasePort = {
    connect: () => Promise.resolve(),
    disconnect: () => Promise.resolve(),
    isReady: () => Promise.resolve(true),
  };
  const authentication = {
    auditCsrfRejected: vi.fn(() => Promise.resolve()),
    authenticateSession: vi.fn((token: string) =>
      Promise.resolve(
        token === 'standard-session'
          ? session('STANDARD')
          : token === 'step-up-session'
            ? session('STEP_UP_VERIFIED')
            : undefined,
      ),
    ),
    validateCsrfToken: vi.fn((token: string | undefined) => token === 'synthetic-csrf-token'),
  } as unknown as AuthenticationService;
  const authorizationRepository = {
    appendAuditEvent: vi.fn<AuthorizationRepository['appendAuditEvent']>(() => Promise.resolve()),
    findAuthorizationSnapshot: vi.fn<AuthorizationRepository['findAuthorizationSnapshot']>(() =>
      Promise.resolve(snapshot(input?.permissions ?? ['permission.assign', 'user.manage'])),
    ),
  } as AuthorizationRepository;
  const administrationRepository = {
    createAdminAssignment: vi.fn<AdministrationRepository['createAdminAssignment']>(() =>
      Promise.resolve('APPLIED'),
    ),
    createAdminDeny: vi.fn<AdministrationRepository['createAdminDeny']>(() =>
      Promise.resolve('APPLIED'),
    ),
    createAdminDoctorEligibility: vi.fn<AdministrationRepository['createAdminDoctorEligibility']>(
      () => Promise.resolve('APPLIED'),
    ),
    findEffectiveAccess: vi.fn<AdministrationRepository['findEffectiveAccess']>(() =>
      Promise.resolve({
        applicableDenies: [],
        doctorDataEligible: false,
        effectivePermissionCodes: ['user.manage'],
        effectiveRoleCodes: ['SUPER_ADMIN'],
        scopes: [{ type: 'GLOBAL' }],
        userReference: targetUserId,
      }),
    ),
    getAuthorizationCatalog: vi.fn<AdministrationRepository['getAuthorizationCatalog']>(() =>
      Promise.resolve({ permissions: [], roles: [] }),
    ),
    getUser: vi.fn<AdministrationRepository['getUser']>(() =>
      Promise.resolve({
        activeIdentityCount: 1,
        createdAt: new Date('2026-08-03T10:00:00.000Z'),
        effectiveRoleCodes: ['SUPER_ADMIN'],
        hasActiveAssignment: true,
        reference: targetUserId,
        status: 'ACTIVE',
        updatedAt: new Date('2026-08-03T10:00:00.000Z'),
        version: 1,
      }),
    ),
    listAssignments: vi.fn<AdministrationRepository['listAssignments']>(() =>
      Promise.resolve({ items: [] }),
    ),
    listDenies: vi.fn<AdministrationRepository['listDenies']>(() => Promise.resolve({ items: [] })),
    listDoctorEligibility: vi.fn<AdministrationRepository['listDoctorEligibility']>(() =>
      Promise.resolve({ items: [] }),
    ),
    listIdentities: vi.fn<AdministrationRepository['listIdentities']>(() =>
      Promise.resolve({ items: [] }),
    ),
    listSessions: vi.fn<AdministrationRepository['listSessions']>(() =>
      Promise.resolve({ items: [] }),
    ),
    listUsers: vi.fn<AdministrationRepository['listUsers']>(() =>
      Promise.resolve({
        items: [
          {
            createdAt: new Date('2026-08-03T10:00:00.000Z'),
            reference: targetUserId,
            status: 'ACTIVE',
            updatedAt: new Date('2026-08-03T10:00:00.000Z'),
            version: 1,
          },
        ],
      }),
    ),
    setUserStatus: vi.fn<AdministrationRepository['setUserStatus']>(() =>
      Promise.resolve(input?.setUserStatusResult ?? 'APPLIED'),
    ),
    replaceAdminAssignmentScopes: vi.fn<AdministrationRepository['replaceAdminAssignmentScopes']>(
      () => Promise.resolve('APPLIED'),
    ),
    resolveInternalUserId: vi.fn<AdministrationRepository['resolveInternalUserId']>(() =>
      Promise.resolve(targetUserId),
    ),
    revokeAdminAssignment: vi.fn<AdministrationRepository['revokeAdminAssignment']>(() =>
      Promise.resolve('APPLIED'),
    ),
    revokeAdminDeny: vi.fn<AdministrationRepository['revokeAdminDeny']>(() =>
      Promise.resolve('APPLIED'),
    ),
    revokeAdminDoctorEligibility: vi.fn<AdministrationRepository['revokeAdminDoctorEligibility']>(
      () => Promise.resolve('APPLIED'),
    ),
    revokeAdminSession: vi.fn<AdministrationRepository['revokeAdminSession']>(() =>
      Promise.resolve(true),
    ),
    revokeAllAdminSessions: vi.fn<AdministrationRepository['revokeAllAdminSessions']>(() =>
      Promise.resolve(2),
    ),
    setIdentityStatus: vi.fn<AdministrationRepository['setIdentityStatus']>(() =>
      Promise.resolve('APPLIED'),
    ),
    updateAdminAssignmentPeriod: vi.fn<AdministrationRepository['updateAdminAssignmentPeriod']>(
      () => Promise.resolve('APPLIED'),
    ),
  } satisfies AdministrationRepository;
  const authenticationRepository = {
    forceUserReauthentication: vi.fn<AuthenticationRepository['forceUserReauthentication']>(() =>
      Promise.resolve(0),
    ),
  } as unknown as AuthenticationRepository;
  const surveyRepository = {
    appendSurveyAudit: vi.fn<SurveyRepository['appendSurveyAudit']>(() => Promise.resolve()),
    createDraftFromPublished: vi.fn<SurveyRepository['createDraftFromPublished']>(() =>
      Promise.resolve('APPLIED'),
    ),
    createSurvey: vi.fn<SurveyRepository['createSurvey']>(() => Promise.resolve('APPLIED')),
    findSurvey: vi.fn<SurveyRepository['findSurvey']>(() => Promise.resolve(undefined)),
    findVersion: vi.fn<SurveyRepository['findVersion']>(() => Promise.resolve(undefined)),
    listSurveys: vi.fn<SurveyRepository['listSurveys']>(() => Promise.resolve({ items: [] })),
    publishDraft: vi.fn<SurveyRepository['publishDraft']>(() => Promise.resolve('APPLIED')),
    saveDraft: vi.fn<SurveyRepository['saveDraft']>(() => Promise.resolve('APPLIED')),
  } satisfies SurveyRepository;
  const moduleReference = await Test.createTestingModule({
    imports: [AppModule.register(environment)],
  })
    .overrideProvider(DATABASE_PORT)
    .useValue(database)
    .overrideProvider(AuthenticationService)
    .useValue(authentication)
    .overrideProvider(AUTHORIZATION_REPOSITORY)
    .useValue(authorizationRepository)
    .overrideProvider(ADMINISTRATION_REPOSITORY)
    .useValue(administrationRepository)
    .overrideProvider(AUTHENTICATION_REPOSITORY)
    .useValue(authenticationRepository)
    .overrideProvider(SURVEY_REPOSITORY)
    .useValue(surveyRepository)
    .compile();
  const application = moduleReference.createNestApplication<NestExpressApplication>();
  configureApiApplication(application, environment);
  await application.init();
  openApplications.push(application);
  return application;
};

afterEach(async () => {
  await Promise.all(openApplications.splice(0).map(async (application) => application.close()));
});

describe('administration HTTP boundary', () => {
  it('requires an authenticated internal session and the governed permission', async () => {
    const application = await createApplication({ permissions: [] });
    await request(application.getHttpServer()).get('/api/v1/admin/users').expect(401);
    await request(application.getHttpServer())
      .get('/api/v1/admin/users')
      .set('Cookie', 'm_s=standard-session')
      .expect(403);
  });

  it('returns only privacy-minimized user fields through bounded pagination', async () => {
    const application = await createApplication();
    const response = await request(application.getHttpServer())
      .get('/api/v1/admin/users?limit=10&sort=reference&status=ACTIVE')
      .set('Cookie', 'm_s=standard-session')
      .expect(200);
    expect(response.body).toEqual({
      data: {
        items: [
          {
            createdAt: '2026-08-03T10:00:00.000Z',
            reference: targetUserId,
            status: 'ACTIVE',
            updatedAt: '2026-08-03T10:00:00.000Z',
            version: 1,
          },
        ],
      },
    });
    expect(JSON.stringify(response.body)).not.toMatch(
      /displayName|email|externalSubjectId|tenantId|token|cookie|securityStamp/iu,
    );
  });

  it('requires both step-up and CSRF for unsafe administration', async () => {
    const application = await createApplication();
    await request(application.getHttpServer())
      .post(`/api/v1/admin/users/${targetUserId}/disable`)
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, reasonCode: 'EMPLOYMENT_ENDED' })
      .expect(403);
    await request(application.getHttpServer())
      .post(`/api/v1/admin/users/${targetUserId}/disable`)
      .set('Cookie', 'm_s=step-up-session')
      .send({ expectedVersion: 1, reasonCode: 'EMPLOYMENT_ENDED' })
      .expect(403);
  });

  it('rejects unknown fields, filters, and stale writes with safe errors', async () => {
    const application = await createApplication({ setUserStatusResult: 'CONFLICT' });
    await request(application.getHttpServer())
      .get('/api/v1/admin/users?unsafeFilter=identity')
      .set('Cookie', 'm_s=standard-session')
      .expect(400);
    await request(application.getHttpServer())
      .post(`/api/v1/admin/users/${targetUserId}/disable`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ actorId: internalUserId, expectedVersion: 1, reasonCode: 'EMPLOYMENT_ENDED' })
      .expect(400);
    const conflict = await request(application.getHttpServer())
      .post(`/api/v1/admin/users/${targetUserId}/disable`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, reasonCode: 'EMPLOYMENT_ENDED' })
      .expect(409);
    expect(conflict.body).toMatchObject({ error: { code: 'ADMINISTRATION_STALE_WRITE' } });
    expect(JSON.stringify(conflict.body)).not.toMatch(/version|constraint|assignment|stamp/iu);
  });

  it('exposes governed identity and assignment workflows with versioned step-up writes', async () => {
    const application = await createApplication();
    const server = application.getHttpServer();
    await request(server)
      .get(`/api/v1/admin/users/${targetUserId}/identities`)
      .set('Cookie', 'm_s=standard-session')
      .expect(200, { data: { items: [] } });
    await request(server)
      .post(`/api/v1/admin/identities/${identityReference}/deactivate`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, reasonCode: 'SECURITY_RESPONSE' })
      .expect(201, { data: { status: 'INACTIVE' } });
    const created = await request(server)
      .post(`/api/v1/admin/users/${targetUserId}/assignments`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({
        directPermissionCodes: [],
        effectiveFrom: '2026-08-04T00:00:00.000Z',
        expectedUserVersion: 1,
        reasonCode: 'ACCESS_APPROVED',
        roleCode: 'SUPER_ADMIN',
        scopes: [{ type: 'GLOBAL' }],
      })
      .expect(201);
    expect(JSON.stringify(created.body)).toMatch(/"reference":"[0-9a-f-]{36}"/u);
    await request(server)
      .patch(`/api/v1/admin/assignments/${assignmentReference}/scopes`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, reasonCode: 'SCOPE_CORRECTION', scopes: [{ type: 'GLOBAL' }] })
      .expect(200, { data: { status: 'UPDATED' } });
    await request(server)
      .post(`/api/v1/admin/assignments/${assignmentReference}/revoke`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 2, reasonCode: 'ACCESS_REMOVED' })
      .expect(201, { data: { status: 'REVOKED' } });
  });

  it('exposes deny and independently governed doctor-eligibility workflows', async () => {
    const application = await createApplication();
    const server = application.getHttpServer();
    const deny = await request(server)
      .post(`/api/v1/admin/users/${targetUserId}/denies`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({
        effectiveFrom: '2026-08-04T00:00:00.000Z',
        expectedUserVersion: 1,
        permissionCode: 'report.export',
        reasonCode: 'POLICY_EXCEPTION',
        scope: { type: 'GLOBAL' },
      })
      .expect(201);
    expect(JSON.stringify(deny.body)).toMatch(/"reference":"[0-9a-f-]{36}"/u);
    await request(server)
      .post(`/api/v1/admin/denies/${denyReference}/revoke`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, reasonCode: 'ACCESS_REMOVED' })
      .expect(201, { data: { status: 'REVOKED' } });
    const eligibility = await request(server)
      .post(`/api/v1/admin/users/${targetUserId}/doctor-data-eligibility`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({
        effectiveFrom: '2026-08-04T00:00:00.000Z',
        expectedUserVersion: 2,
        reasonCode: 'ACCESS_APPROVED',
      })
      .expect(201);
    expect(JSON.stringify(eligibility.body)).toMatch(/"reference":"[0-9a-f-]{36}"/u);
    await request(server)
      .post(`/api/v1/admin/doctor-data-eligibility/${eligibilityReference}/revoke`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, reasonCode: 'ACCESS_REMOVED' })
      .expect(201, { data: { status: 'REVOKED' } });
  });

  it('keeps catalogs read-only and session administration privacy-minimized', async () => {
    const application = await createApplication();
    const server = application.getHttpServer();
    const catalog = await request(server)
      .get('/api/v1/admin/authorization/catalog')
      .set('Cookie', 'm_s=standard-session')
      .expect(200);
    expect(catalog.body).toMatchObject({
      data: {
        rolePermissionMutation: 'READ_ONLY',
        stepUpRequiredForMutations: true,
      },
    });
    await request(server)
      .get(`/api/v1/admin/users/${targetUserId}/effective-access`)
      .set('Cookie', 'm_s=standard-session')
      .expect(200);
    const sessions = await request(server)
      .get(`/api/v1/admin/users/${targetUserId}/sessions`)
      .set('Cookie', 'm_s=step-up-session')
      .expect(200, { data: { items: [] } });
    expect(JSON.stringify(sessions.body)).not.toMatch(
      /token|cookie|ipAddress|userAgent|securityStamp/iu,
    );
    await request(server)
      .post(`/api/v1/admin/sessions/${sessionReference}/revoke`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ reasonCode: 'SESSION_SECURITY' })
      .expect(201, { data: { revoked: true } });
    await request(server)
      .post(`/api/v1/admin/users/${targetUserId}/sessions/revoke-all`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ reasonCode: 'SESSION_SECURITY' })
      .expect(201, { data: { revoked: 2 } });
    await request(server)
      .post(`/api/v1/admin/users/${targetUserId}/force-reauthentication`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ reasonCode: 'SECURITY_RESPONSE' })
      .expect(201, { data: { revoked: 0 } });
  });

  it('enforces survey permissions, strict DTO validation, and opaque references', async () => {
    const permitted = await createApplication({
      permissions: ['survey.create', 'survey.edit_draft', 'survey.publish', 'survey.read'],
    });
    await request(permitted.getHttpServer())
      .get('/api/v1/admin/surveys')
      .set('Cookie', 'm_s=standard-session')
      .expect(200, { data: { items: [] } });
    await request(permitted.getHttpServer())
      .post('/api/v1/admin/surveys')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ category: 'DOCTORS', machineCode: 'patient_experience', unsafe: true })
      .expect(400);
    await request(permitted.getHttpServer())
      .get('/api/v1/admin/surveys/not-a-reference')
      .set('Cookie', 'm_s=standard-session')
      .expect(400);

    const denied = await createApplication({ permissions: [] });
    await request(denied.getHttpServer())
      .get('/api/v1/admin/surveys')
      .set('Cookie', 'm_s=standard-session')
      .expect(403);
  });

  it('requires CSRF for survey writes and step-up for publication', async () => {
    const application = await createApplication({
      permissions: ['survey.create', 'survey.publish'],
    });
    await request(application.getHttpServer())
      .post('/api/v1/admin/surveys')
      .set('Cookie', 'm_s=standard-session')
      .send({ category: 'DOCTORS', machineCode: 'patient_experience' })
      .expect(403);
    await request(application.getHttpServer())
      .post(`/api/v1/admin/survey-versions/${targetUserId}/publish`)
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1 })
      .expect(403);
  });
});
