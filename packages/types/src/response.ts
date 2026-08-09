type Locale = 'tr' | 'ar' | 'en';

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
    }
  | { readonly outcome: 'IDEMPOTENCY_CONFLICT' | 'UNAVAILABLE' | 'STALE_VERSION' };

export interface ResponseRepository {
  findSubmissionContext(
    publicSourceReference: string,
  ): Promise<ResponseSubmissionContext | undefined>;
  persistResponse(input: PersistResponseInput): Promise<PersistResponseResult>;
}

export interface ResponseAcknowledgement {
  readonly receivedAt: Date;
  readonly responseReference: string;
  readonly status: 'ACCEPTED';
}
