import { describe, expect, it } from 'vitest';

import { isValidLegacyContextSnapshot, snapshotAuthorizationScope } from './snapshot-authorization';

const node = (
  role: string,
  sequence: number,
  reference = role.toLowerCase(),
): {
  readonly contextReference: string;
  readonly contextType: string;
  readonly role: string;
  readonly sequence: number;
} => ({
  contextReference: reference,
  contextType: role,
  role,
  sequence,
});

describe('snapshotAuthorizationScope', () => {
  it('derives immutable physical ancestry and the submission-time department owner', () => {
    expect(
      snapshotAuthorizationScope({
        ownershipAssignmentId: 'ownership-a',
        schemaVersion: 1,
        nodes: [
          node('HOSPITAL', 0),
          node('BUILDING', 1),
          node('FLOOR', 2),
          node('ROOM', 3),
          { ...node('PRIMARY_OWNER', 4, 'department-a'), contextType: 'DEPARTMENT' },
        ],
      }),
    ).toEqual({
      contextIds: ['hospital', 'building', 'floor', 'room'],
      departmentId: 'department-a',
    });
  });

  it.each([
    { ownershipAssignmentId: null, schemaVersion: 2, nodes: [node('HOSPITAL', 0)] },
    { ownershipAssignmentId: null, schemaVersion: 1, nodes: [node('HOSPITAL', 1)] },
    {
      ownershipAssignmentId: null,
      schemaVersion: 1,
      nodes: [node('HOSPITAL', 0), node('ROOM', 1)],
    },
    {
      ownershipAssignmentId: null,
      schemaVersion: 1,
      nodes: [node('HOSPITAL', 0), { ...node('PRIMARY_OWNER', 1), contextType: 'DEPARTMENT' }],
    },
  ])('denies malformed or ambiguous attribution', (snapshot) => {
    expect(snapshotAuthorizationScope(snapshot)).toEqual({});
  });

  it('recognizes only a complete legacy snapshot for pinned-field fallback', () => {
    expect(
      isValidLegacyContextSnapshot({
        ownershipAssignmentId: null,
        schemaVersion: 1,
        nodes: [{ ...node('LEGACY_CONTEXT', 0, 'legacy-location'), contextType: 'LOCATION' }],
      }),
    ).toBe(true);
    expect(
      isValidLegacyContextSnapshot({
        ownershipAssignmentId: null,
        schemaVersion: 1,
        nodes: [node('ROOM', 0)],
      }),
    ).toBe(false);
  });
});
