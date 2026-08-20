import type { CaseScope } from '@medar/types';

interface SnapshotNode {
  readonly contextReference: string;
  readonly contextType: string;
  readonly role: string;
  readonly sequence: number;
}

interface Snapshot {
  readonly ownershipAssignmentId: string | null;
  readonly schemaVersion: number;
  readonly nodes: readonly SnapshotNode[];
}

const physicalRoles = ['HOSPITAL', 'BUILDING', 'FLOOR', 'ROOM', 'SERVICE_POINT'] as const;

/** Returns no derived scope unless the immutable snapshot is internally consistent. */
export const snapshotAuthorizationScope = (snapshot: Snapshot | null): CaseScope => {
  if (snapshot?.schemaVersion !== 1) return {};
  const nodes = [...snapshot.nodes].sort((left, right) => left.sequence - right.sequence);
  if (nodes.some((node, index) => node.sequence !== index)) return {};
  const physical = nodes.filter((node) => physicalRoles.includes(node.role as never));
  if (
    physical.length === 0 ||
    physical.some((node, index) => node.role !== node.contextType || node.sequence !== index)
  )
    return {};
  const roles = physical.map((node) => node.role).join('>');
  if (
    ![
      'HOSPITAL',
      'HOSPITAL>BUILDING',
      'HOSPITAL>BUILDING>FLOOR',
      'HOSPITAL>BUILDING>FLOOR>ROOM',
      'HOSPITAL>BUILDING>FLOOR>ROOM>SERVICE_POINT',
      'HOSPITAL>BUILDING>FLOOR>SERVICE_POINT',
    ].includes(roles)
  )
    return {};
  const owner = nodes.filter((node) => node.role === 'PRIMARY_OWNER');
  const primaryOwner = owner[0];
  if (
    owner.length > 1 ||
    (primaryOwner !== undefined &&
      (snapshot.ownershipAssignmentId === null ||
        primaryOwner.sequence !== nodes.length - 1 ||
        !['DEPARTMENT', 'CLINIC', 'UNIT'].includes(primaryOwner.contextType)))
  )
    return {};
  if (owner.length === 0 && snapshot.ownershipAssignmentId !== null) return {};
  return {
    contextIds: physical.map((node) => node.contextReference),
    ...(primaryOwner?.contextType === 'DEPARTMENT'
      ? { departmentId: primaryOwner.contextReference }
      : {}),
    ...(primaryOwner?.contextType === 'UNIT' ? { unitId: primaryOwner.contextReference } : {}),
  };
};

export const isValidLegacyContextSnapshot = (snapshot: Snapshot | null): boolean =>
  snapshot?.schemaVersion === 1 &&
  snapshot.ownershipAssignmentId === null &&
  snapshot.nodes.length > 0 &&
  [...snapshot.nodes]
    .sort((left, right) => left.sequence - right.sequence)
    .every((node, index) => node.sequence === index && node.role === 'LEGACY_CONTEXT');
