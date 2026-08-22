import type { PublicSubmissionAvailability } from './response';
import type { SurveyAuditInput, SurveyCategory } from './survey';

type Locale = 'tr' | 'ar' | 'en';

export const qrSourceStatuses = ['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED'] as const;
export type QrSourceStatus = (typeof qrSourceStatuses)[number];

export const qrBindingReasons = [
  'INITIAL_ASSIGNMENT',
  'SURVEY_VERSION_CHANGE',
  'CONTEXT_CHANGE',
  'CORRECTION',
] as const;
export type QrBindingReason = (typeof qrBindingReasons)[number];

export const qrLifecycleReasons = [
  'ADMINISTRATIVE',
  'COMPROMISED',
  'SUSPICIOUS_MISUSE',
  'MATERIAL_CONTEXT_MOVE',
  'SURVEY_UNAVAILABLE',
] as const;
export type QrLifecycleReason = (typeof qrLifecycleReasons)[number];

export interface QrDistributionContext {
  readonly contextReference?: string;
  readonly departmentReference?: string;
  readonly floorReference?: string;
  readonly locationReference?: string;
  readonly unitReference?: string;
}

export interface QrSourceBindingContract {
  readonly context: QrDistributionContext;
  readonly effectiveFrom: Date;
  readonly endedAt?: Date;
  readonly reason: QrBindingReason;
  readonly surveyVersionReference: string;
}

export interface QrSourceSummaryContract {
  readonly createdAt: Date;
  readonly machineCode: string;
  readonly publicReference: string;
  readonly reference: string;
  readonly status: QrSourceStatus;
  readonly updatedAt: Date;
  readonly version: number;
  readonly currentBinding?: QrSourceBindingContract;
  readonly currentPlacement?: {
    readonly contextReference: string;
    readonly contextType: GovernedContextType;
  };
}

export interface QrSourceDetailContract extends QrSourceSummaryContract {
  readonly activatedAt?: Date;
  readonly currentBinding?: QrSourceBindingContract;
  readonly lifecycleReason?: QrLifecycleReason;
  readonly retiredAt?: Date;
  readonly suspendedAt?: Date;
}

export interface RemoveQrSourcesPersistenceInput {
  readonly audits: readonly SurveyAuditInput[];
  readonly expectedVersions: Readonly<Record<string, number>>;
  readonly modifiedById: string;
  readonly removedAt: Date;
  readonly sourceReferences: readonly string[];
}

export interface QrSourcePageQuery {
  readonly cursor?: string;
  readonly limit: number;
  readonly status?: QrSourceStatus;
}

export interface QrSourcePageContract {
  readonly items: readonly QrSourceSummaryContract[];
  readonly nextCursor?: string;
}

export type GovernedContextType =
  | 'HOSPITAL'
  | 'BUILDING'
  | 'DEPARTMENT'
  | 'CLINIC'
  | 'FLOOR'
  | 'ROOM'
  | 'SERVICE_POINT'
  | 'UNIT'
  | 'LOCATION';

export interface GovernedDistributionContextContract {
  readonly active: boolean;
  readonly code: string;
  readonly departmentReference?: string;
  readonly displayCode?: string;
  readonly label: string;
  readonly legacyHierarchy?: boolean;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly nameTr: string;
  readonly path: string;
  readonly parentReference?: string;
  readonly qrSourceReference?: string;
  readonly qrStatus?: QrSourceStatus;
  readonly reference: string;
  readonly type: GovernedContextType;
  readonly version: number;
  readonly currentOwner?: RoomOwnershipContract;
}

export type RoomOwnerType = 'DEPARTMENT' | 'CLINIC' | 'UNIT';

export interface RoomOwnershipContract {
  readonly assignmentReference: string;
  readonly effectiveFrom: Date;
  readonly effectiveTo?: Date;
  readonly owner: {
    readonly label: string;
    readonly reference: string;
    readonly type: RoomOwnerType;
  };
  readonly version: number;
}

export interface MutateRoomOwnershipPersistenceInput {
  readonly actorId: string;
  readonly audit: SurveyAuditInput;
  readonly changedAt: Date;
  readonly expectedContextVersion: number;
  readonly reason: string;
  readonly roomReference: string;
  readonly ownerReference?: string;
}

export interface ManageDistributionContextPersistenceInput {
  readonly active: boolean;
  readonly actorId: string;
  readonly audit: SurveyAuditInput;
  readonly code: string;
  readonly displayCode?: string;
  readonly expectedVersion?: number;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly nameTr: string;
  readonly parentReference?: string;
  readonly reference: string;
  readonly type: GovernedContextType;
}

export interface PublicRatingLabel {
  readonly label: string;
  readonly value: number;
}

export interface PublicSurveyOption {
  readonly code: string;
  readonly isOther: boolean;
  readonly label: string;
}

export interface PublicSurveyQuestion {
  readonly code: string;
  readonly helpText?: string;
  readonly options: readonly PublicSurveyOption[];
  readonly ratingLabels: readonly PublicRatingLabel[];
  readonly required: boolean;
  readonly text: string;
  readonly type: 'RATING' | 'FREE_TEXT' | 'SINGLE_CHOICE';
}

export interface PublicSurveyManifest {
  readonly category: SurveyCategory;
  readonly conditionalCommentPolicy?: {
    readonly maximumCharacters: 1000;
    readonly minimumCharacters: 20;
    readonly minimumWords: 4;
    readonly targetQuestionCode: string;
    readonly threshold: number;
  };
  readonly description?: string;
  readonly direction: 'ltr' | 'rtl';
  readonly introductoryText?: string;
  readonly locale: Locale;
  readonly lowRatingValidationMessage: string;
  readonly publicSourceReference: string;
  readonly publishedAt: Date;
  readonly questions: readonly PublicSurveyQuestion[];
  readonly surveyVersionReference: string;
  readonly thankYouMessage: string;
  readonly title: string;
}

export interface PublicSurveyBootstrap extends PublicSurveyManifest {
  readonly submissionAvailability: PublicSubmissionAvailability;
}

export type PublicServicePointCapabilityState = 'AVAILABLE' | 'COMING_SOON' | 'UNAVAILABLE';

export interface PublicRoomLandingDescriptor {
  readonly capabilities: {
    readonly facilityIssue: { readonly state: 'AVAILABLE' };
    readonly survey: { readonly state: 'AVAILABLE' | 'UNAVAILABLE' };
  };
  readonly direction: 'ltr' | 'rtl';
  readonly display: {
    readonly building: string;
    readonly floor: string;
    readonly hospital: string;
    readonly room: string;
  };
  readonly kind: 'ROOM';
  readonly locale: Locale;
  readonly publicSourceReference: string;
}

export type QrSourceMutationResult =
  | 'APPLIED'
  | 'CONFLICT'
  | 'CONTEXT_HAS_ACTIVE_DESCENDANTS'
  | 'CONTEXT_HAS_ACTIVE_QR'
  | 'ROOM_HAS_ACTIVE_OWNERSHIP'
  | 'CONTEXT_HIERARCHY_CYCLE'
  | 'CONTEXT_IDENTITY_IMMUTABLE'
  | 'CONTEXT_PARENT_INACTIVE'
  | 'CONTEXT_UNAVAILABLE'
  | 'DUPLICATE'
  | 'INVALID_STATE'
  | 'INVALID_CONTEXT_PARENT_TYPE'
  | 'INVALID_ROOM_OWNER_TYPE'
  | 'NOT_FOUND'
  | 'STALE_CONTEXT_VERSION'
  | 'ROOM_OWNER_INACTIVE'
  | 'ROOM_OWNER_REQUIRED'
  | 'ROOM_OWNERSHIP_NOT_FOUND'
  | 'ROOM_OWNERSHIP_OVERLAP'
  | 'OWNERSHIP_SUBJECT_NOT_ROOM'
  | 'VERSION_UNAVAILABLE';

export interface CreateQrSourcePersistenceInput {
  readonly administrationReference: string;
  readonly audit: SurveyAuditInput;
  readonly createdAt: Date;
  readonly createdById: string;
  readonly machineCode: string;
  readonly publicReference: string;
}

export interface BindQrSourcePersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly context: QrDistributionContext;
  readonly createdById: string;
  readonly effectiveFrom: Date;
  readonly expectedVersion: number;
  readonly reason: QrBindingReason;
  readonly sourceReference: string;
  readonly surveyVersionReference: string;
}

export interface PlaceQrSourcePersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly contextReference: string;
  readonly createdById: string;
  readonly effectiveFrom: Date;
  readonly expectedVersion: number;
  readonly sourceReference: string;
}

export interface BulkRoomRow {
  readonly displayCode: string;
  readonly machineCode: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly nameTr: string;
  readonly status: 'VALID' | 'CONFLICT';
  readonly reason?: string;
}

export interface BulkRoomPreview {
  readonly floor: { readonly path: string; readonly reference: string; readonly version: number };
  readonly rows: readonly BulkRoomRow[];
}

export interface BulkRoomCommandInput {
  readonly actorId: string;
  readonly audits: readonly SurveyAuditInput[];
  readonly displayCodes: readonly string[];
  readonly expectedFloorVersion: number;
  readonly floorReference: string;
  readonly references: readonly string[];
}

export interface BulkQrPreviewRow {
  readonly facilityIssue: 'AVAILABLE';
  readonly qrState: 'ELIGIBLE' | 'ALREADY_HAS_QR' | 'INACTIVE_ROOM' | 'INVALID_ANCESTRY';
  readonly roomLabel: string;
  readonly roomReference: string;
}

export interface BulkQrPreview {
  readonly rows: readonly BulkQrPreviewRow[];
  readonly survey: 'NONE' | 'AVAILABLE' | 'INVALID';
}

export interface BulkQrCommandInput {
  readonly actorId: string;
  readonly audits: readonly SurveyAuditInput[];
  readonly createdAt: Date;
  readonly publicReferences: readonly string[];
  readonly roomReferences: readonly string[];
  readonly sourceReferences: readonly string[];
  readonly surveyVersionReference?: string;
}

export interface BulkQrCreatedItem {
  readonly publicReference: string;
  readonly reference: string;
  readonly roomReference: string;
}

export type BulkRoomSurveyBindingState =
  | 'READY'
  | 'ALREADY_BOUND'
  | 'WILL_REPLACE'
  | 'NO_OPERATIONAL_QR'
  | 'INACTIVE_ROOM'
  | 'INVALID_ANCESTRY';

export interface BulkRoomSurveyBindingRow {
  readonly currentSurveyVersionReference?: string;
  readonly publicSourceReference?: string;
  readonly qrSourceReference?: string;
  readonly roomLabel: string;
  readonly roomReference: string;
  readonly state: BulkRoomSurveyBindingState;
}

export interface BulkRoomSurveyBindingPreview {
  readonly rows: readonly BulkRoomSurveyBindingRow[];
  readonly survey: 'AVAILABLE' | 'INVALID';
  readonly surveyVersionReference: string;
}

export interface BulkRoomSurveyBindingCommandInput {
  readonly actorId: string;
  readonly audits: readonly SurveyAuditInput[];
  readonly confirmReplacements: boolean;
  readonly effectiveFrom: Date;
  readonly roomReferences: readonly string[];
  readonly surveyVersionReference: string;
}

export interface TransitionQrSourcePersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly expectedVersion: number;
  readonly modifiedAt: Date;
  readonly modifiedById: string;
  readonly reason: QrLifecycleReason;
  readonly sourceReference: string;
  readonly targetStatus: Exclude<QrSourceStatus, 'INACTIVE'>;
}

export interface RotateQrSourceReferencePersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly expectedVersion: number;
  readonly modifiedAt: Date;
  readonly modifiedById: string;
  readonly newPublicReference: string;
  readonly sourceReference: string;
}

export interface WithdrawSurveyVersionPersistenceInput {
  readonly audit: SurveyAuditInput;
  readonly bindingsAudit: SurveyAuditInput;
  readonly expectedVersion: number;
  readonly note?: string;
  readonly versionReference: string;
  readonly withdrawnAt: Date;
}

export interface QrSourceRepository {
  appendQrSourceAudit(input: SurveyAuditInput): Promise<void>;
  bindSource(input: BindQrSourcePersistenceInput): Promise<QrSourceMutationResult>;
  bulkCreateRooms(input: BulkRoomCommandInput): Promise<QrSourceMutationResult>;
  bulkProvisionRoomQr(input: BulkQrCommandInput): Promise<QrSourceMutationResult>;
  bindBulkRoomSurvey(input: BulkRoomSurveyBindingCommandInput): Promise<QrSourceMutationResult>;
  previewBulkRooms(
    floorReference: string,
    displayCodes: readonly string[],
  ): Promise<BulkRoomPreview | undefined>;
  previewBulkRoomQr(
    roomReferences: readonly string[],
    surveyVersionReference?: string,
  ): Promise<BulkQrPreview>;
  previewBulkRoomSurveyBinding(
    roomReferences: readonly string[],
    surveyVersionReference: string,
  ): Promise<BulkRoomSurveyBindingPreview>;
  createSource(input: CreateQrSourcePersistenceInput): Promise<QrSourceMutationResult>;
  findBindingHistory(reference: string): Promise<readonly QrSourceBindingContract[] | undefined>;
  findPublicManifest(
    publicReference: string,
    locale: Locale,
  ): Promise<PublicSurveyManifest | undefined>;
  findPublicRoomLanding(
    publicReference: string,
    locale: Locale,
  ): Promise<PublicRoomLandingDescriptor | undefined>;
  findSource(reference: string): Promise<QrSourceDetailContract | undefined>;
  listSources(query: QrSourcePageQuery): Promise<QrSourcePageContract>;
  listGovernedContexts(locale: Locale): Promise<readonly GovernedDistributionContextContract[]>;
  listAllGovernedContexts(locale: Locale): Promise<readonly GovernedDistributionContextContract[]>;
  placeSource(input: PlaceQrSourcePersistenceInput): Promise<QrSourceMutationResult>;
  removeSources(input: RemoveQrSourcesPersistenceInput): Promise<QrSourceMutationResult>;
  createGovernedContext(
    input: ManageDistributionContextPersistenceInput,
  ): Promise<QrSourceMutationResult>;
  updateGovernedContext(
    input: ManageDistributionContextPersistenceInput,
  ): Promise<QrSourceMutationResult>;
  findCurrentRoomOwner(
    reference: string,
    locale: Locale,
  ): Promise<RoomOwnershipContract | undefined>;
  assignRoomOwner(input: MutateRoomOwnershipPersistenceInput): Promise<QrSourceMutationResult>;
  endRoomOwner(input: MutateRoomOwnershipPersistenceInput): Promise<QrSourceMutationResult>;
  rotatePublicReference(
    input: RotateQrSourceReferencePersistenceInput,
  ): Promise<QrSourceMutationResult>;
  transitionSource(input: TransitionQrSourcePersistenceInput): Promise<QrSourceMutationResult>;
  withdrawSurveyVersion(
    input: WithdrawSurveyVersionPersistenceInput,
  ): Promise<QrSourceMutationResult>;
}
