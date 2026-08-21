import type { AuthorizationResourceScope, Locale, VerifiedRequestPrincipal } from './index';

export const facilityIssueCategories = [
  'BATHROOM',
  'AIR_CONDITIONING',
  'ELECTRICITY_LIGHTING',
  'BED',
  'TV',
  'CLEANING',
  'FURNITURE',
  'OTHER',
] as const;
export type FacilityIssueCategory = (typeof facilityIssueCategories)[number];

export const facilityIssueSubcategories = [
  'WATER_LEAK',
  'TOILET',
  'SINK',
  'HOT_WATER',
  'ODOR',
  'NOT_WORKING',
  'TOO_HOT',
  'TOO_COLD',
  'NOISE',
  'ROOM_CLEANING',
  'BATHROOM_CLEANING',
  'WASTE',
  'LINEN',
  'OTHER',
] as const;
export type FacilityIssueSubcategory = (typeof facilityIssueSubcategories)[number];
export const facilityIssueStatuses = [
  'NEW',
  'ACKNOWLEDGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
  'CANCELLED',
  'DUPLICATE',
] as const;
export type FacilityIssueStatus = (typeof facilityIssueStatuses)[number];

export interface FacilityIssueSubmission {
  readonly category: FacilityIssueCategory;
  readonly description?: string;
  readonly subcategory?: FacilityIssueSubcategory;
}
export interface FacilityIssueAcknowledgement {
  readonly outcome: 'CREATED' | 'ADDED_TO_EXISTING';
}
export interface FacilityIssueOccurrenceView {
  readonly description?: string;
  readonly reportedAt: Date;
}
export interface FacilityIssueHistoryView {
  readonly from: FacilityIssueStatus;
  readonly occurredAt: Date;
  readonly reason?: string;
  readonly to: FacilityIssueStatus;
}
export interface FacilityIssueSummary {
  readonly category: FacilityIssueCategory;
  readonly createdAt: Date;
  readonly latestReportedAt: Date;
  readonly location: { readonly building: string; readonly floor: string; readonly room: string };
  readonly occurrenceCount: number;
  readonly priority: 'LOW' | 'NORMAL' | 'HIGH';
  readonly reference: string;
  readonly status: FacilityIssueStatus;
  readonly subcategory?: FacilityIssueSubcategory;
  readonly version: number;
}
export interface FacilityIssueDetail extends FacilityIssueSummary {
  readonly history: readonly FacilityIssueHistoryView[];
  readonly occurrences: readonly FacilityIssueOccurrenceView[];
  readonly scope: AuthorizationResourceScope;
}
export interface FacilityIssuePage {
  readonly items: readonly FacilityIssueSummary[];
}
export interface FacilityIssueListQuery {
  readonly locale: Locale;
  readonly status?: FacilityIssueStatus;
}
export type FacilityIssueMutationResult = 'APPLIED' | 'CONFLICT' | 'INVALID_STATE' | 'NOT_FOUND';
export interface FacilityIssueTransitionInput {
  readonly actor: VerifiedRequestPrincipal;
  readonly correlationId: string;
  readonly expectedVersion: number;
  readonly issueReference: string;
  readonly occurredAt: Date;
  readonly reason?: string;
  readonly requestId: string;
  readonly targetStatus: FacilityIssueStatus;
}
export interface FacilityIssueRepository {
  findIssue(reference: string, locale: Locale): Promise<FacilityIssueDetail | undefined>;
  listIssues(
    query: FacilityIssueListQuery,
    scopes: readonly AuthorizationResourceScope[],
    global: boolean,
  ): Promise<FacilityIssuePage>;
  submit(
    publicSourceReference: string,
    input: FacilityIssueSubmission,
    reportedAt: Date,
    correlationId: string,
    requestId: string,
  ): Promise<FacilityIssueAcknowledgement | undefined>;
  transition(input: FacilityIssueTransitionInput): Promise<FacilityIssueMutationResult>;
}
