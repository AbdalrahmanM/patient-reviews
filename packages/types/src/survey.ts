type Locale = 'tr' | 'ar' | 'en';

export interface SurveyAuditInput {
  readonly action: string;
  readonly actorId?: string;
  readonly actorType: 'STAFF';
  readonly authenticationStrength: 'STANDARD' | 'MFA' | 'STEP_UP_VERIFIED';
  readonly correlationId: string;
  readonly eventId: string;
  readonly occurredAtUtc: Date;
  readonly outcome: 'SUCCESS' | 'DENIED' | 'FAILED';
  readonly reasonCode?: string;
  readonly requestId: string;
  readonly safeMetadata: Readonly<Record<string, string | number | boolean | readonly string[]>>;
  readonly sourceChannel: 'API';
  readonly targetId?: string;
  readonly targetType: string;
}

export const surveyCategories = ['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'] as const;
export type SurveyCategory = (typeof surveyCategories)[number];
export const surveyPurposes = ['GENERAL', 'ROOM_EXPERIENCE'] as const;
export type SurveyPurpose = (typeof surveyPurposes)[number];

export const surveyQuestionTypes = ['RATING', 'FREE_TEXT', 'SINGLE_CHOICE'] as const;
export type SurveyQuestionType = (typeof surveyQuestionTypes)[number];
export type SurveyTemplateStatus = 'ACTIVE' | 'ARCHIVED';
export type SurveyVersionStatus = 'DRAFT' | 'PUBLISHED' | 'WITHDRAWN';

export interface SurveyTranslationContract {
  readonly completionInstructions?: string;
  readonly description?: string;
  readonly introductoryText?: string;
  readonly locale: Locale;
  readonly lowRatingValidationMessage: string;
  readonly thankYouMessage: string;
  readonly title: string;
}

export interface RatingLabelContract {
  readonly label: string;
  readonly locale: Locale;
  readonly value: number;
}

export interface RatingConfigurationContract {
  readonly labels: readonly RatingLabelContract[];
  readonly maximum: number;
  readonly minimum: number;
}

export interface QuestionTranslationContract {
  readonly helpText?: string;
  readonly locale: Locale;
  readonly text: string;
}

export interface OptionTranslationContract {
  readonly label: string;
  readonly locale: Locale;
}

export interface SurveyQuestionOptionContract {
  readonly code: string;
  readonly displayOrder: number;
  readonly isOther: boolean;
  readonly reference: string;
  readonly translations: readonly OptionTranslationContract[];
}

export interface SurveyQuestionContract {
  readonly code: string;
  readonly displayOrder: number;
  readonly options: readonly SurveyQuestionOptionContract[];
  readonly ratingConfiguration?: RatingConfigurationContract;
  readonly reference: string;
  readonly required: boolean;
  readonly translations: readonly QuestionTranslationContract[];
  readonly type: SurveyQuestionType;
  readonly version: number;
}

export interface SurveyConditionalPolicyContract {
  readonly effect: 'REQUIRE_FREE_TEXT';
  readonly maximumCharacters: 1000;
  readonly minimumCharacters: 20;
  readonly minimumWords: 4;
  readonly operator: 'LESS_THAN_OR_EQUAL';
  readonly targetQuestionReference: string;
  readonly structuredReasonQuestionReference?: string;
  readonly threshold: number;
  readonly triggerScope: 'ANY_RATING';
  readonly version: number;
}

export interface SurveyVersionContract {
  readonly conditionalPolicy?: SurveyConditionalPolicyContract;
  readonly contentHash?: string;
  readonly createdAt: Date;
  readonly publishedAt?: Date;
  readonly questions: readonly SurveyQuestionContract[];
  readonly reference: string;
  readonly sourceVersionReference?: string;
  readonly status: SurveyVersionStatus;
  readonly surveyReference: string;
  readonly translations: readonly SurveyTranslationContract[];
  readonly updatedAt: Date;
  readonly version: number;
  readonly versionNumber: number;
  readonly withdrawnAt?: Date;
}

export interface SurveySummaryContract {
  readonly category: SurveyCategory;
  readonly createdAt: Date;
  readonly draftVersionReference?: string;
  readonly latestPublishedVersionReference?: string;
  readonly machineCode: string;
  readonly purpose: SurveyPurpose;
  readonly reference: string;
  readonly status: SurveyTemplateStatus;
  readonly updatedAt: Date;
  readonly version: number;
}

export interface SurveyDetailContract extends SurveySummaryContract {
  readonly versions: readonly Pick<
    SurveyVersionContract,
    'createdAt' | 'publishedAt' | 'reference' | 'status' | 'updatedAt' | 'version' | 'versionNumber'
  >[];
}

export interface SurveyPageQuery {
  readonly category?: SurveyCategory;
  readonly cursor?: string;
  readonly limit: number;
  readonly status?: SurveyTemplateStatus;
}

export interface SurveyPageContract {
  readonly items: readonly SurveySummaryContract[];
  readonly nextCursor?: string;
}

export type SurveyReadinessCode =
  | 'DRAFT_ALREADY_PUBLISHED'
  | 'DUPLICATE_QUESTION_CODE'
  | 'INVALID_CONDITIONAL_THRESHOLD'
  | 'INVALID_QUESTION_ORDER'
  | 'INVALID_RATING_RANGE'
  | 'INVALID_TARGET_QUESTION_TYPE'
  | 'MISSING_DESIGNATED_COMMENT_QUESTION'
  | 'MISSING_QUESTION_TRANSLATION'
  | 'MISSING_RATING_LABEL'
  | 'MISSING_OPTION_TRANSLATION'
  | 'MINIMUM_CHOICE_OPTIONS'
  | 'MISSING_OTHER_OPTION'
  | 'MISSING_REQUIRED_LOCALE'
  | 'MISSING_STRUCTURED_REASON_QUESTION'
  | 'MISSING_SURVEY_TRANSLATION'
  | 'NO_QUESTIONS'
  | 'QUESTION_COUNT_VIOLATION'
  | 'UNSUPPORTED_QUESTION_TYPE';

export interface SurveyReadinessIssue {
  readonly code: SurveyReadinessCode;
  readonly locale?: Locale;
  readonly questionCode?: string;
}

export interface SurveyReadinessResult {
  readonly issues: readonly SurveyReadinessIssue[];
  readonly ready: boolean;
}

export interface CreateSurveyPersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly category: SurveyCategory;
  readonly createdAt: Date;
  readonly createdById: string;
  readonly draftReference: string;
  readonly machineCode: string;
  readonly purpose: SurveyPurpose;
  readonly surveyReference: string;
}

export interface CreateSurveyDraftPersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly createdAt: Date;
  readonly createdById: string;
  readonly draftReference: string;
  readonly expectedSurveyVersion: number;
  readonly sourceVersionReference: string;
  readonly surveyReference: string;
}

export interface SaveSurveyDraftPersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly draft: SurveyVersionContract;
  readonly expectedVersion: number;
  readonly savedAt: Date;
}

export interface PublishSurveyDraftPersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly contentHash: string;
  readonly expectedVersion: number;
  readonly note?: string;
  readonly publishedAt: Date;
  readonly publishedById: string;
  readonly versionReference: string;
}

export interface ArchiveSurveyPersistenceInput {
  readonly archivedAt: Date;
  readonly audit: SurveyAuditInput;
  readonly expectedVersion: number;
  readonly surveyReference: string;
}

export interface RemoveSurveyPersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly expectedVersion: number;
  readonly qrAudit: SurveyAuditInput;
  readonly removedAt: Date;
  readonly removedById: string;
  readonly surveyReference: string;
}

export interface CorrectSurveyPurposePersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly expectedVersion: number;
  readonly purpose: SurveyPurpose;
  readonly surveyReference: string;
}

export type SurveyMutationResult =
  'ALREADY_SET' | 'APPLIED' | 'CONFLICT' | 'DUPLICATE' | 'INVALID_STATE' | 'NOT_FOUND';

export interface SurveyRepository {
  appendSurveyAudit(input: SurveyAuditInput): Promise<void>;
  archiveSurvey(input: ArchiveSurveyPersistenceInput): Promise<SurveyMutationResult>;
  removeSurvey(input: RemoveSurveyPersistenceInput): Promise<SurveyMutationResult>;
  createDraftFromPublished(input: CreateSurveyDraftPersistenceInput): Promise<SurveyMutationResult>;
  createSurvey(input: CreateSurveyPersistenceInput): Promise<SurveyMutationResult>;
  correctSurveyPurpose(input: CorrectSurveyPurposePersistenceInput): Promise<SurveyMutationResult>;
  findSurvey(reference: string): Promise<SurveyDetailContract | undefined>;
  findVersion(reference: string): Promise<SurveyVersionContract | undefined>;
  listSurveys(query: SurveyPageQuery): Promise<SurveyPageContract>;
  publishDraft(input: PublishSurveyDraftPersistenceInput): Promise<SurveyMutationResult>;
  saveDraft(input: SaveSurveyDraftPersistenceInput): Promise<SurveyMutationResult>;
}
