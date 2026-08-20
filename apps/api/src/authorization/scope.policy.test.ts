import type { AuthorizationAssignmentSnapshot } from '@medar/types';
import { describe, expect, it } from 'vitest';

import { ScopePolicy } from './scope.policy';

const assignment = (referenceId: string): AuthorizationAssignmentSnapshot => ({
  directPermissionCodes: [],
  effectiveFrom: new Date(0),
  id: referenceId,
  roleCode: 'DEPARTMENT_MANAGER',
  rolePermissionCodes: ['response.read'],
  scopes: [{ referenceId, type: 'CONTEXT' }],
  status: 'ACTIVE',
});

describe('ScopePolicy governed context', () => {
  const policy = new ScopePolicy();

  it('allows an explicitly assigned ancestor contained in server-resolved ancestry', () => {
    expect(
      policy.assignmentsInScope([assignment('floor-a')], {
        contextIds: ['hospital-a', 'building-a', 'floor-a', 'room-a'],
      }),
    ).toHaveLength(1);
  });

  it.each(['room-sibling', 'building-parent-of-anchor', 'floor-other-hospital'])(
    'denies sibling, ancestor escalation, and unrelated context %s',
    (referenceId) => {
      expect(
        policy.assignmentsInScope([assignment(referenceId)], {
          contextIds: ['hospital-a', 'building-a', 'floor-a', 'room-a'],
        }),
      ).toHaveLength(0);
    },
  );

  it('does not reinterpret a legacy floor scope as generic context ancestry', () => {
    expect(
      policy.assignmentsInScope(
        [{ ...assignment('floor-a'), scopes: [{ referenceId: 'floor-a', type: 'FLOOR' }] }],
        { contextIds: ['hospital-a', 'building-a', 'floor-a', 'room-a'] },
      ),
    ).toHaveLength(0);
  });
});
