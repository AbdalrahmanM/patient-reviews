import type {
  FacilityIssueCategory,
  FacilityIssueStatus,
  FacilityIssueSubcategory,
} from '@medar/types';

export const subcategoriesByCategory: Readonly<
  Record<FacilityIssueCategory, readonly FacilityIssueSubcategory[]>
> = {
  AIR_CONDITIONING: ['NOT_WORKING', 'TOO_HOT', 'TOO_COLD', 'NOISE', 'OTHER'],
  BATHROOM: ['WATER_LEAK', 'TOILET', 'SINK', 'HOT_WATER', 'ODOR', 'OTHER'],
  BED: ['NOT_WORKING', 'NOISE', 'OTHER'],
  CLEANING: ['ROOM_CLEANING', 'BATHROOM_CLEANING', 'WASTE', 'LINEN', 'OTHER'],
  ELECTRICITY_LIGHTING: ['NOT_WORKING', 'OTHER'],
  FURNITURE: ['OTHER'],
  OTHER: ['OTHER'],
  TV: ['NOT_WORKING', 'NOISE', 'OTHER'],
};

export const allowedFacilityIssueTransitions: Readonly<
  Record<FacilityIssueStatus, readonly FacilityIssueStatus[]>
> = {
  ACKNOWLEDGED: ['ASSIGNED', 'IN_PROGRESS', 'CANCELLED', 'DUPLICATE'],
  ASSIGNED: ['IN_PROGRESS', 'CANCELLED'],
  CANCELLED: [],
  CLOSED: [],
  DUPLICATE: [],
  IN_PROGRESS: ['RESOLVED', 'CANCELLED'],
  NEW: ['ACKNOWLEDGED', 'CANCELLED', 'DUPLICATE'],
  RESOLVED: ['CLOSED'],
};

export const normalizePlainText = (value: unknown): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
};
