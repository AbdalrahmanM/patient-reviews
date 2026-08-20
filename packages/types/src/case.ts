export const caseStatuses = [
  'NEW',
  'IN_REVIEW',
  'CONTACT_PENDING',
  'CONTACTED',
  'RESOLVED',
  'CLOSED',
  'REOPENED',
] as const;
export type CaseStatus = (typeof caseStatuses)[number];
export type CasePriority = 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type CaseCategory = 'DOCTORS' | 'NURSING' | 'DEPARTMENT' | 'SERVICE';

export interface CaseScope {
  readonly contextIds?: readonly string[];
  readonly departmentId?: string;
  readonly floorId?: string;
  readonly locationId?: string;
  readonly unitId?: string;
}
export interface CaseSummary {
  readonly reference: string;
  readonly category: CaseCategory;
  readonly priority: CasePriority;
  readonly status: CaseStatus;
  readonly scope: CaseScope;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}
export interface CaseDetail extends CaseSummary {
  readonly sourceSurveyRemoved: boolean;
  readonly responseReference: string;
  readonly submittedLocale: 'tr' | 'ar' | 'en';
  readonly triggerAnswers: readonly {
    readonly questionCode: string;
    readonly ratingValue: number;
  }[];
  readonly openedAt: Date;
  readonly acknowledgedAt?: Date;
  readonly resolvedAt?: Date;
  readonly closedAt?: Date;
}
export interface CasePage {
  readonly items: readonly CaseSummary[];
  readonly nextCursor?: string;
}
export interface CaseListQuery {
  readonly cursor?: string;
  readonly limit: number;
  readonly status?: CaseStatus;
  readonly priority?: CasePriority;
}
export interface TransitionCaseInput {
  readonly actorId: string;
  readonly caseReference: string;
  readonly correlationId: string;
  readonly expectedVersion: number;
  readonly occurredAt: Date;
  readonly reason?: string;
  readonly requestId: string;
  readonly targetStatus: CaseStatus;
}
export type CaseMutationResult = 'APPLIED' | 'CONFLICT' | 'INVALID_STATE' | 'NOT_FOUND';
export interface CaseRepository {
  findCase(reference: string): Promise<CaseDetail | undefined>;
  listCases(
    query: CaseListQuery,
    allowedScopes: readonly CaseScope[],
    global: boolean,
    doctorData: boolean,
  ): Promise<CasePage>;
  transitionCase(input: TransitionCaseInput): Promise<CaseMutationResult>;
  createDailyAlertBatches(
    reportingDate: string,
    now: Date,
  ): Promise<{ readonly batchesCreated: number; readonly casesIncluded: number }>;
}
