'use client';

import type {
  GovernedDistributionContextContract,
  PublicSurveyManifest,
  QrBindingReason,
  QrDistributionContext,
  QrLifecycleReason,
  QrSourceBindingContract,
  QrSourceDetailContract,
  QrSourcePageContract,
  QrSourceSummaryContract,
  RoomOwnershipContract,
  SurveyCategory,
  SurveyPurpose,
  SurveyDetailContract,
  SurveyPageContract,
  SurveyQuestionContract,
  SurveyQuestionType,
  SurveyReadinessResult,
  SurveySummaryContract,
  SurveyTranslationContract,
  SurveyVersionContract,
} from '@medar/types';

export type SurveyApiErrorKind =
  | 'authentication'
  | 'context-cycle'
  | 'context-descendants'
  | 'context-identity'
  | 'context-parent'
  | 'context-parent-inactive'
  | 'context-ownership'
  | 'csrf'
  | 'denied'
  | 'duplicate'
  | 'invalid'
  | 'network'
  | 'not-found'
  | 'room-qr-exists'
  | 'server'
  | 'stale'
  | 'step-up';

export class SurveyApiError extends Error {
  public constructor(
    public readonly kind: SurveyApiErrorKind,
    public readonly status?: number,
  ) {
    super(kind);
    this.name = 'SurveyApiError';
  }
}

type Json = Record<string, unknown>;
const object = (value: unknown): Json => {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new SurveyApiError('server');
  return value as Json;
};
const string = (value: unknown): string => {
  if (typeof value !== 'string') throw new SurveyApiError('server');
  return value;
};
const number = (value: unknown): number => {
  if (!Number.isSafeInteger(value)) throw new SurveyApiError('server');
  return value as number;
};
const bool = (value: unknown): boolean => {
  if (typeof value !== 'boolean') throw new SurveyApiError('server');
  return value;
};
const date = (value: unknown): Date => {
  const parsed = new Date(string(value));
  if (Number.isNaN(parsed.valueOf())) throw new SurveyApiError('server');
  return parsed;
};
const optionalDate = (value: unknown): Date | undefined =>
  value === undefined || value === null ? undefined : date(value);
const optionalString = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : string(value);
const array = <T>(value: unknown, parser: (item: unknown) => T): readonly T[] => {
  if (!Array.isArray(value)) throw new SurveyApiError('server');
  return value.map(parser);
};
const choice = <T extends string>(value: unknown, allowed: readonly T[]): T => {
  const parsed = string(value);
  const result = allowed.find((item) => item === parsed);
  if (result === undefined) throw new SurveyApiError('server');
  return result;
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const reference = (value: unknown): string => {
  const parsed = string(value);
  if (!uuid.test(parsed)) throw new SurveyApiError('server');
  return parsed;
};

const locales = ['tr', 'ar', 'en'] as const;
const categories = ['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'] as const;
const questionTypes = ['RATING', 'FREE_TEXT', 'SINGLE_CHOICE'] as const;
export type CanonicalQrSourceDetail = QrSourceDetailContract & { readonly canonicalUrl: string };

const parseTranslation = (value: unknown): SurveyTranslationContract => {
  const row = object(value);
  return {
    ...(optionalString(row['completionInstructions']) === undefined
      ? {}
      : { completionInstructions: optionalString(row['completionInstructions']) }),
    ...(optionalString(row['description']) === undefined
      ? {}
      : { description: optionalString(row['description']) }),
    ...(optionalString(row['introductoryText']) === undefined
      ? {}
      : { introductoryText: optionalString(row['introductoryText']) }),
    locale: choice(row['locale'], locales),
    lowRatingValidationMessage: string(row['lowRatingValidationMessage']),
    thankYouMessage: string(row['thankYouMessage']),
    title: string(row['title']),
  } as SurveyTranslationContract;
};

const parseQuestion = (value: unknown): SurveyQuestionContract => {
  const row = object(value);
  const rating =
    row['ratingConfiguration'] === undefined ? undefined : object(row['ratingConfiguration']);
  return {
    code: string(row['code']),
    displayOrder: number(row['displayOrder']),
    options: array(row['options'], (item) => {
      const option = object(item);
      return {
        code: string(option['code']),
        displayOrder: number(option['displayOrder']),
        isOther: bool(option['isOther']),
        reference: reference(option['reference']),
        translations: array(option['translations'], (entry) => {
          const translation = object(entry);
          return {
            label: string(translation['label']),
            locale: choice(translation['locale'], locales),
          };
        }),
      };
    }),
    ...(rating === undefined
      ? {}
      : {
          ratingConfiguration: {
            labels: [
              ...array(rating['labels'], (entry) => {
                const label = object(entry);
                return {
                  label: string(label['label']),
                  locale: choice(label['locale'], locales),
                  value: number(label['value']),
                };
              }),
            ].sort((left, right) =>
              left.locale === right.locale
                ? left.value - right.value
                : locales.indexOf(left.locale) - locales.indexOf(right.locale),
            ),
            maximum: number(rating['maximum']),
            minimum: number(rating['minimum']),
          },
        }),
    reference: reference(row['reference']),
    required: bool(row['required']),
    translations: array(row['translations'], (entry) => {
      const translation = object(entry);
      return {
        ...(optionalString(translation['helpText']) === undefined
          ? {}
          : { helpText: optionalString(translation['helpText']) }),
        locale: choice(translation['locale'], locales),
        text: string(translation['text']),
      };
    }),
    type: choice(row['type'], questionTypes),
    version: number(row['version']),
  } as SurveyQuestionContract;
};

export const parseSurveyVersion = (value: unknown): SurveyVersionContract => {
  const row = object(value);
  const policy =
    row['conditionalPolicy'] === undefined ? undefined : object(row['conditionalPolicy']);
  return {
    ...(policy === undefined
      ? {}
      : {
          conditionalPolicy: {
            effect: 'REQUIRE_FREE_TEXT',
            maximumCharacters: 1000,
            minimumCharacters: 20,
            minimumWords: 4,
            operator: 'LESS_THAN_OR_EQUAL',
            ...(optionalString(policy['structuredReasonQuestionReference']) === undefined
              ? {}
              : {
                  structuredReasonQuestionReference: reference(
                    policy['structuredReasonQuestionReference'],
                  ),
                }),
            targetQuestionReference: reference(policy['targetQuestionReference']),
            threshold: number(policy['threshold']),
            triggerScope: 'ANY_RATING',
            version: number(policy['version']),
          },
        }),
    ...(optionalString(row['contentHash']) === undefined
      ? {}
      : { contentHash: optionalString(row['contentHash']) }),
    createdAt: date(row['createdAt']),
    ...(optionalDate(row['publishedAt']) === undefined
      ? {}
      : { publishedAt: optionalDate(row['publishedAt']) }),
    questions: array(row['questions'], parseQuestion),
    reference: reference(row['reference']),
    ...(optionalString(row['sourceVersionReference']) === undefined
      ? {}
      : { sourceVersionReference: reference(row['sourceVersionReference']) }),
    status: choice(row['status'], ['DRAFT', 'PUBLISHED', 'WITHDRAWN']),
    surveyReference: reference(row['surveyReference']),
    translations: array(row['translations'], parseTranslation),
    updatedAt: date(row['updatedAt']),
    version: number(row['version']),
    versionNumber: number(row['versionNumber']),
    ...(optionalDate(row['withdrawnAt']) === undefined
      ? {}
      : { withdrawnAt: optionalDate(row['withdrawnAt']) }),
  } as SurveyVersionContract;
};

const parseSurveySummary = (value: unknown): SurveySummaryContract => {
  const row = object(value);
  return {
    category: choice(row['category'], categories),
    createdAt: date(row['createdAt']),
    ...(optionalString(row['draftVersionReference']) === undefined
      ? {}
      : { draftVersionReference: reference(row['draftVersionReference']) }),
    ...(optionalString(row['latestPublishedVersionReference']) === undefined
      ? {}
      : { latestPublishedVersionReference: reference(row['latestPublishedVersionReference']) }),
    machineCode: string(row['machineCode']),
    purpose: choice(row['purpose'], ['GENERAL', 'ROOM_EXPERIENCE']),
    reference: reference(row['reference']),
    status: choice(row['status'], ['ACTIVE', 'ARCHIVED']),
    updatedAt: date(row['updatedAt']),
    version: number(row['version']),
  };
};

const errorKind = (status: number, code?: string): SurveyApiErrorKind => {
  if (status === 401) return 'authentication';
  if (code === 'CONTEXT_HIERARCHY_CYCLE') return 'context-cycle';
  if (code === 'CONTEXT_HAS_ACTIVE_DESCENDANTS' || code === 'CONTEXT_HAS_ACTIVE_QR')
    return 'context-descendants';
  if (code === 'CONTEXT_IDENTITY_IMMUTABLE') return 'context-identity';
  if (code === 'CONTEXT_PARENT_INACTIVE') return 'context-parent-inactive';
  if (
    code === 'ROOM_HAS_ACTIVE_OWNERSHIP' ||
    code === 'ROOM_OWNER_REQUIRED' ||
    code === 'ROOM_OWNER_INACTIVE' ||
    code === 'ROOM_OWNERSHIP_OVERLAP' ||
    code === 'ROOM_OWNERSHIP_NOT_FOUND' ||
    code === 'INVALID_ROOM_OWNER_TYPE' ||
    code === 'OWNERSHIP_SUBJECT_NOT_ROOM'
  )
    return 'context-ownership';
  if (code === 'INVALID_CONTEXT_PARENT_TYPE' || code === 'CONTEXT_UNAVAILABLE')
    return 'context-parent';
  if (code === 'SURVEY_MACHINE_CODE_CONFLICT') return 'duplicate';
  if (code === 'ROOM_QR_ALREADY_EXISTS') return 'room-qr-exists';
  if (code === 'STEP_UP_AUTHENTICATION_REQUIRED' || code === 'STEP_UP_REQUIRED') return 'step-up';
  if (code === 'CSRF_INVALID' || code === 'CSRF_REQUIRED') return 'csrf';
  if (status === 403) return 'denied';
  if (status === 404) return 'not-found';
  if (status === 409 || status === 412) return 'stale';
  if (status === 400) return 'invalid';
  return 'server';
};

export class SurveyAdministrationApi {
  public constructor(private readonly baseUrl: string) {}

  private async request<T>(
    path: string,
    parser: (value: unknown) => T,
    init?: RequestInit,
  ): Promise<T> {
    const unsafe = init?.method !== undefined && !['GET', 'HEAD'].includes(init.method);
    try {
      const headers = new Headers(init?.headers);
      if (unsafe) {
        const csrf = await this.request('/api/v1/auth/csrf', (value) =>
          string(object(value)['csrfToken']),
        );
        headers.set('content-type', 'application/json');
        headers.set('x-csrf-token', csrf);
      }
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        cache: 'no-store',
        credentials: 'include',
        headers,
      });
      const payload: unknown =
        response.status === 204 ? undefined : await response.json().catch(() => undefined);
      if (!response.ok) {
        const envelope = payload === undefined ? undefined : object(payload);
        const error = envelope?.['error'] === undefined ? undefined : object(envelope['error']);
        throw new SurveyApiError(
          errorKind(response.status, error === undefined ? undefined : string(error['code'])),
          response.status,
        );
      }
      return parser(payload === undefined ? undefined : object(payload)['data']);
    } catch (caught: unknown) {
      if (
        caught instanceof SurveyApiError ||
        (caught instanceof DOMException && caught.name === 'AbortError')
      )
        throw caught;
      throw new SurveyApiError('network');
    }
  }

  public surveys(query = ''): Promise<SurveyPageContract> {
    return this.request(`/api/v1/admin/surveys${query}`, (value) => {
      const row = object(value);
      return {
        items: array(row['items'], parseSurveySummary),
        ...(optionalString(row['nextCursor']) === undefined
          ? {}
          : { nextCursor: reference(row['nextCursor']) }),
      };
    });
  }
  public survey(surveyReference: string): Promise<SurveyDetailContract> {
    return this.request(
      `/api/v1/admin/surveys/${encodeURIComponent(reference(surveyReference))}`,
      (value) => {
        const row = object(value);
        return {
          ...parseSurveySummary(row),
          versions: array(row['versions'], (entry) => {
            const version = object(entry);
            return {
              createdAt: date(version['createdAt']),
              ...(optionalDate(version['publishedAt']) === undefined
                ? {}
                : { publishedAt: optionalDate(version['publishedAt']) }),
              reference: reference(version['reference']),
              status: choice(version['status'], ['DRAFT', 'PUBLISHED', 'WITHDRAWN']),
              updatedAt: date(version['updatedAt']),
              version: number(version['version']),
              versionNumber: number(version['versionNumber']),
            } as SurveyDetailContract['versions'][number];
          }),
        };
      },
    );
  }
  public version(versionReference: string): Promise<SurveyVersionContract> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}`,
      parseSurveyVersion,
    );
  }
  public readiness(versionReference: string): Promise<SurveyReadinessResult> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/validate`,
      (value) => {
        const row = object(value);
        return {
          ready: bool(row['ready']),
          issues: array(row['issues'], (entry) => {
            const issue = object(entry);
            return {
              code: string(issue['code']) as SurveyReadinessResult['issues'][number]['code'],
              ...(optionalString(issue['locale']) === undefined
                ? {}
                : { locale: choice(issue['locale'], locales) }),
              ...(optionalString(issue['questionCode']) === undefined
                ? {}
                : { questionCode: string(issue['questionCode']) }),
            };
          }),
        };
      },
    );
  }
  public createSurvey(
    machineCode: string,
    category: SurveyCategory,
    purpose: SurveyPurpose = 'GENERAL',
  ): Promise<{ readonly draftReference: string; readonly reference: string }> {
    return this.request(
      '/api/v1/admin/surveys',
      (value) => {
        const row = object(value);
        return {
          draftReference: reference(row['draftReference']),
          reference: reference(row['reference']),
        };
      },
      {
        method: 'POST',
        body: JSON.stringify({ category, machineCode, purpose }),
      },
    );
  }
  public createDraft(
    surveyReference: string,
    sourceVersionReference: string,
    expectedSurveyVersion: number,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/surveys/${encodeURIComponent(reference(surveyReference))}/versions`,
      (value) => value,
      {
        method: 'POST',
        body: JSON.stringify({ expectedSurveyVersion, sourceVersionReference }),
      },
    );
  }
  public updateTranslation(
    versionReference: string,
    locale: 'tr' | 'ar' | 'en',
    body: Omit<SurveyTranslationContract, 'locale'> & { expectedVersion: number },
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/translations/${locale}`,
      (value) => value,
      { method: 'PUT', body: JSON.stringify(body) },
    );
  }
  public addQuestion(
    versionReference: string,
    body: {
      readonly code: string;
      readonly expectedVersion: number;
      readonly options: readonly unknown[];
      readonly ratingConfiguration?: unknown;
      readonly required: boolean;
      readonly translations: readonly unknown[];
      readonly type: SurveyQuestionType;
    },
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/questions`,
      (value) => value,
      { method: 'POST', body: JSON.stringify(body) },
    );
  }
  public updateQuestion(
    versionReference: string,
    expectedVersion: number,
    question: SurveyQuestionContract,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/questions/${encodeURIComponent(reference(question.reference))}`,
      (value) => value,
      {
        method: 'PATCH',
        body: JSON.stringify({
          code: question.code,
          expectedQuestionVersion: question.version,
          expectedVersion,
          options: question.options.map(({ code, isOther, translations }) => ({
            code,
            isOther,
            translations,
          })),
          ...(question.ratingConfiguration === undefined
            ? {}
            : { ratingConfiguration: question.ratingConfiguration }),
          required: question.required,
          translations: question.translations,
          type: question.type,
        }),
      },
    );
  }
  public deleteQuestion(
    versionReference: string,
    questionReference: string,
    expectedVersion: number,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/questions/${encodeURIComponent(reference(questionReference))}`,
      (value) => value,
      { method: 'DELETE', body: JSON.stringify({ expectedVersion }) },
    );
  }
  public reorder(
    versionReference: string,
    questionReferences: readonly string[],
    expectedVersion: number,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/questions/reorder`,
      (value) => value,
      { method: 'POST', body: JSON.stringify({ expectedVersion, questionReferences }) },
    );
  }
  public updatePolicy(
    versionReference: string,
    targetQuestionReference: string,
    structuredReasonQuestionReference: string,
    expectedVersion: number,
  ): Promise<unknown> {
    const body = {
      effect: 'REQUIRE_FREE_TEXT',
      expectedVersion,
      maximumCharacters: 1000,
      minimumCharacters: 20,
      minimumWords: 4,
      operator: 'LESS_THAN_OR_EQUAL',
      structuredReasonQuestionReference: reference(structuredReasonQuestionReference),
      targetQuestionReference: reference(targetQuestionReference),
      threshold: 3,
      triggerScope: 'ANY_RATING',
    } as const;
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/conditional-comment-policy`,
      (value) => value,
      {
        method: 'PUT',
        body: JSON.stringify(body),
      },
    );
  }
  public publish(versionReference: string, expectedVersion: number): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/publish`,
      (value) => value,
      { method: 'POST', body: JSON.stringify({ expectedVersion }) },
    );
  }
  public archiveSurvey(surveyReference: string, expectedVersion: number): Promise<unknown> {
    return this.request(
      `/api/v1/admin/surveys/${encodeURIComponent(reference(surveyReference))}/archive`,
      (value) => value,
      { method: 'POST', body: JSON.stringify({ expectedVersion }) },
    );
  }
  public correctSurveyPurpose(
    surveyReference: string,
    expectedVersion: number,
    purpose: 'GENERAL' | 'ROOM_EXPERIENCE',
    reason: string,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/surveys/${encodeURIComponent(reference(surveyReference))}/purpose`,
      (value) => value,
      {
        method: 'PATCH',
        body: JSON.stringify({ expectedVersion, purpose, reason }),
      },
    );
  }
  public removeSurvey(surveyReference: string, expectedVersion: number): Promise<unknown> {
    return this.request(
      `/api/v1/admin/surveys/${encodeURIComponent(reference(surveyReference))}`,
      (value) => value,
      { body: JSON.stringify({ expectedVersion }), method: 'DELETE' },
    );
  }
  public withdraw(versionReference: string, expectedVersion: number): Promise<unknown> {
    return this.request(
      `/api/v1/admin/survey-versions/${encodeURIComponent(reference(versionReference))}/withdraw`,
      (value) => value,
      { method: 'POST', body: JSON.stringify({ expectedVersion }) },
    );
  }

  public qrSources(query = ''): Promise<QrSourcePageContract> {
    return this.request(`/api/v1/admin/qr-sources${query}`, (value) => {
      const row = object(value);
      return {
        items: array(row['items'], parseQrSummary),
        ...(optionalString(row['nextCursor']) === undefined
          ? {}
          : { nextCursor: reference(row['nextCursor']) }),
      };
    });
  }
  public governedContexts(
    locale: 'tr' | 'ar' | 'en',
  ): Promise<readonly GovernedDistributionContextContract[]> {
    return this.request(`/api/v1/admin/distribution-contexts?locale=${locale}`, (value) =>
      array(value, (entry) => {
        const row = object(entry);
        return {
          active: row['active'] === true,
          code: string(row['code']),
          ...(optionalString(row['departmentReference']) === undefined
            ? {}
            : { departmentReference: reference(row['departmentReference']) }),
          ...(optionalString(row['displayCode']) === undefined
            ? {}
            : { displayCode: string(row['displayCode']) }),
          label: string(row['label']),
          ...(row['legacyHierarchy'] === true ? { legacyHierarchy: true } : {}),
          nameAr: string(row['nameAr']),
          nameEn: string(row['nameEn']),
          nameTr: string(row['nameTr']),
          path: string(row['path']),
          ...(optionalString(row['parentReference']) === undefined
            ? {}
            : { parentReference: reference(row['parentReference']) }),
          ...(optionalString(row['qrSourceReference']) === undefined
            ? {}
            : { qrSourceReference: reference(row['qrSourceReference']) }),
          ...(row['qrStatus'] === undefined
            ? {}
            : {
                qrStatus: choice(row['qrStatus'], ['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED']),
              }),
          reference: reference(row['reference']),
          type: choice(row['type'], [
            'HOSPITAL',
            'BUILDING',
            'DEPARTMENT',
            'CLINIC',
            'FLOOR',
            'ROOM',
            'SERVICE_POINT',
            'UNIT',
            'LOCATION',
          ]),
          version: number(row['version']),
        };
      }),
    );
  }
  public organizationContexts(
    locale: 'tr' | 'ar' | 'en',
  ): Promise<readonly GovernedDistributionContextContract[]> {
    return this.request(`/api/v1/admin/organization-contexts?locale=${locale}`, (value) =>
      array(value, (entry) => {
        const row = object(entry);
        return {
          active: row['active'] === true,
          code: string(row['code']),
          ...(optionalString(row['departmentReference']) === undefined
            ? {}
            : { departmentReference: reference(row['departmentReference']) }),
          ...(optionalString(row['displayCode']) === undefined
            ? {}
            : { displayCode: string(row['displayCode']) }),
          label: string(row['label']),
          ...(row['legacyHierarchy'] === true ? { legacyHierarchy: true } : {}),
          nameAr: string(row['nameAr']),
          nameEn: string(row['nameEn']),
          nameTr: string(row['nameTr']),
          path: string(row['path']),
          ...(optionalString(row['parentReference']) === undefined
            ? {}
            : { parentReference: reference(row['parentReference']) }),
          ...(optionalString(row['qrSourceReference']) === undefined
            ? {}
            : { qrSourceReference: reference(row['qrSourceReference']) }),
          ...(row['qrStatus'] === undefined
            ? {}
            : {
                qrStatus: choice(row['qrStatus'], ['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED']),
              }),
          reference: reference(row['reference']),
          type: choice(row['type'], [
            'HOSPITAL',
            'BUILDING',
            'DEPARTMENT',
            'CLINIC',
            'FLOOR',
            'ROOM',
            'SERVICE_POINT',
            'UNIT',
            'LOCATION',
          ]),
          version: number(row['version']),
        };
      }),
    );
  }
  public saveOrganizationContext(
    body: Record<string, unknown>,
    contextReference?: string,
  ): Promise<unknown> {
    return this.request(
      contextReference === undefined
        ? '/api/v1/admin/organization-contexts'
        : `/api/v1/admin/organization-contexts/${encodeURIComponent(reference(contextReference))}`,
      (value) => value,
      { body: JSON.stringify(body), method: contextReference === undefined ? 'POST' : 'PUT' },
    );
  }
  public bulkRooms(body: Readonly<Record<string, unknown>>, preview: boolean): Promise<unknown> {
    return this.request(
      `/api/v1/admin/organization-contexts/rooms/${preview ? 'bulk-preview' : 'bulk'}`,
      (value) => value,
      { body: JSON.stringify(body), method: 'POST' },
    );
  }
  public bulkRoomQr(body: Readonly<Record<string, unknown>>, preview: boolean): Promise<unknown> {
    return this.request(
      `/api/v1/admin/qr-sources/${preview ? 'room-bulk-preview' : 'room-bulk'}`,
      (value) => value,
      { body: JSON.stringify(body), method: 'POST' },
    );
  }
  public bulkRoomSurveyBinding(
    body: Readonly<Record<string, unknown>>,
    preview: boolean,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/qr-sources/room-survey-binding${preview ? '-preview' : ''}`,
      (value) => value,
      { body: JSON.stringify(body), method: 'POST' },
    );
  }
  public currentRoomOwner(
    contextReference: string,
    locale: 'tr' | 'ar' | 'en',
  ): Promise<RoomOwnershipContract | null> {
    return this.request(
      `/api/v1/admin/organization-contexts/${encodeURIComponent(reference(contextReference))}/ownership?locale=${locale}`,
      (value) => {
        if (value === null) return null;
        const row = object(value);
        const owner = object(row['owner']);
        return {
          assignmentReference: reference(row['assignmentReference']),
          effectiveFrom: new Date(string(row['effectiveFrom'])),
          ...(row['effectiveTo'] === undefined
            ? {}
            : { effectiveTo: new Date(string(row['effectiveTo'])) }),
          owner: {
            label: string(owner['label']),
            reference: reference(owner['reference']),
            type: choice(owner['type'], ['DEPARTMENT', 'CLINIC', 'UNIT']),
          },
          version: number(row['version']),
        };
      },
    );
  }
  public assignRoomOwner(
    contextReference: string,
    body: Readonly<Record<string, unknown>>,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/organization-contexts/${encodeURIComponent(reference(contextReference))}/ownership`,
      (value) => value,
      { body: JSON.stringify(body), method: 'POST' },
    );
  }
  public endRoomOwner(
    contextReference: string,
    body: Readonly<Record<string, unknown>>,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/organization-contexts/${encodeURIComponent(reference(contextReference))}/ownership/end`,
      (value) => value,
      { body: JSON.stringify(body), method: 'POST' },
    );
  }
  public qrSource(sourceReference: string): Promise<CanonicalQrSourceDetail> {
    return this.request(
      `/api/v1/admin/qr-sources/${encodeURIComponent(reference(sourceReference))}`,
      parseQrDetail,
    );
  }
  public qrBindings(sourceReference: string): Promise<readonly QrSourceBindingContract[]> {
    return this.request(
      `/api/v1/admin/qr-sources/${encodeURIComponent(reference(sourceReference))}/bindings`,
      (value) => array(value, parseBinding),
    );
  }
  public createQr(machineCode: string): Promise<{
    readonly canonicalUrl: string;
    readonly publicReference: string;
    readonly reference: string;
    readonly status: 'INACTIVE';
  }> {
    return this.request(
      '/api/v1/admin/qr-sources',
      (value) => {
        const row = object(value);
        return {
          canonicalUrl: string(row['canonicalUrl']),
          publicReference: string(row['publicReference']),
          reference: reference(row['reference']),
          status: choice(row['status'], ['INACTIVE']),
        };
      },
      {
        method: 'POST',
        body: JSON.stringify({ machineCode }),
      },
    );
  }
  public removeQrSources(
    sources: readonly { readonly expectedVersion: number; readonly reference: string }[],
  ): Promise<unknown> {
    return this.request('/api/v1/admin/qr-sources/bulk-remove', (value) => value, {
      body: JSON.stringify({ sources }),
      method: 'POST',
    });
  }
  public bind(
    sourceReference: string,
    surveyVersionReference: string,
    context: QrDistributionContext,
    reason: QrBindingReason,
    expectedVersion: number,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/qr-sources/${encodeURIComponent(reference(sourceReference))}/bindings`,
      (value) => value,
      {
        method: 'POST',
        body: JSON.stringify({ context, expectedVersion, reason, surveyVersionReference }),
      },
    );
  }
  public transition(
    sourceReference: string,
    action: 'activate' | 'suspend' | 'reactivate' | 'retire',
    reason: QrLifecycleReason,
    expectedVersion: number,
  ): Promise<unknown> {
    return this.request(
      `/api/v1/admin/qr-sources/${encodeURIComponent(reference(sourceReference))}/${action}`,
      (value) => value,
      { method: 'POST', body: JSON.stringify({ expectedVersion, reason }) },
    );
  }
  public rotate(
    sourceReference: string,
    expectedVersion: number,
  ): Promise<{ readonly publicReference: string }> {
    return this.request(
      `/api/v1/admin/qr-sources/${encodeURIComponent(reference(sourceReference))}/rotate-public-reference`,
      (value) => {
        const row = object(value);
        return { publicReference: string(row['publicReference']) };
      },
      { method: 'POST', body: JSON.stringify({ expectedVersion }) },
    );
  }
  public artifactUrl(sourceReference: string, format: 'svg' | 'png'): string {
    return `${this.baseUrl}/api/v1/admin/qr-sources/${encodeURIComponent(reference(sourceReference))}/qr.${format}?size=512&margin=4`;
  }

  public async artifact(sourceReference: string, format: 'svg' | 'png'): Promise<Blob> {
    const response = await fetch(this.artifactUrl(sourceReference, format), {
      cache: 'no-store',
      credentials: 'include',
    });
    const expectedType = format === 'svg' ? 'image/svg+xml' : 'image/png';
    if (!response.ok) throw new SurveyApiError(errorKind(response.status), response.status);
    if (response.headers.get('content-type')?.split(';')[0]?.trim() !== expectedType)
      throw new SurveyApiError('server', response.status);
    return response.blob();
  }
}

const parseBinding = (value: unknown): QrSourceBindingContract => {
  const row = object(value);
  const context = object(row['context']);
  return {
    context: {
      ...(optionalString(context['contextReference']) === undefined
        ? {}
        : { contextReference: reference(context['contextReference']) }),
      ...(optionalString(context['departmentReference']) === undefined
        ? {}
        : { departmentReference: reference(context['departmentReference']) }),
      ...(optionalString(context['floorReference']) === undefined
        ? {}
        : { floorReference: reference(context['floorReference']) }),
      ...(optionalString(context['locationReference']) === undefined
        ? {}
        : { locationReference: reference(context['locationReference']) }),
      ...(optionalString(context['unitReference']) === undefined
        ? {}
        : { unitReference: reference(context['unitReference']) }),
    },
    effectiveFrom: date(row['effectiveFrom']),
    ...(optionalDate(row['endedAt']) === undefined
      ? {}
      : { endedAt: optionalDate(row['endedAt']) }),
    reason: choice(row['reason'], [
      'INITIAL_ASSIGNMENT',
      'SURVEY_VERSION_CHANGE',
      'CONTEXT_CHANGE',
      'CORRECTION',
    ]),
    surveyVersionReference: reference(row['surveyVersionReference']),
  } as QrSourceBindingContract;
};
const parseQrSummary = (value: unknown): QrSourceSummaryContract => {
  const row = object(value);
  return {
    createdAt: date(row['createdAt']),
    machineCode: string(row['machineCode']),
    publicReference: string(row['publicReference']),
    reference: reference(row['reference']),
    status: choice(row['status'], ['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED']),
    updatedAt: date(row['updatedAt']),
    version: number(row['version']),
    ...(row['currentBinding'] === undefined || row['currentBinding'] === null
      ? {}
      : { currentBinding: parseBinding(row['currentBinding']) }),
    ...(row['currentPlacement'] === undefined || row['currentPlacement'] === null
      ? {}
      : (() => {
          const placement = object(row['currentPlacement']);
          return {
            currentPlacement: {
              contextReference: reference(placement['contextReference']),
              contextType: choice(placement['contextType'], [
                'HOSPITAL',
                'BUILDING',
                'DEPARTMENT',
                'CLINIC',
                'FLOOR',
                'ROOM',
                'SERVICE_POINT',
                'UNIT',
                'LOCATION',
              ]),
            },
          };
        })()),
  };
};
const parseQrDetail = (value: unknown): CanonicalQrSourceDetail => {
  const row = object(value);
  return {
    ...parseQrSummary(row),
    canonicalUrl: string(row['canonicalUrl']),
    ...(optionalDate(row['activatedAt']) === undefined
      ? {}
      : { activatedAt: optionalDate(row['activatedAt']) }),
    ...(row['currentBinding'] === undefined || row['currentBinding'] === null
      ? {}
      : { currentBinding: parseBinding(row['currentBinding']) }),
    ...(optionalString(row['lifecycleReason']) === undefined
      ? {}
      : {
          lifecycleReason: choice(row['lifecycleReason'], [
            'ADMINISTRATIVE',
            'COMPROMISED',
            'SUSPICIOUS_MISUSE',
            'MATERIAL_CONTEXT_MOVE',
            'SURVEY_UNAVAILABLE',
          ]),
        }),
    ...(optionalDate(row['retiredAt']) === undefined
      ? {}
      : { retiredAt: optionalDate(row['retiredAt']) }),
    ...(optionalDate(row['suspendedAt']) === undefined
      ? {}
      : { suspendedAt: optionalDate(row['suspendedAt']) }),
  } as CanonicalQrSourceDetail;
};

export const resolvePublicSurvey = async (
  baseUrl: string,
  publicReference: string,
  locale: 'tr' | 'ar' | 'en',
): Promise<PublicSurveyManifest | undefined> => {
  const response = await fetch(
    `${baseUrl}/api/v1/public/survey-sources/${encodeURIComponent(publicReference)}?locale=${locale}`,
    { cache: 'no-store', credentials: 'omit' },
  );
  if (!response.ok) return undefined;
  const payload: unknown = await response.json();
  return object(payload)['data'] as PublicSurveyManifest;
};
