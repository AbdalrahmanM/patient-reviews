import { doctorDataEligibleRoleCodes } from '@medar/security';
import type { AuthorizationAssignmentSnapshot, DoctorEligibilitySnapshot } from '@medar/types';
import { Injectable } from '@nestjs/common';

const isActive = (eligibility: DoctorEligibilitySnapshot, at: Date): boolean =>
  eligibility.status === 'ACTIVE' &&
  eligibility.effectiveFrom <= at &&
  (eligibility.expiresAt === undefined || at < eligibility.expiresAt) &&
  eligibility.revokedAt === undefined;

@Injectable()
export class DoctorDataPolicy {
  public permits(
    assignments: readonly AuthorizationAssignmentSnapshot[],
    eligibility: readonly DoctorEligibilitySnapshot[],
    at: Date,
  ): boolean {
    const eligibleAssignment = assignments.some((assignment) =>
      doctorDataEligibleRoleCodes.some((roleCode) => roleCode === assignment.roleCode),
    );
    return eligibleAssignment && eligibility.some((entry) => isActive(entry, at));
  }
}
