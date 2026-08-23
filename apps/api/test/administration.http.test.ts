import type { DatabasePort } from '@medar/database';
import type {
  AdministrationRepository,
  AuthenticationRepository,
  AuthorizationRepository,
  AuthorizationSnapshot,
  QrSourceRepository,
  ResponseRepository,
  SurveyRepository,
  VerifiedRequestPrincipal,
} from '@medar/types';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request, { type Test as SuperTestOperation } from 'supertest';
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
  QR_SOURCE_REPOSITORY,
  RESPONSE_REPOSITORY,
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
  readonly bulkQrProvisionResult?: 'APPLIED' | 'DUPLICATE';
  readonly organizationContexts?: Awaited<
    ReturnType<QrSourceRepository['listAllGovernedContexts']>
  >;
  readonly permissions?: readonly string[];
  readonly roomLanding?: Awaited<ReturnType<QrSourceRepository['findPublicRoomLanding']>>;
  readonly setUserStatusResult?: 'APPLIED' | 'CONFLICT';
  readonly surveyCreateResult?: 'APPLIED' | 'DUPLICATE';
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
    archiveSurvey: vi.fn<SurveyRepository['archiveSurvey']>(() => Promise.resolve('APPLIED')),
    createDraftFromPublished: vi.fn<SurveyRepository['createDraftFromPublished']>(() =>
      Promise.resolve('APPLIED'),
    ),
    createSurvey: vi.fn<SurveyRepository['createSurvey']>(() =>
      Promise.resolve(input?.surveyCreateResult ?? 'APPLIED'),
    ),
    correctSurveyPurpose: vi.fn<SurveyRepository['correctSurveyPurpose']>(() =>
      Promise.resolve('APPLIED'),
    ),
    findSurvey: vi.fn<SurveyRepository['findSurvey']>(() => Promise.resolve(undefined)),
    findVersion: vi.fn<SurveyRepository['findVersion']>(() => Promise.resolve(undefined)),
    listSurveys: vi.fn<SurveyRepository['listSurveys']>(() => Promise.resolve({ items: [] })),
    publishDraft: vi.fn<SurveyRepository['publishDraft']>(() => Promise.resolve('APPLIED')),
    removeSurvey: vi.fn<SurveyRepository['removeSurvey']>(() => Promise.resolve('APPLIED')),
    saveDraft: vi.fn<SurveyRepository['saveDraft']>(() => Promise.resolve('APPLIED')),
  } satisfies SurveyRepository;
  const qrSourceRepository = {
    appendQrSourceAudit: vi.fn<QrSourceRepository['appendQrSourceAudit']>(() => Promise.resolve()),
    bindSource: vi.fn<QrSourceRepository['bindSource']>(() => Promise.resolve('APPLIED')),
    bindBulkRoomSurvey: vi.fn<QrSourceRepository['bindBulkRoomSurvey']>(() =>
      Promise.resolve('APPLIED'),
    ),
    bulkCreateRooms: vi.fn<QrSourceRepository['bulkCreateRooms']>(() => Promise.resolve('APPLIED')),
    bulkProvisionRoomQr: vi.fn<QrSourceRepository['bulkProvisionRoomQr']>(() =>
      Promise.resolve(input?.bulkQrProvisionResult ?? 'APPLIED'),
    ),
    createGovernedContext: vi.fn<QrSourceRepository['createGovernedContext']>(() =>
      Promise.resolve('APPLIED'),
    ),
    createSource: vi.fn<QrSourceRepository['createSource']>(() => Promise.resolve('APPLIED')),
    assignRoomOwner: vi.fn<QrSourceRepository['assignRoomOwner']>(() => Promise.resolve('APPLIED')),
    endRoomOwner: vi.fn<QrSourceRepository['endRoomOwner']>(() => Promise.resolve('APPLIED')),
    findBindingHistory: vi.fn<QrSourceRepository['findBindingHistory']>(() => Promise.resolve([])),
    findCurrentRoomOwner: vi.fn<QrSourceRepository['findCurrentRoomOwner']>(() =>
      Promise.resolve(undefined),
    ),
    findPublicManifest: vi.fn<QrSourceRepository['findPublicManifest']>((publicReference, locale) =>
      Promise.resolve({
        category: 'NURSING',
        direction: locale === 'ar' ? 'rtl' : 'ltr',
        locale,
        lowRatingValidationMessage: 'Please explain.',
        publicSourceReference: publicReference,
        publishedAt: new Date('2026-08-04T10:00:00.000Z'),
        questions: [],
        surveyVersionReference: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        thankYouMessage: 'Thank you.',
        title: 'Patient experience',
      }),
    ),
    findPublicRoomLanding: vi.fn<QrSourceRepository['findPublicRoomLanding']>(() =>
      Promise.resolve(input?.roomLanding),
    ),
    findSource: vi.fn<QrSourceRepository['findSource']>(() =>
      Promise.resolve({
        createdAt: new Date('2026-08-04T10:00:00.000Z'),
        machineCode: 'nursing_floor_one',
        publicReference: `qrs_${'a'.repeat(43)}`,
        reference: targetUserId,
        status: 'INACTIVE',
        updatedAt: new Date('2026-08-04T10:00:00.000Z'),
        version: 1,
      }),
    ),
    listGovernedContexts: vi.fn<QrSourceRepository['listGovernedContexts']>(() =>
      Promise.resolve([]),
    ),
    listAllGovernedContexts: vi.fn<QrSourceRepository['listAllGovernedContexts']>(() =>
      Promise.resolve(input?.organizationContexts ?? []),
    ),
    listSources: vi.fn<QrSourceRepository['listSources']>(() => Promise.resolve({ items: [] })),
    placeSource: vi.fn<QrSourceRepository['placeSource']>(() => Promise.resolve('APPLIED')),
    previewBulkRooms: vi.fn<QrSourceRepository['previewBulkRooms']>(() =>
      Promise.resolve(undefined),
    ),
    previewBulkRoomQr: vi.fn<QrSourceRepository['previewBulkRoomQr']>(() =>
      Promise.resolve({ rows: [], survey: 'NONE' }),
    ),
    previewBulkRoomSurveyBinding: vi.fn<QrSourceRepository['previewBulkRoomSurveyBinding']>(() =>
      Promise.resolve({
        rows: [],
        survey: 'AVAILABLE',
        surveyVersionReference: targetUserId,
      }),
    ),
    removeSources: vi.fn<QrSourceRepository['removeSources']>(() => Promise.resolve('APPLIED')),
    rotatePublicReference: vi.fn<QrSourceRepository['rotatePublicReference']>(() =>
      Promise.resolve('APPLIED'),
    ),
    transitionSource: vi.fn<QrSourceRepository['transitionSource']>(() =>
      Promise.resolve('APPLIED'),
    ),
    updateGovernedContext: vi.fn<QrSourceRepository['updateGovernedContext']>(() =>
      Promise.resolve('APPLIED'),
    ),
    withdrawSurveyVersion: vi.fn<QrSourceRepository['withdrawSurveyVersion']>(() =>
      Promise.resolve('APPLIED'),
    ),
  } satisfies QrSourceRepository;
  const responseRepository = {
    findEvaluation: vi.fn<ResponseRepository['findEvaluation']>(() => Promise.resolve(undefined)),
    findSubmissionAvailability: vi.fn<ResponseRepository['findSubmissionAvailability']>(() =>
      Promise.resolve({ status: 'AVAILABLE' }),
    ),
    findSubmissionContext: vi.fn<ResponseRepository['findSubmissionContext']>(() =>
      Promise.resolve(undefined),
    ),
    listEvaluations: vi.fn<ResponseRepository['listEvaluations']>(() =>
      Promise.resolve({ items: [] }),
    ),
    persistResponse: vi.fn<ResponseRepository['persistResponse']>(() =>
      Promise.resolve({ outcome: 'UNAVAILABLE' }),
    ),
  } satisfies ResponseRepository;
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
    .overrideProvider(QR_SOURCE_REPOSITORY)
    .useValue(qrSourceRepository)
    .overrideProvider(RESPONSE_REPOSITORY)
    .useValue(responseRepository)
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
    await request(application.getHttpServer())
      .post(`/api/v1/admin/surveys/${targetUserId}/archive`)
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1 })
      .expect(403);
    await request(application.getHttpServer())
      .post(`/api/v1/admin/surveys/${targetUserId}/archive`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1 })
      .expect(201, { data: { status: 'ARCHIVED' } });
    await request(application.getHttpServer())
      .patch(`/api/v1/admin/surveys/${targetUserId}/purpose`)
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, purpose: 'ROOM_EXPERIENCE', reason: 'Approved repair' })
      .expect(403);
    await request(application.getHttpServer())
      .patch(`/api/v1/admin/surveys/${targetUserId}/purpose`)
      .set('Cookie', 'm_s=step-up-session')
      .send({ expectedVersion: 1, purpose: 'ROOM_EXPERIENCE', reason: 'Approved repair' })
      .expect(403);
    await request(application.getHttpServer())
      .patch(`/api/v1/admin/surveys/${targetUserId}/purpose`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 1, purpose: 'ROOM', reason: 'Approved repair' })
      .expect(400);
    await request(application.getHttpServer())
      .delete(`/api/v1/admin/surveys/${targetUserId}`)
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 2 })
      .expect(403);
    await request(application.getHttpServer())
      .delete(`/api/v1/admin/surveys/${targetUserId}`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 2 })
      .expect(200, { data: { status: 'REMOVED' } });
  });

  it('returns a safe specific conflict for a duplicate survey machine code', async () => {
    const application = await createApplication({
      permissions: ['survey.create'],
      surveyCreateResult: 'DUPLICATE',
    });
    const result = await request(application.getHttpServer())
      .post('/api/v1/admin/surveys')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ category: 'SERVICE', machineCode: 'test01' })
      .expect(409);

    expect(result.body).toMatchObject({
      error: { code: 'SURVEY_MACHINE_CODE_CONFLICT' },
    });
    expect(JSON.stringify(result.body)).not.toMatch(/Prisma|P2002|stack/iu);
  });

  it('enforces QR-source authentication, permission, step-up, CSRF, and strict DTOs', async () => {
    const permitted = await createApplication({
      permissions: ['qr_source.manage', 'qr_source.read'],
    });
    const server = permitted.getHttpServer();
    await request(server).get('/api/v1/admin/qr-sources').expect(401);
    await request(server)
      .get('/api/v1/admin/qr-sources')
      .set('Cookie', 'm_s=standard-session')
      .expect(200, { data: { items: [] } });
    await request(server)
      .post('/api/v1/admin/qr-sources')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ machineCode: 'nursing_floor_one' })
      .expect(403);
    await request(server)
      .post('/api/v1/admin/qr-sources')
      .set('Cookie', 'm_s=step-up-session')
      .send({ machineCode: 'nursing_floor_one' })
      .expect(403);
    await request(server)
      .post('/api/v1/admin/qr-sources')
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ machineCode: 'nursing_floor_one', publicReference: 'caller-selected' })
      .expect(400);
    const created = await request(server)
      .post('/api/v1/admin/qr-sources')
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ machineCode: 'nursing_floor_one' })
      .expect(201);
    expect(JSON.stringify(created.body)).toMatch(/"status":"INACTIVE"/u);
    expect(JSON.stringify(created.body)).toMatch(/"publicReference":"qrs_[A-Za-z0-9_-]{43}"/u);
    await request(server)
      .post('/api/v1/admin/qr-sources/room-bulk-preview')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ roomReferences: [targetUserId] })
      .expect(201);
    const stepUpRequired = await request(server)
      .post('/api/v1/admin/qr-sources/room-bulk')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ roomReferences: [targetUserId] })
      .expect(403);
    expect(stepUpRequired.body).toMatchObject({
      error: { code: 'STEP_UP_AUTHENTICATION_REQUIRED' },
    });
    await request(server)
      .post('/api/v1/admin/qr-sources/room-bulk')
      .set('Cookie', 'm_s=step-up-session')
      .send({ roomReferences: [targetUserId] })
      .expect(403);
    await request(server)
      .post('/api/v1/admin/qr-sources/room-bulk')
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ roomReferences: [targetUserId] })
      .expect(201);
    await request(server)
      .post('/api/v1/admin/qr-sources/room-survey-binding-preview')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({
        confirmReplacements: false,
        roomReferences: [targetUserId],
        surveyVersionReference: targetUserId,
      })
      .expect(201);
    const bindingStepUp = await request(server)
      .post('/api/v1/admin/qr-sources/room-survey-binding')
      .set('Cookie', 'm_s=standard-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({
        confirmReplacements: false,
        roomReferences: [targetUserId],
        surveyVersionReference: targetUserId,
      })
      .expect(403);
    expect(bindingStepUp.body).toMatchObject({
      error: { code: 'STEP_UP_AUTHENTICATION_REQUIRED' },
    });
    await request(server)
      .post('/api/v1/admin/qr-sources/room-survey-binding')
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({
        confirmReplacements: false,
        roomReferences: [targetUserId],
        surveyVersionReference: targetUserId,
      })
      .expect(201);

    const denied = await createApplication({ permissions: [] });
    await request(denied.getHttpServer())
      .get('/api/v1/admin/qr-sources')
      .set('Cookie', 'm_s=standard-session')
      .expect(403);
  });

  it('returns a typed duplicate Room QR error after transactional revalidation', async () => {
    const application = await createApplication({
      bulkQrProvisionResult: 'DUPLICATE',
      permissions: ['qr_source.manage'],
    });
    const response = await request(application.getHttpServer())
      .post('/api/v1/admin/qr-sources/room-bulk')
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ roomReferences: [targetUserId] })
      .expect(409);
    expect(response.body).toMatchObject({ error: { code: 'ROOM_QR_ALREADY_EXISTS' } });
  });

  it('protects the minimal localized governed-context projection', async () => {
    const application = await createApplication({ permissions: ['qr_source.manage'] });
    await request(application.getHttpServer())
      .get('/api/v1/admin/distribution-contexts?locale=ar')
      .set('Cookie', 'm_s=standard-session')
      .expect(200, { data: [] });
    await request(application.getHttpServer())
      .get('/api/v1/admin/distribution-contexts?locale=de')
      .set('Cookie', 'm_s=standard-session')
      .expect(400);
    const denied = await createApplication({ permissions: [] });
    await request(denied.getHttpServer())
      .get('/api/v1/admin/distribution-contexts?locale=en')
      .set('Cookie', 'm_s=standard-session')
      .expect(403);
  });

  it('returns the protected Room hierarchy QR summary without database identifiers', async () => {
    const organizationContexts: Awaited<ReturnType<QrSourceRepository['listAllGovernedContexts']>> =
      [
        {
          active: true,
          code: 'room_a_3_303',
          displayCode: '303',
          label: 'Room 303',
          nameAr: 'غرفة 303',
          nameEn: 'Room 303',
          nameTr: 'Oda 303',
          parentReference: assignmentReference,
          path: 'Hospital / A Building / Floor 3 / Room 303',
          qrSourceReference: targetUserId,
          qrStatus: 'SUSPENDED',
          reference: eligibilityReference,
          type: 'ROOM',
          version: 4,
        },
      ];
    const application = await createApplication({
      organizationContexts,
      permissions: ['department.manage'],
    });
    const response = await request(application.getHttpServer())
      .get('/api/v1/admin/organization-contexts?locale=en')
      .set('Cookie', 'm_s=standard-session')
      .expect(200);
    const body: unknown = response.body;
    expect(body).toMatchObject({
      data: [{ qrSourceReference: targetUserId, qrStatus: 'SUSPENDED', type: 'ROOM' }],
    });
    expect(JSON.stringify(body)).not.toMatch(/"id"\s*:/u);
  });

  it('serves bounded safe QR artifacts only to authorized administration', async () => {
    const application = await createApplication({ permissions: ['qr_source.manage'] });
    const response = await request(application.getHttpServer())
      .get(`/api/v1/admin/qr-sources/${targetUserId}/qr.svg?size=256&margin=2`)
      .set('Cookie', 'm_s=standard-session')
      .expect(200);
    expect(response.headers['content-type']).toMatch(/^image\/svg\+xml/iu);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toContain("default-src 'none'");
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename="qr-source-${targetUserId}.svg"`,
    );
    await request(application.getHttpServer())
      .get(`/api/v1/admin/qr-sources/${targetUserId}/qr.svg?size=4096`)
      .set('Cookie', 'm_s=standard-session')
      .expect(400);
    await request(application.getHttpServer())
      .get(`/api/v1/admin/qr-sources/${targetUserId}/qr.svg?payload=https://attacker.example`)
      .set('Cookie', 'm_s=standard-session')
      .expect(400);
  });

  it('exposes versioned QR binding, lifecycle, rotation, and withdrawal commands', async () => {
    const application = await createApplication({
      permissions: ['qr_source.manage', 'survey.publish'],
    });
    const server = application.getHttpServer();
    const headers = (operation: SuperTestOperation): SuperTestOperation =>
      operation.set('Cookie', 'm_s=step-up-session').set('x-csrf-token', 'synthetic-csrf-token');
    await headers(request(server).post(`/api/v1/admin/qr-sources/${targetUserId}/bindings`))
      .send({
        context: { departmentReference: assignmentReference },
        expectedVersion: 1,
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionReference: eligibilityReference,
      })
      .expect(201, { data: { status: 'BOUND' } });
    for (const [action, expectedVersion, status] of [
      ['activate', 2, 'ACTIVE'],
      ['suspend', 3, 'SUSPENDED'],
      ['reactivate', 4, 'ACTIVE'],
      ['retire', 5, 'RETIRED'],
    ] as const) {
      await headers(request(server).post(`/api/v1/admin/qr-sources/${targetUserId}/${action}`))
        .send({ expectedVersion, reason: 'ADMINISTRATIVE' })
        .expect(201, { data: { status } });
    }
    await headers(request(server).post('/api/v1/admin/qr-sources/bulk-remove'))
      .send({ sources: [{ expectedVersion: 7, reference: targetUserId }] })
      .expect(201, { data: { removed: 1 } });
    const rotated = await headers(
      request(server).post(`/api/v1/admin/qr-sources/${targetUserId}/rotate-public-reference`),
    )
      .send({ expectedVersion: 6 })
      .expect(201);
    expect(JSON.stringify(rotated.body)).toMatch(/qrs_[A-Za-z0-9_-]{43}/u);
    await headers(
      request(server).post(`/api/v1/admin/survey-versions/${eligibilityReference}/withdraw`),
    )
      .send({ expectedVersion: 2, note: 'Governed synthetic withdrawal.' })
      .expect(201, { data: { status: 'WITHDRAWN' } });

    const qrOnly = await createApplication({ permissions: ['qr_source.manage'] });
    await request(qrOnly.getHttpServer())
      .post(`/api/v1/admin/survey-versions/${eligibilityReference}/withdraw`)
      .set('Cookie', 'm_s=step-up-session')
      .set('x-csrf-token', 'synthetic-csrf-token')
      .send({ expectedVersion: 2 })
      .expect(403);
  });

  it('resolves localized public bootstrap with a dedicated anonymous cookie', async () => {
    const application = await createApplication();
    const server = application.getHttpServer();
    const publicReference = `qrs_${'a'.repeat(43)}`;
    const arabic = await request(server)
      .get(`/api/v1/public/survey-sources/${publicReference}?locale=ar`)
      .expect(200);
    expect(JSON.stringify(arabic.body)).toMatch(/"direction":"rtl".*"locale":"ar"/u);
    expect(arabic.headers['cache-control']).toContain('no-store');
    expect(arabic.headers['set-cookie']?.[0]).toContain('m_pc=');
    expect(arabic.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect(arabic.body).toMatchObject({
      data: { submissionAvailability: { status: 'AVAILABLE' } },
    });
    const publicCookie = String(arabic.headers['set-cookie']?.[0]).split(';')[0];
    if (publicCookie === undefined) throw new Error('Expected the public client cookie.');
    const revisit = await request(server)
      .get(`/api/v1/public/survey-sources/${publicReference}?locale=en`)
      .set('Cookie', publicCookie)
      .expect(200);
    expect(revisit.headers['set-cookie']).toBeUndefined();
    expect(JSON.stringify(arabic.body)).not.toMatch(
      /administrationReference|database|createdBy|departmentReference|token|session/iu,
    );
    await request(server).get('/api/v1/public/survey-sources/not-a-source?locale=en').expect(404);
    await request(server)
      .get(`/api/v1/public/survey-sources/${publicReference}?locale=de`)
      .expect(400);
    await request(server)
      .post(`/api/v1/public/survey-sources/${publicReference}`)
      .send({ answers: [] })
      .expect(404);
  });

  it('returns a privacy-minimized anonymous Room service-point descriptor', async () => {
    const publicReference = `qrs_${'a'.repeat(43)}`;
    const application = await createApplication({
      roomLanding: {
        capabilities: {
          facilityIssue: { state: 'AVAILABLE' },
          survey: { state: 'AVAILABLE' },
        },
        direction: 'rtl',
        display: { building: 'أ', floor: '3', hospital: 'ميدار', room: '303' },
        kind: 'ROOM',
        locale: 'ar',
        publicSourceReference: publicReference,
      },
    });
    const response = await request(application.getHttpServer())
      .get(`/api/v1/public/service-points/${publicReference}?locale=ar`)
      .expect(200);
    expect(response.body).toMatchObject({
      data: {
        capabilities: {
          facilityIssue: { state: 'AVAILABLE' },
          survey: { state: 'AVAILABLE' },
        },
        direction: 'rtl',
        display: { room: '303' },
        kind: 'ROOM',
      },
    });
    expect(response.headers['cache-control']).toContain('no-store');
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toMatch(
      /machineCode|administrationReference|owner|contextRevision|database|createdBy/iu,
    );
    await request(application.getHttpServer())
      .get('/api/v1/public/service-points/not-a-source?locale=en')
      .expect(404);
  });
});
