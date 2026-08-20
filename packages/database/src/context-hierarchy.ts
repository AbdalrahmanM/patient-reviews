import type { GovernedContextType } from '@medar/types';

const allowedPhysicalParents: Readonly<
  Partial<Record<GovernedContextType, readonly GovernedContextType[]>>
> = {
  BUILDING: ['HOSPITAL'],
  FLOOR: ['BUILDING'],
  ROOM: ['FLOOR'],
  SERVICE_POINT: ['FLOOR', 'ROOM'],
};

export const physicalContextTypes = [
  'HOSPITAL',
  'BUILDING',
  'FLOOR',
  'ROOM',
  'SERVICE_POINT',
] as const satisfies readonly GovernedContextType[];

export const isPhysicalContextType = (type: GovernedContextType): boolean =>
  physicalContextTypes.some((candidate) => candidate === type);

export const isAllowedNewContextParent = (
  childType: GovernedContextType,
  parentType: GovernedContextType | undefined,
): boolean => {
  if (childType === 'LOCATION') return false;
  if (childType === 'HOSPITAL' || ['DEPARTMENT', 'CLINIC', 'UNIT'].includes(childType)) {
    return parentType === undefined;
  }
  return (
    parentType !== undefined &&
    (allowedPhysicalParents[childType]?.some((candidate) => candidate === parentType) ?? false)
  );
};

export const isGrandfatheredHierarchy = (
  childType: GovernedContextType,
  parentType: GovernedContextType | undefined,
): boolean => !isAllowedNewContextParent(childType, parentType);
