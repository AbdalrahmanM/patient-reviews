'use client';
import {
  caseStatuses,
  type CaseDetail,
  type CasePage,
  type CaseStatus,
  type EvaluationDetail,
  type EvaluationPhysicalContextNode,
  type EvaluationPage,
} from '@medar/types';

export type CaseApiErrorKind =
  'authentication' | 'denied' | 'invalid' | 'network' | 'not-found' | 'server' | 'stale';
export class CaseApiError extends Error {
  public constructor(public readonly kind: CaseApiErrorKind) {
    super(kind);
    this.name = 'CaseApiError';
  }
}
type Json = Record<string, unknown>;
const object = (value: unknown): Json => {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new CaseApiError('server');
  return value as Json;
};
const string = (value: unknown): string => {
  if (typeof value !== 'string') throw new CaseApiError('server');
  return value;
};
const number = (value: unknown): number => {
  if (!Number.isSafeInteger(value)) throw new CaseApiError('server');
  return value as number;
};
const date = (value: unknown): Date => {
  const result = new Date(string(value));
  if (Number.isNaN(result.valueOf())) throw new CaseApiError('server');
  return result;
};
const choice = <T extends string>(value: unknown, allowed: readonly T[]): T => {
  const result = allowed.find((item) => item === value);
  if (result === undefined) throw new CaseApiError('server');
  return result;
};
const reference = (value: unknown): string => {
  const result = string(value);
  if (!/^[0-9a-f-]{36}$/iu.test(result)) throw new CaseApiError('server');
  return result;
};
const optionalReference = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : reference(value);
const priorities = ['MEDIUM', 'HIGH', 'CRITICAL'] as const;
const categories = ['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'] as const;
const parseSummary = (value: unknown): CasePage['items'][number] => {
  const row = object(value);
  const rawScope = object(row['scope']);
  const scope = Object.fromEntries(
    ['departmentId', 'floorId', 'locationId', 'unitId'].flatMap((key) =>
      rawScope[key] === undefined ? [] : [[key, string(rawScope[key])]],
    ),
  );
  return {
    reference: reference(row['reference']),
    category: choice(row['category'], categories),
    priority: choice(row['priority'], priorities),
    status: choice(row['status'], caseStatuses),
    scope,
    createdAt: date(row['createdAt']),
    updatedAt: date(row['updatedAt']),
    version: number(row['version']),
  };
};
const errorKind = (status: number, code?: string): CaseApiErrorKind =>
  status === 401
    ? 'authentication'
    : status === 403
      ? 'denied'
      : status === 404
        ? 'not-found'
        : status === 409 || status === 412
          ? code === 'INVALID_CASE_TRANSITION'
            ? 'invalid'
            : 'stale'
          : status === 400
            ? 'invalid'
            : 'server';

export class CaseAdministrationApi {
  public constructor(private readonly baseUrl: string) {}
  private async request<T>(
    path: string,
    parser: (value: unknown) => T,
    init?: RequestInit,
  ): Promise<T> {
    try {
      const headers = new Headers(init?.headers);
      if (init?.method !== undefined && !['GET', 'HEAD'].includes(init.method)) {
        const token = await this.request('/api/v1/auth/csrf', (value) =>
          string(object(value)['csrfToken']),
        );
        headers.set('content-type', 'application/json');
        headers.set('x-csrf-token', token);
      }
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        cache: 'no-store',
        credentials: 'include',
        headers,
      });
      const payload: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        const envelope = payload === undefined ? undefined : object(payload);
        const error = envelope?.['error'] === undefined ? undefined : object(envelope['error']);
        throw new CaseApiError(
          errorKind(response.status, error === undefined ? undefined : string(error['code'])),
        );
      }
      return parser(object(payload)['data']);
    } catch (error: unknown) {
      if (error instanceof CaseApiError) throw error;
      throw new CaseApiError('network');
    }
  }
  public cases(query: string): Promise<CasePage> {
    return this.request(`/api/v1/cases${query}`, (value) => {
      const row = object(value);
      if (!Array.isArray(row['items'])) throw new CaseApiError('server');
      const nextCursor = optionalReference(row['nextCursor']);
      return {
        items: row['items'].map(parseSummary),
        ...(nextCursor === undefined ? {} : { nextCursor }),
      };
    });
  }
  public evaluations(query: string): Promise<EvaluationPage> {
    return this.request(`/api/v1/evaluations${query}`, (value) => {
      const row = object(value);
      if (!Array.isArray(row['items'])) throw new CaseApiError('server');
      return {
        items: row['items'].map(parseEvaluationSummary),
        ...(row['nextCursor'] == null ? {} : { nextCursor: reference(row['nextCursor']) }),
      };
    });
  }
  public historicalEvaluations(query: string): Promise<EvaluationPage> {
    return this.request(`/api/v1/historical-evaluations${query}`, (value) => {
      const row = object(value);
      if (!Array.isArray(row['items'])) throw new CaseApiError('server');
      return {
        items: row['items'].map(parseEvaluationSummary),
        ...(row['nextCursor'] == null ? {} : { nextCursor: reference(row['nextCursor']) }),
      };
    });
  }
  public evaluation(
    referenceValue: string,
    locale: string,
    historical = false,
  ): Promise<EvaluationDetail> {
    return this.request(
      `/api/v1/${historical ? 'historical-evaluations' : 'evaluations'}/${encodeURIComponent(reference(referenceValue))}?locale=${encodeURIComponent(locale)}`,
      (value) => {
        const row = object(value);
        const summary = parseEvaluationSummary(row);
        if (!Array.isArray(row['answers'])) throw new CaseApiError('server');
        return {
          ...summary,
          submittedLocale: choice(row['submittedLocale'], ['tr', 'ar', 'en']),
          answers: row['answers'].map((raw) => {
            const answer = object(raw);
            return {
              questionCode: string(answer['questionCode']),
              questionLabel: string(answer['questionLabel']),
              type: choice(answer['type'], ['RATING', 'FREE_TEXT', 'SINGLE_CHOICE']),
              ...(answer['ratingValue'] == null
                ? {}
                : { ratingValue: number(answer['ratingValue']) }),
              ...(answer['textValue'] == null ? {} : { textValue: string(answer['textValue']) }),
              ...(answer['optionCode'] == null ? {} : { optionCode: string(answer['optionCode']) }),
              ...(answer['optionLabel'] == null
                ? {}
                : { optionLabel: string(answer['optionLabel']) }),
            };
          }),
        };
      },
    );
  }
  public case(referenceValue: string): Promise<CaseDetail> {
    return this.request(
      `/api/v1/cases/${encodeURIComponent(reference(referenceValue))}`,
      (value) => {
        const row = object(value);
        const summary = parseSummary(row);
        if (!Array.isArray(row['triggerAnswers'])) throw new CaseApiError('server');
        return {
          ...summary,
          responseReference: reference(row['responseReference']),
          sourceSurveyRemoved: row['sourceSurveyRemoved'] === true,
          submittedLocale: choice(row['submittedLocale'], ['tr', 'ar', 'en']),
          triggerAnswers: row['triggerAnswers'].map((item) => {
            const answer = object(item);
            return {
              questionCode: string(answer['questionCode']),
              ratingValue: number(answer['ratingValue']),
            };
          }),
          openedAt: date(row['openedAt']),
          ...(row['acknowledgedAt'] == null ? {} : { acknowledgedAt: date(row['acknowledgedAt']) }),
          ...(row['resolvedAt'] == null ? {} : { resolvedAt: date(row['resolvedAt']) }),
          ...(row['closedAt'] == null ? {} : { closedAt: date(row['closedAt']) }),
        };
      },
    );
  }
  public transition(
    referenceValue: string,
    expectedVersion: number,
    targetStatus: CaseStatus,
    reason?: string,
  ): Promise<void> {
    return this.request(
      `/api/v1/cases/${encodeURIComponent(reference(referenceValue))}/status`,
      () => undefined,
      {
        method: 'PATCH',
        body: JSON.stringify({
          expectedVersion,
          targetStatus,
          ...(reason?.trim() ? { reason: reason.trim() } : {}),
        }),
      },
    );
  }
}

const parseEvaluationSummary = (value: unknown): EvaluationPage['items'][number] => {
  const row = object(value);
  const rawScope = object(row['scope']);
  const scope = Object.fromEntries(
    ['departmentId', 'floorId', 'locationId', 'unitId'].flatMap((key) =>
      rawScope[key] === undefined ? [] : [[key, string(rawScope[key])]],
    ),
  );
  const rawCase = row['followUpCase'] == null ? undefined : object(row['followUpCase']);
  const rawPhysical = row['physicalContext'] == null ? undefined : object(row['physicalContext']);
  const physicalNode = (
    key: 'hospital' | 'building' | 'floor' | 'room',
  ): EvaluationPhysicalContextNode | undefined => {
    if (rawPhysical?.[key] == null) return undefined;
    const node = object(rawPhysical[key]);
    return {
      reference: reference(node['reference']),
      label: string(node['label']),
      ...(node['displayCode'] == null ? {} : { displayCode: string(node['displayCode']) }),
    };
  };
  const hospital = physicalNode('hospital');
  const building = physicalNode('building');
  const floor = physicalNode('floor');
  const room = physicalNode('room');
  return {
    reference: reference(row['reference']),
    category: choice(row['category'], categories),
    classification: choice(row['classification'], ['NORMAL', 'LOW_SCORE']),
    receivedAt: date(row['receivedAt']),
    scope,
    surveyMachineCode: string(row['surveyMachineCode']),
    surveyTitle: string(row['surveyTitle']),
    surveyVersion: number(row['surveyVersion']),
    ...(rawPhysical === undefined
      ? {}
      : {
          physicalContext: {
            ...(hospital === undefined ? {} : { hospital }),
            ...(building === undefined ? {} : { building }),
            ...(floor === undefined ? {} : { floor }),
            ...(room === undefined ? {} : { room }),
          },
        }),
    ...(row['lowestRating'] == null ? {} : { lowestRating: number(row['lowestRating']) }),
    ...(rawCase === undefined
      ? {}
      : {
          followUpCase: {
            reference: reference(rawCase['reference']),
            priority: choice(rawCase['priority'], priorities),
            status: choice(rawCase['status'], caseStatuses),
            version: number(rawCase['version']),
          },
        }),
  };
};
