type Locale = 'tr' | 'ar' | 'en';
import type { CaseCategory, CasePriority, CaseScope, CaseStatus } from './case';

export type ResponseAnswerValue =
  | { readonly questionCode: string; readonly type: 'RATING'; readonly ratingValue: number }
  | { readonly questionCode: string; readonly type: 'FREE_TEXT'; readonly textValue: string }
  | { readonly questionCode: string; readonly type: 'SINGLE_CHOICE'; readonly optionCode: string };

export interface ResponseQuestionDefinition {
  readonly id: string;
  readonly code: string;
  readonly required: boolean;
  readonly type: 'RATING' | 'FREE_TEXT' | 'SINGLE_CHOICE';
  readonly ratingValues: readonly number[];
  readonly options: readonly { readonly code: string; readonly id: string }[];
}

export interface ResponseSubmissionContext {
  readonly bindingId: string;
  readonly sourceId: string;
  readonly surveyVersionId: string;
  readonly surveyVersionReference: string;
  readonly questions: readonly ResponseQuestionDefinition[];
  readonly policy?: {
    readonly maximumCharacters: number;
    readonly minimumCharacters: number;
    readonly minimumWords: number;
    readonly targetQuestionCode: string;
    readonly threshold: number;
  };
}

export interface PersistResponseInput {
  readonly answers: readonly ResponseAnswerValue[];
  readonly anonymousClientHash: string;
  readonly cooldownSeconds: number;
  readonly idempotencyKeyHash: string;
  readonly locale: Locale;
  readonly publicReference: string;
  readonly publicSourceReference: string;
  readonly receivedAt: Date;
  readonly requestPayloadHash: string;
  readonly surveyVersionReference: string;
  readonly correlationId?: string;
  readonly requestId?: string;
}

export type PersistResponseResult =
  | {
      readonly outcome: 'CREATED' | 'REPLAY';
      readonly publicReference: string;
      readonly receivedAt: Date;
      readonly cooldownExpiresAt: Date;
    }
  | {
      readonly outcome: 'COOLDOWN';
      readonly cooldownExpiresAt: Date;
    }
  | { readonly outcome: 'IDEMPOTENCY_CONFLICT' | 'UNAVAILABLE' | 'STALE_VERSION' };

export type PublicSubmissionAvailability =
  | { readonly status: 'AVAILABLE' }
  | {
      readonly cooldownExpiresAt: Date;
      readonly retryAfterSeconds: number;
      readonly status: 'COOLDOWN';
    };

export interface ResponseRepository {
  findSubmissionContext(
    publicSourceReference: string,
  ): Promise<ResponseSubmissionContext | undefined>;
  findSubmissionAvailability(
    publicSourceReference: string,
    anonymousClientHash: string,
    now: Date,
  ): Promise<PublicSubmissionAvailability | undefined>;
  persistResponse(input: PersistResponseInput): Promise<PersistResponseResult>;
  findEvaluation(
    reference: string,
    locale: Locale,
    historical?: boolean,
  ): Promise<EvaluationDetail | undefined>;
  listEvaluations(
    query: EvaluationListQuery,
    allowedScopes: readonly CaseScope[],
    global: boolean,
    doctorData: boolean,
    locale: Locale,
    historical?: boolean,
  ): Promise<EvaluationPage>;
}

export type EvaluationClassification = 'NORMAL' | 'LOW_SCORE';
export interface EvaluationCaseSummary {
  readonly reference: string;
  readonly priority: CasePriority;
  readonly status: CaseStatus;
  readonly version: number;
}
export interface EvaluationSummary {
  readonly reference: string;
  readonly category: CaseCategory;
  readonly classification: EvaluationClassification;
  readonly receivedAt: Date;
  readonly scope: CaseScope;
  readonly surveyMachineCode: string;
  readonly surveyTitle: string;
  readonly surveyVersion: number;
  readonly physicalContext?: EvaluationPhysicalContext;
  readonly lowestRating?: number;
  readonly followUpCase?: EvaluationCaseSummary;
}
export interface EvaluationPhysicalContextNode {
  readonly reference: string;
  readonly label: string;
  readonly displayCode?: string;
}
export interface EvaluationPhysicalContext {
  readonly hospital?: EvaluationPhysicalContextNode;
  readonly building?: EvaluationPhysicalContextNode;
  readonly floor?: EvaluationPhysicalContextNode;
  readonly room?: EvaluationPhysicalContextNode;
}
export interface EvaluationAnswer {
  readonly questionCode: string;
  readonly questionLabel: string;
  readonly type: 'RATING' | 'FREE_TEXT' | 'SINGLE_CHOICE';
  readonly ratingValue?: number;
  readonly textValue?: string;
  readonly optionCode?: string;
  readonly optionLabel?: string;
}
export interface EvaluationDetail extends EvaluationSummary {
  readonly submittedLocale: Locale;
  readonly answers: readonly EvaluationAnswer[];
}
export interface EvaluationPage {
  readonly items: readonly EvaluationSummary[];
  readonly nextCursor?: string;
}
export interface EvaluationListQuery {
  readonly cursor?: string;
  readonly limit: number;
  readonly classification?: EvaluationClassification;
  readonly priority?: CasePriority;
  readonly status?: CaseStatus;
  readonly buildingReference?: string;
  readonly floorReference?: string;
  readonly roomReference?: string;
}

export interface ResponseAcknowledgement {
  readonly cooldownExpiresAt: Date;
  readonly receivedAt: Date;
  readonly responseReference: string;
  readonly status: 'ACCEPTED';
}
