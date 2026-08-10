import { createHash } from 'node:crypto';

import type {
  Locale,
  SurveyQuestionContract,
  SurveyReadinessIssue,
  SurveyReadinessResult,
  SurveyVersionContract,
} from '@medar/types';

export const requiredSurveyLocales = ['tr', 'ar', 'en'] as const satisfies readonly Locale[];
export const governedRatingMinimum = 1;
export const governedRatingMaximum = 5;
export const governedLowRatingThreshold = 3;
export const governedRatingQuestionCount = 6;
const governedRatingValues: readonly number[] = [1, 2, 3, 4, 5];

const machineCodePattern = /^[a-z][a-z0-9_]{2,79}$/;
const containsUnsafeManagedContent = (value: string): boolean =>
  Array.from(value).some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return (
      character === '<' ||
      character === '>' ||
      codePoint === 127 ||
      (codePoint < 32 && ![9, 10, 13].includes(codePoint))
    );
  });

export class SurveyDomainError extends Error {
  public constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'SurveyDomainError';
  }
}

export const assertMachineCode = (code: string, field = 'machineCode'): void => {
  if (!machineCodePattern.test(code)) {
    throw new SurveyDomainError('INVALID_MACHINE_CODE', `${field} is not a safe stable code.`);
  }
};

export const assertManagedContent = (value: string, field: string): void => {
  if (value.trim().length === 0 || containsUnsafeManagedContent(value)) {
    throw new SurveyDomainError('INVALID_MANAGED_CONTENT', `${field} contains invalid content.`);
  }
};

export const assertDraft = (draft: SurveyVersionContract): void => {
  if (draft.status !== 'DRAFT') {
    throw new SurveyDomainError('IMMUTABLE_PUBLISHED_VERSION', 'Only a draft can be changed.');
  }
};

const addMissingTranslations = (
  issues: SurveyReadinessIssue[],
  question: SurveyQuestionContract,
): void => {
  for (const locale of requiredSurveyLocales) {
    const translation = question.translations.find((item) => item.locale === locale);
    if (translation === undefined || translation.text.trim().length === 0) {
      issues.push({ code: 'MISSING_QUESTION_TRANSLATION', locale, questionCode: question.code });
    }
  }
};

const addRatingIssues = (
  issues: SurveyReadinessIssue[],
  question: SurveyQuestionContract,
): void => {
  const configuration = question.ratingConfiguration;
  if (
    configuration?.minimum !== governedRatingMinimum ||
    configuration.maximum !== governedRatingMaximum
  ) {
    issues.push({ code: 'INVALID_RATING_RANGE', questionCode: question.code });
    return;
  }
  for (const locale of requiredSurveyLocales) {
    for (const value of governedRatingValues) {
      const matches = configuration.labels.filter(
        (label) =>
          label.locale === locale && label.value === value && label.label.trim().length > 0,
      );
      if (matches.length !== 1) {
        issues.push({ code: 'MISSING_RATING_LABEL', locale, questionCode: question.code });
      }
    }
  }
};

const addChoiceIssues = (
  issues: SurveyReadinessIssue[],
  question: SurveyQuestionContract,
): void => {
  for (const option of question.options) {
    for (const locale of requiredSurveyLocales) {
      if (!option.translations.some((translation) => translation.locale === locale)) {
        issues.push({ code: 'MISSING_OPTION_TRANSLATION', locale, questionCode: question.code });
      }
    }
  }
};

export const validateSurveyDraft = (draft: SurveyVersionContract): SurveyReadinessResult => {
  const issues: SurveyReadinessIssue[] = [];
  if (draft.status !== 'DRAFT') issues.push({ code: 'DRAFT_ALREADY_PUBLISHED' });
  if (draft.questions.length === 0) issues.push({ code: 'NO_QUESTIONS' });

  for (const locale of requiredSurveyLocales) {
    const translation = draft.translations.find((item) => item.locale === locale);
    if (translation === undefined) {
      issues.push({ code: 'MISSING_SURVEY_TRANSLATION', locale });
      issues.push({ code: 'MISSING_REQUIRED_LOCALE', locale });
    }
  }

  const codes = new Set<string>();
  const orders = new Set<number>();
  const sortedOrders = draft.questions
    .map((question) => question.displayOrder)
    .sort((a, b) => a - b);
  draft.questions.forEach((question, index) => {
    if (codes.has(question.code)) {
      issues.push({ code: 'DUPLICATE_QUESTION_CODE', questionCode: question.code });
    }
    codes.add(question.code);
    if (orders.has(question.displayOrder) || sortedOrders[index] !== index + 1) {
      issues.push({ code: 'INVALID_QUESTION_ORDER', questionCode: question.code });
    }
    orders.add(question.displayOrder);
    addMissingTranslations(issues, question);
    if (question.type === 'RATING') addRatingIssues(issues, question);
    else if (question.type === 'SINGLE_CHOICE') addChoiceIssues(issues, question);
  });

  const ratingCount = draft.questions.filter((question) => question.type === 'RATING').length;
  const singleChoiceCount = draft.questions.filter(
    (question) => question.type === 'SINGLE_CHOICE',
  ).length;
  const freeTextCount = draft.questions.filter((question) => question.type === 'FREE_TEXT').length;
  if (ratingCount !== governedRatingQuestionCount || singleChoiceCount !== 1 || freeTextCount !== 1)
    issues.push({ code: 'QUESTION_COUNT_VIOLATION' });

  const structuredReason = draft.questions.find(
    (question) => question.reference === draft.conditionalPolicy?.structuredReasonQuestionReference,
  );
  if (structuredReason?.type !== 'SINGLE_CHOICE') {
    issues.push({ code: 'MISSING_STRUCTURED_REASON_QUESTION' });
  } else {
    if (!structuredReason.options.some((option) => option.isOther)) {
      issues.push({ code: 'MISSING_OTHER_OPTION', questionCode: structuredReason.code });
    }
  }

  const policy = draft.conditionalPolicy;
  if (policy === undefined) {
    issues.push({ code: 'MISSING_DESIGNATED_COMMENT_QUESTION' });
  } else {
    if (policy.threshold !== governedLowRatingThreshold) {
      issues.push({ code: 'INVALID_CONDITIONAL_THRESHOLD' });
    }
    const target = draft.questions.find(
      (question) => question.reference === policy.targetQuestionReference,
    );
    if (target === undefined) issues.push({ code: 'MISSING_DESIGNATED_COMMENT_QUESTION' });
    else if (target.type !== 'FREE_TEXT') {
      issues.push({ code: 'INVALID_TARGET_QUESTION_TYPE', questionCode: target.code });
    }
  }

  return { issues, ready: issues.length === 0 };
};

const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([key]) =>
            !['contentHash', 'createdAt', 'publishedAt', 'updatedAt', 'version'].includes(key),
        )
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, canonicalize(nested)]),
    );
  }
  return value;
};

export const surveyContentHash = (draft: SurveyVersionContract): string =>
  createHash('sha256')
    .update(JSON.stringify(canonicalize(draft)))
    .digest('hex');

export const nextQuestionOrder = (questions: readonly SurveyQuestionContract[]): number =>
  questions.length + 1;
