import {
  doctorDataEligibleRoleCodes,
  isCanonicalPermissionCode,
  phoneDecryptEligibleRoleCodes,
  superAdminOnlyPermissionCodes,
  type CanonicalPermissionCode,
  type CanonicalRoleCode,
} from '@medar/security';
import type { AuthorizationAssignmentSnapshot } from '@medar/types';
import { Injectable } from '@nestjs/common';

const includesRole = (
  roles: readonly CanonicalRoleCode[],
  roleCode: string,
): roleCode is CanonicalRoleCode => roles.some((role) => role === roleCode);

const includesPermission = (
  permissions: readonly CanonicalPermissionCode[],
  permission: CanonicalPermissionCode,
): boolean => permissions.some((candidate) => candidate === permission);

@Injectable()
export class PermissionPolicy {
  public assignmentsGranting(
    assignments: readonly AuthorizationAssignmentSnapshot[],
    permission: string,
  ): readonly AuthorizationAssignmentSnapshot[] {
    if (!isCanonicalPermissionCode(permission)) {
      return [];
    }

    return assignments.filter((assignment) => this.assignmentGrants(assignment, permission));
  }

  private assignmentGrants(
    assignment: AuthorizationAssignmentSnapshot,
    permission: CanonicalPermissionCode,
  ): boolean {
    if (
      includesPermission(superAdminOnlyPermissionCodes, permission) &&
      assignment.roleCode !== 'SUPER_ADMIN'
    ) {
      return false;
    }

    if (
      permission === 'doctor_response.read' &&
      !includesRole(doctorDataEligibleRoleCodes, assignment.roleCode)
    ) {
      return false;
    }

    if (permission === 'phone.decrypt') {
      return (
        includesRole(phoneDecryptEligibleRoleCodes, assignment.roleCode) &&
        assignment.directPermissionCodes.includes(permission)
      );
    }

    return (
      assignment.rolePermissionCodes.includes(permission) ||
      assignment.directPermissionCodes.includes(permission)
    );
  }
}
