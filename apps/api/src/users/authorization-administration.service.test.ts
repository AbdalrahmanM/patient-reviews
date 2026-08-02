import type {
  AuthorizationAdministrationRepository,
  AuthorizationAuditInput,
  AuthorizationSnapshot,
  CreateDoctorEligibilityPersistenceInput,
  CreateExplicitDenyPersistenceInput,
  CreateInternalUserIdentityPersistenceInput,
  DisableInternalUserPersistenceInput,
  ExpireAssignmentPersistenceInput,
  GrantAssignmentPersistenceInput,
  RevokeAssignmentPersistenceInput,
} from '@medar/types';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';

import { AuthorizationAdministrationService } from './authorization-administration.service';

const actorId = '10000000-0000-4000-8000-000000000001';
const userId = '10000000-0000-4000-8000-000000000002';
const assignmentId = '20000000-0000-4000-8000-000000000001';
const departmentId = '30000000-0000-4000-8000-000000000001';

class AdministrationRepositoryDouble implements AuthorizationAdministrationRepository {
  public granted: GrantAssignmentPersistenceInput | undefined;
  public snapshot: AuthorizationSnapshot | undefined;

  public appendAuditEvent(_input: AuthorizationAuditInput): Promise<void> {
    return Promise.resolve();
  }

  public createDoctorEligibility(_input: CreateDoctorEligibilityPersistenceInput): Promise<void> {
    return Promise.resolve();
  }

  public createExplicitDeny(_input: CreateExplicitDenyPersistenceInput): Promise<void> {
    return Promise.resolve();
  }

  public createInternalUserWithIdentity(
    _input: CreateInternalUserIdentityPersistenceInput,
  ): Promise<void> {
    return Promise.resolve();
  }

  public disableInternalUser(_input: DisableInternalUserPersistenceInput): Promise<void> {
    return Promise.resolve();
  }

  public expireAssignment(_input: ExpireAssignmentPersistenceInput): Promise<void> {
    return Promise.resolve();
  }

  public findAuthorizationSnapshot(): Promise<AuthorizationSnapshot | undefined> {
    return Promise.resolve(this.snapshot);
  }

  public grantAssignment(input: GrantAssignmentPersistenceInput): Promise<void> {
    this.granted = input;
    return Promise.resolve();
  }

  public revokeAssignment(_input: RevokeAssignmentPersistenceInput): Promise<void> {
    return Promise.resolve();
  }
}

const standardContext = {
  actorInternalUserId: actorId,
  authenticationStrength: 'STANDARD' as const,
  correlationId: 'correlation-admin',
  requestId: 'request-admin',
};

const stepUpContext = {
  ...standardContext,
  authenticationStrength: 'STEP_UP_VERIFIED' as const,
};

const command = {
  assignmentId,
  effectiveFrom: new Date('2026-08-02T00:00:00.000Z'),
  internalUserId: userId,
  reasonCode: 'APPROVED_ASSIGNMENT',
  roleCode: 'DEPARTMENT_MANAGER',
  scopes: [{ referenceId: departmentId, type: 'DEPARTMENT' as const }],
};

describe('authorization administration validation', () => {
  let repository: AdministrationRepositoryDouble;
  let service: AuthorizationAdministrationService;

  beforeEach(() => {
    repository = new AdministrationRepositoryDouble();
    service = new AuthorizationAdministrationService(repository);
  });

  it('requires step-up authentication before changing an assignment', async () => {
    await expect(service.grantAssignment(command, standardContext)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repository.granted).toBeUndefined();
  });

  it('rejects an unanchored physical scope', async () => {
    await expect(
      service.grantAssignment(
        {
          ...command,
          scopes: [{ referenceId: departmentId, type: 'FLOOR' }],
        },
        stepUpContext,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a super-admin-only direct permission for another role', async () => {
    await expect(
      service.grantAssignment(
        { ...command, directPermissionCodes: ['role.manage'] },
        stepUpContext,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows an eligible direct phone-decryption grant with safe audit metadata', async () => {
    await service.grantAssignment(
      {
        ...command,
        directPermissionCodes: ['phone.decrypt'],
        roleCode: 'DEPARTMENT_MANAGER',
      },
      stepUpContext,
    );
    expect(repository.granted?.directPermissionCodes).toEqual(['phone.decrypt']);
    expect(repository.granted?.audit.authenticationStrength).toBe('STEP_UP_VERIFIED');
    expect(repository.granted?.audit.safeMetadata).not.toHaveProperty('reasonCode');
  });

  it('requires an active doctor-data-eligible role before adding eligibility', async () => {
    repository.snapshot = {
      assignments: [
        {
          directPermissionCodes: [],
          effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
          id: assignmentId,
          roleCode: 'QUALITY_PATIENT_EXPERIENCE',
          rolePermissionCodes: ['doctor_response.read'],
          scopes: [{ referenceId: departmentId, type: 'DEPARTMENT' }],
          status: 'ACTIVE',
        },
      ],
      doctorEligibility: [],
      explicitDenies: [],
      internalUserId: userId,
      userStatus: 'ACTIVE',
    };
    await expect(
      service.createDoctorEligibility(
        {
          effectiveFrom: new Date('2026-08-02T00:00:00.000Z'),
          eligibilityId: '40000000-0000-4000-8000-000000000001',
          internalUserId: userId,
          reasonCode: 'APPROVED_ELIGIBILITY',
        },
        stepUpContext,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
