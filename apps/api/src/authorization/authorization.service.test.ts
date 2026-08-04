import type {
  AuthorizationAssignmentSnapshot,
  AuthorizationAuditInput,
  AuthorizationRepository,
  AuthorizationResourceScope,
  AuthorizationSnapshot,
  VerifiedRequestPrincipal,
} from '@medar/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { AuthenticationStrengthPolicy } from './authentication-strength.policy';
import { AuthorizationService } from './authorization.service';
import type { AuthorizationEvaluationContext } from './authorization.types';
import { DoctorDataPolicy } from './doctor-data.policy';
import { PermissionPolicy } from './permission.policy';
import { ScopePolicy } from './scope.policy';

const now = new Date('2026-08-02T12:00:00.000Z');
const userId = '10000000-0000-4000-8000-000000000001';
const departmentA = '20000000-0000-4000-8000-000000000001';
const departmentB = '20000000-0000-4000-8000-000000000002';
const floorA = '30000000-0000-4000-8000-000000000001';
const locationA = '40000000-0000-4000-8000-000000000001';
const locationB = '40000000-0000-4000-8000-000000000002';
const unitA = '50000000-0000-4000-8000-000000000001';

const principal: VerifiedRequestPrincipal = {
  authenticationStrength: 'STANDARD',
  internalUserId: userId,
  kind: 'VERIFIED_INTERNAL',
};

const assignment = (
  overrides: Partial<AuthorizationAssignmentSnapshot> = {},
): AuthorizationAssignmentSnapshot => ({
  directPermissionCodes: [],
  effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
  id: '60000000-0000-4000-8000-000000000001',
  roleCode: 'DEPARTMENT_MANAGER',
  rolePermissionCodes: ['department.read', 'response.read', 'case.read'],
  scopes: [{ referenceId: departmentA, type: 'DEPARTMENT' }],
  status: 'ACTIVE',
  ...overrides,
});

class RepositoryDouble implements AuthorizationRepository {
  public readonly audits: AuthorizationAuditInput[] = [];
  public failAudit = false;
  public snapshot: AuthorizationSnapshot | undefined = {
    assignments: [assignment()],
    doctorEligibility: [],
    explicitDenies: [],
    internalUserId: userId,
    userStatus: 'ACTIVE',
  };

  public appendAuditEvent(input: AuthorizationAuditInput): Promise<void> {
    if (this.failAudit) {
      return Promise.reject(new Error('synthetic audit failure'));
    }
    this.audits.push(input);
    return Promise.resolve();
  }

  public findAuthorizationSnapshot(): Promise<AuthorizationSnapshot | undefined> {
    return Promise.resolve(this.snapshot);
  }

  public requireSnapshot(): AuthorizationSnapshot {
    if (this.snapshot === undefined) {
      throw new Error('The synthetic authorization snapshot is missing.');
    }
    return this.snapshot;
  }
}

const context = (
  overrides: Partial<AuthorizationEvaluationContext> = {},
  resourceScope: AuthorizationResourceScope = { departmentId: departmentA },
): AuthorizationEvaluationContext => ({
  correlationId: 'correlation-1234',
  principal,
  requestId: 'request-1234',
  requirement: { permission: 'department.read' },
  resourceScope,
  sourceChannel: 'API',
  ...overrides,
});

describe('central authorization evaluation', () => {
  let repository: RepositoryDouble;
  let service: AuthorizationService;

  beforeEach(() => {
    repository = new RepositoryDouble();
    service = new AuthorizationService(
      repository,
      { now: () => now },
      new PermissionPolicy(),
      new ScopePolicy(),
      new DoctorDataPolicy(),
      new AuthenticationStrengthPolicy(),
    );
  });

  it('denies a missing verified principal and audits the denial', async () => {
    const decision = await service.evaluate({
      correlationId: 'correlation-1234',
      requestId: 'request-1234',
      requirement: { permission: 'department.read' },
      resourceScope: { departmentId: departmentA },
      sourceChannel: 'API',
    });
    expect(decision.code).toBe('DENY_NO_PRINCIPAL');
    expect(repository.audits).toHaveLength(1);
  });

  it('denies an unknown internal user', async () => {
    repository.snapshot = undefined;
    await expect(service.evaluate(context())).resolves.toMatchObject({
      code: 'DENY_USER_NOT_FOUND',
      outcome: 'DENY',
    });
  });

  it('denies an inactive internal user', async () => {
    repository.snapshot = { ...repository.requireSnapshot(), userStatus: 'DISABLED' };
    await expect(service.evaluate(context())).resolves.toMatchObject({
      code: 'DENY_USER_INACTIVE',
    });
  });

  it.each([
    ['future', assignment({ effectiveFrom: new Date('2026-08-03T00:00:00.000Z') })],
    ['expired', assignment({ expiresAt: now })],
    ['revoked', assignment({ revokedAt: new Date('2026-08-02T11:00:00.000Z'), status: 'REVOKED' })],
  ])('denies a %s assignment', async (_name, inactiveAssignment) => {
    repository.snapshot = { ...repository.requireSnapshot(), assignments: [inactiveAssignment] };
    await expect(service.evaluate(context())).resolves.toMatchObject({
      code: 'DENY_NO_ACTIVE_ASSIGNMENT',
    });
  });

  it('allows a valid permission inside its assignment scope', async () => {
    const decision = await service.evaluate(context());
    expect(decision).toEqual({
      authenticationStrength: 'STANDARD',
      code: 'ALLOW',
      evaluatedAt: now,
      outcome: 'ALLOW',
      requiredPermission: 'department.read',
    });
    expect(repository.audits).toHaveLength(0);
  });

  it('unions multiple assignments without combining permission and scope across them', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [
        assignment({
          id: '60000000-0000-4000-8000-000000000002',
          rolePermissionCodes: ['response.read'],
          scopes: [{ referenceId: departmentA, type: 'DEPARTMENT' }],
        }),
        assignment({
          id: '60000000-0000-4000-8000-000000000003',
          rolePermissionCodes: ['case.read'],
          scopes: [{ referenceId: departmentB, type: 'DEPARTMENT' }],
        }),
      ],
    };
    await expect(
      service.evaluate(
        context({ requirement: { permission: 'case.read' } }, { departmentId: departmentB }),
      ),
    ).resolves.toMatchObject({ code: 'ALLOW' });
    await expect(
      service.evaluate(
        context({ requirement: { permission: 'case.read' } }, { departmentId: departmentA }),
      ),
    ).resolves.toMatchObject({ code: 'DENY_SCOPE' });
  });

  it('applies explicit deny before all overlapping grants', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [assignment(), assignment({ id: '60000000-0000-4000-8000-000000000004' })],
      explicitDenies: [
        {
          effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
          permissionCode: 'department.read',
          scope: { referenceId: departmentA, type: 'DEPARTMENT' },
        },
      ],
    };
    await expect(service.evaluate(context())).resolves.toMatchObject({ code: 'DENY_EXPLICIT' });
  });

  it('keeps a scoped deny from affecting another scope', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [assignment({ scopes: [{ referenceId: departmentB, type: 'DEPARTMENT' }] })],
      explicitDenies: [
        {
          effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
          permissionCode: 'department.read',
          scope: { referenceId: departmentA, type: 'DEPARTMENT' },
        },
      ],
    };
    await expect(
      service.evaluate(context({}, { departmentId: departmentB })),
    ).resolves.toMatchObject({ code: 'ALLOW' });
  });

  it('defaults to denial for an absent or unknown permission', async () => {
    await expect(
      service.evaluate(context({ requirement: { permission: 'not.approved' } })),
    ).resolves.toMatchObject({ code: 'DENY_PERMISSION' });
  });

  it('denies a cross-department scope mismatch without revealing existence', async () => {
    await expect(
      service.evaluate(context({}, { departmentId: departmentB })),
    ).resolves.toMatchObject({ code: 'DENY_SCOPE', outcome: 'DENY' });
  });

  it('intersects department and physical location dimensions', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [
        assignment({
          scopes: [
            { referenceId: departmentA, type: 'DEPARTMENT' },
            { referenceId: floorA, type: 'FLOOR' },
            { referenceId: locationA, type: 'LOCATION' },
          ],
        }),
      ],
    };
    await expect(
      service.evaluate(
        context({}, { departmentId: departmentA, floorId: floorA, locationId: locationA }),
      ),
    ).resolves.toMatchObject({ code: 'ALLOW' });
    await expect(
      service.evaluate(
        context({}, { departmentId: departmentA, floorId: floorA, locationId: locationB }),
      ),
    ).resolves.toMatchObject({ code: 'DENY_SCOPE' });
  });

  it('allows unit scope only for the exact requested unit', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [assignment({ scopes: [{ referenceId: unitA, type: 'UNIT' }] })],
    };
    await expect(
      service.evaluate(context({}, { departmentId: departmentA, unitId: unitA })),
    ).resolves.toMatchObject({ code: 'ALLOW' });
  });

  it('requires independent active doctor-data eligibility', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [
        assignment({
          roleCode: 'CHIEF_MEDICAL_OFFICER',
          rolePermissionCodes: ['doctor_response.read'],
        }),
      ],
    };
    const doctorContext = context({
      requirement: { doctorData: true, permission: 'doctor_response.read' },
    });
    await expect(service.evaluate(doctorContext)).resolves.toMatchObject({
      code: 'DENY_DOCTOR_ELIGIBILITY',
    });
    repository.snapshot = {
      ...repository.snapshot,
      doctorEligibility: [
        { effectiveFrom: new Date('2026-08-01T00:00:00.000Z'), status: 'ACTIVE' },
      ],
    };
    await expect(service.evaluate(doctorContext)).resolves.toMatchObject({ code: 'ALLOW' });
  });

  it.each(['QUALITY_PATIENT_EXPERIENCE', 'DEPARTMENT_MANAGER'])(
    'does not allow %s to bypass the doctor role boundary',
    async (roleCode) => {
      repository.snapshot = {
        ...repository.requireSnapshot(),
        assignments: [
          assignment({
            directPermissionCodes: ['doctor_response.read'],
            roleCode,
            rolePermissionCodes: ['doctor_response.read'],
          }),
        ],
        doctorEligibility: [
          { effectiveFrom: new Date('2026-08-01T00:00:00.000Z'), status: 'ACTIVE' },
        ],
      };
      await expect(
        service.evaluate(
          context({ requirement: { doctorData: true, permission: 'doctor_response.read' } }),
        ),
      ).resolves.toMatchObject({ code: 'DENY_PERMISSION' });
    },
  );

  it('requires the configured authentication strength', async () => {
    await expect(
      service.evaluate(
        context({
          requirement: {
            minimumAuthenticationStrength: 'STEP_UP_VERIFIED',
            permission: 'department.read',
          },
        }),
      ),
    ).resolves.toMatchObject({ code: 'DENY_STEP_UP_REQUIRED' });
  });

  it('requires direct phone permission and an eligible role', async () => {
    repository.snapshot = {
      ...repository.requireSnapshot(),
      assignments: [
        assignment({
          directPermissionCodes: ['phone.decrypt'],
          roleCode: 'DEPARTMENT_MANAGER',
          rolePermissionCodes: [],
        }),
      ],
    };
    await expect(
      service.evaluate(
        context({
          principal: { ...principal, authenticationStrength: 'STEP_UP_VERIFIED' },
          requirement: {
            auditSuccess: true,
            minimumAuthenticationStrength: 'STEP_UP_VERIFIED',
            permission: 'phone.decrypt',
          },
        }),
      ),
    ).resolves.toMatchObject({ code: 'ALLOW' });
    expect(repository.audits).toHaveLength(1);
  });

  it('fails closed when required audit evidence cannot be persisted', async () => {
    repository.failAudit = true;
    await expect(
      service.evaluate(
        context({ requirement: { auditSuccess: true, permission: 'department.read' } }),
      ),
    ).rejects.toThrow('Required authorization audit persistence failed.');
  });
});
