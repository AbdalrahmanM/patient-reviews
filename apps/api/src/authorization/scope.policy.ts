import type {
  AuthorizationAssignmentSnapshot,
  AuthorizationResourceScope,
  ScopeReference,
} from '@medar/types';
import { Injectable } from '@nestjs/common';

const matchesReference = (
  scope: ScopeReference,
  resourceScope: AuthorizationResourceScope,
): boolean => {
  switch (scope.type) {
    case 'GLOBAL':
      return resourceScope.global === true;
    case 'ORGANIZATION':
      return scope.referenceId === resourceScope.organizationId;
    case 'DEPARTMENT':
      return scope.referenceId === resourceScope.departmentId;
    case 'UNIT':
      return scope.referenceId === resourceScope.unitId;
    case 'FLOOR':
      return scope.referenceId === resourceScope.floorId;
    case 'LOCATION':
      return scope.referenceId === resourceScope.locationId;
    case 'CONTEXT':
      return (
        scope.referenceId !== undefined &&
        resourceScope.contextIds?.includes(scope.referenceId) === true
      );
    case 'QR_SOURCE':
      return scope.referenceId === resourceScope.qrSourceId;
    case 'OBJECT':
      return scope.referenceId === resourceScope.objectId;
  }
};

const hasMatchingType = (
  scopes: readonly ScopeReference[],
  types: readonly ScopeReference['type'][],
  resourceScope: AuthorizationResourceScope,
): boolean =>
  scopes
    .filter((scope) => types.includes(scope.type))
    .some((scope) => matchesReference(scope, resourceScope));

@Injectable()
export class ScopePolicy {
  public assignmentsInScope(
    assignments: readonly AuthorizationAssignmentSnapshot[],
    resourceScope: AuthorizationResourceScope,
  ): readonly AuthorizationAssignmentSnapshot[] {
    return assignments.filter((assignment) => this.assignmentMatches(assignment, resourceScope));
  }

  public denyMatches(scope: ScopeReference, resourceScope: AuthorizationResourceScope): boolean {
    return scope.type === 'GLOBAL' || matchesReference(scope, resourceScope);
  }

  private assignmentMatches(
    assignment: AuthorizationAssignmentSnapshot,
    resourceScope: AuthorizationResourceScope,
  ): boolean {
    if (assignment.scopes.some((scope) => scope.type === 'GLOBAL')) {
      return resourceScope.global === true || Object.keys(resourceScope).length > 0;
    }

    const exactObjectScopes = assignment.scopes.filter((scope) =>
      ['OBJECT', 'QR_SOURCE', 'CONTEXT'].includes(scope.type),
    );
    if (exactObjectScopes.some((scope) => matchesReference(scope, resourceScope))) {
      return true;
    }

    const organizationTypes = ['ORGANIZATION', 'DEPARTMENT', 'UNIT'] as const;
    const hasOrganizationAnchor = assignment.scopes.some((scope) =>
      organizationTypes.includes(scope.type as (typeof organizationTypes)[number]),
    );
    if (!hasOrganizationAnchor) {
      return false;
    }

    if (!hasMatchingType(assignment.scopes, organizationTypes, resourceScope)) {
      return false;
    }

    const floorScopes = assignment.scopes.filter((scope) => scope.type === 'FLOOR');
    if (
      floorScopes.length > 0 &&
      !floorScopes.some((scope) => matchesReference(scope, resourceScope))
    ) {
      return false;
    }

    const locationScopes = assignment.scopes.filter((scope) => scope.type === 'LOCATION');
    return (
      locationScopes.length === 0 ||
      locationScopes.some((scope) => matchesReference(scope, resourceScope))
    );
  }
}
