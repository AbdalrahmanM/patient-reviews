import type {
  AdministrationRepository,
  AuthenticationRepository,
  AuthorizationRepository,
  VerifiedRequestPrincipal,
} from '@medar/types';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { AdministrationService } from './administration.service';

const actor: VerifiedRequestPrincipal = {
  authenticationStrength: 'STEP_UP_VERIFIED',
  internalUserId: '11111111-1111-4111-8111-111111111111',
  kind: 'VERIFIED_INTERNAL',
};
const userReference = '22222222-2222-4222-8222-222222222222';
const resolvedInternalUserId = '33333333-3333-4333-8333-333333333333';
const context = {
  correlationId: 'correlation-1234',
  principal: actor,
  requestId: 'request-1234',
} as const;

type MockedMethods<TObject> = {
  readonly [TKey in keyof TObject]: TObject[TKey] extends (
    ...arguments_: infer TArguments
  ) => infer TResult
    ? Mock<(...arguments_: TArguments) => TResult>
    : never;
};

type AdministrationRepositoryDouble = MockedMethods<AdministrationRepository>;

const createRepository = (): AdministrationRepositoryDouble => ({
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
      effectivePermissionCodes: [],
      effectiveRoleCodes: ['SUPER_ADMIN'],
      scopes: [{ type: 'GLOBAL' }],
      userReference,
    }),
  ),
  getAuthorizationCatalog: vi.fn<AdministrationRepository['getAuthorizationCatalog']>(() =>
    Promise.resolve({ permissions: [], roles: [] }),
  ),
  getUser: vi.fn<AdministrationRepository['getUser']>(() =>
    Promise.resolve({
      activeIdentityCount: 1,
      createdAt: new Date(),
      effectiveRoleCodes: ['SUPER_ADMIN'],
      hasActiveAssignment: true,
      reference: userReference,
      status: 'ACTIVE',
      updatedAt: new Date(),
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
  listUsers: vi.fn<AdministrationRepository['listUsers']>(() => Promise.resolve({ items: [] })),
  replaceAdminAssignmentScopes: vi.fn<AdministrationRepository['replaceAdminAssignmentScopes']>(
    () => Promise.resolve('APPLIED'),
  ),
  resolveInternalUserId: vi.fn<AdministrationRepository['resolveInternalUserId']>(() =>
    Promise.resolve(resolvedInternalUserId),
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
  setUserStatus: vi.fn<AdministrationRepository['setUserStatus']>(() => Promise.resolve('APPLIED')),
  updateAdminAssignmentPeriod: vi.fn<AdministrationRepository['updateAdminAssignmentPeriod']>(() =>
    Promise.resolve('APPLIED'),
  ),
});

describe('AdministrationService', () => {
  let repository: AdministrationRepositoryDouble;
  let service: AdministrationService;
  let forceUserReauthentication: Mock<AuthenticationRepository['forceUserReauthentication']>;

  beforeEach(() => {
    repository = createRepository();
    const authorizationRepository = {
      appendAuditEvent: vi.fn<AuthorizationRepository['appendAuditEvent']>(() => Promise.resolve()),
    } as unknown as AuthorizationRepository;
    forceUserReauthentication = vi.fn<AuthenticationRepository['forceUserReauthentication']>(() =>
      Promise.resolve(3),
    );
    const authenticationRepository = {
      forceUserReauthentication,
    } as unknown as AuthenticationRepository;
    service = new AdministrationService(
      repository,
      authorizationRepository,
      authenticationRepository,
    );
  });

  it('rejects unapproved reason codes and stale user writes safely', async () => {
    await expect(
      service.setUserStatus(
        userReference,
        'DISABLED',
        { expectedVersion: 1, reasonCode: 'FREE_TEXT_REASON' },
        context,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    repository.setUserStatus.mockResolvedValueOnce('CONFLICT');
    await expect(
      service.setUserStatus(
        userReference,
        'DISABLED',
        { expectedVersion: 1, reasonCode: 'EMPLOYMENT_ENDED' },
        context,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    const mutation = repository.setUserStatus.mock.calls[0]?.[0];
    expect(mutation?.expectedVersion).toBe(1);
    expect(mutation?.audit.conflict.action).toBe('AUTH_ADMIN_CONFLICT_REJECTED');
    expect(mutation?.audit.lastSuperAdmin.action).toBe(
      'AUTH_ADMIN_LAST_SUPER_ADMIN_PROTECTION_TRIGGERED',
    );
  });

  it('rejects unknown roles, permissions, invalid dates, and unanchored physical scopes', async () => {
    const base = {
      directPermissionCodes: [],
      effectiveFrom: new Date(Date.now() + 60_000).toISOString(),
      expectedUserVersion: 1,
      reasonCode: 'ACCESS_APPROVED',
      roleCode: 'UNKNOWN_ROLE',
      scopes: [{ type: 'GLOBAL' as const }],
    };
    await expect(service.createAssignment(userReference, base, context)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.createAssignment(
        userReference,
        {
          ...base,
          roleCode: 'SUPER_ADMIN',
          scopes: [{ referenceId: userReference, type: 'FLOOR' }],
        },
        context,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.createDeny(
        userReference,
        {
          effectiveFrom: new Date(Date.now() + 60_000).toISOString(),
          expectedUserVersion: 1,
          permissionCode: 'permission.tampered',
          reasonCode: 'POLICY_EXCEPTION',
          scope: { type: 'GLOBAL' },
        },
        context,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.updateAssignmentPeriod(
        userReference,
        {
          effectiveFrom: new Date(Date.now() + 120_000).toISOString(),
          expectedVersion: 1,
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
          reasonCode: 'PERIOD_CORRECTION',
        },
        context,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('prevents restricted direct grants to ineligible roles', async () => {
    await expect(
      service.createAssignment(
        userReference,
        {
          directPermissionCodes: ['user.manage'],
          effectiveFrom: new Date(Date.now() + 60_000).toISOString(),
          expectedUserVersion: 1,
          reasonCode: 'ACCESS_APPROVED',
          roleCode: 'DEPARTMENT_MANAGER',
          scopes: [{ referenceId: userReference, type: 'DEPARTMENT' }],
        },
        context,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('keeps doctor eligibility independent and denies QPE and Department Manager roles', async () => {
    repository.findEffectiveAccess.mockResolvedValueOnce({
      applicableDenies: [],
      doctorDataEligible: false,
      effectivePermissionCodes: ['case.read'],
      effectiveRoleCodes: ['QUALITY_PATIENT_EXPERIENCE'],
      scopes: [{ referenceId: userReference, type: 'DEPARTMENT' }],
      userReference,
    });
    await expect(
      service.createDoctorEligibility(
        userReference,
        {
          effectiveFrom: new Date(Date.now() + 60_000).toISOString(),
          expectedUserVersion: 1,
          reasonCode: 'ACCESS_APPROVED',
        },
        context,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.createAdminDoctorEligibility).not.toHaveBeenCalled();
  });

  it('maps final-Super-Admin protection to a privacy-safe conflict', async () => {
    repository.revokeAdminAssignment.mockResolvedValueOnce('LAST_SUPER_ADMIN');
    await expect(
      service.revokeAssignment(
        userReference,
        { expectedVersion: 1, reasonCode: 'ACCESS_REMOVED' },
        context,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('forces reauthentication with the governed transactional audit events', async () => {
    await expect(
      service.forceReauthentication(userReference, 'SESSION_SECURITY', context),
    ).resolves.toBe(3);
    expect(forceUserReauthentication).toHaveBeenCalledWith(
      resolvedInternalUserId,
      expect.any(Date),
      [
        expect.objectContaining({ action: 'AUTH_ADMIN_FORCE_REAUTHENTICATION' }),
        expect.objectContaining({ action: 'AUTH_ADMIN_ALL_SESSIONS_REVOKED' }),
      ],
    );
    expect(JSON.stringify(forceUserReauthentication.mock.calls)).not.toMatch(
      /email|objectId|tokenHash|cookie/iu,
    );
  });
});
