import { randomUUID } from 'node:crypto';

import type { SurveyVersionContract } from '@medar/types';
import { describe, expect, it } from 'vitest';

import {
  assertDraft,
  assertMachineCode,
  governedRatingMaximum,
  governedRatingMinimum,
  surveyContentHash,
  validateSurveyDraft,
} from './survey.domain';

const completeDraft = (): SurveyVersionContract => {
  const commentReference = randomUUID();
  const structuredReasonReference = randomUUID();
  const translations = ['tr', 'ar', 'en'].map((locale) => ({
    locale: locale as 'tr' | 'ar' | 'en',
    lowRatingValidationMessage: `validation-${locale}`,
    thankYouMessage: `thanks-${locale}`,
    title: `title-${locale}`,
  }));
  const questionTranslations = ['tr', 'ar', 'en'].map((locale) => ({
    locale: locale as 'tr' | 'ar' | 'en',
    text: `question-${locale}`,
  }));
  const ratings = Array.from({ length: 6 }, (_, index) => ({
    code: `rating_${String(index + 1)}`,
    displayOrder: index + 1,
    options: [],
    ratingConfiguration: {
      labels: ['tr', 'ar', 'en'].flatMap((locale) =>
        [1, 2, 3, 4, 5].map((value) => ({
          label: `${String(value)}-${locale}`,
          locale: locale as 'tr' | 'ar' | 'en',
          value,
        })),
      ),
      maximum: governedRatingMaximum,
      minimum: governedRatingMinimum,
    },
    reference: randomUUID(),
    required: true,
    translations: questionTranslations,
    type: 'RATING' as const,
    version: 1,
  }));
  return {
    conditionalPolicy: {
      effect: 'REQUIRE_FREE_TEXT',
      maximumCharacters: 1000,
      minimumCharacters: 20,
      minimumWords: 4,
      operator: 'LESS_THAN_OR_EQUAL',
      structuredReasonQuestionReference: structuredReasonReference,
      targetQuestionReference: commentReference,
      threshold: 3,
      triggerScope: 'ANY_RATING',
      version: 1,
    },
    createdAt: new Date('2026-08-04T00:00:00Z'),
    questions: [
      ...ratings,
      {
        code: 'dissatisfaction_reason',
        displayOrder: 7,
        options: [
          {
            code: 'other',
            displayOrder: 1,
            isOther: true,
            reference: randomUUID(),
            translations: ['tr', 'ar', 'en'].map((locale) => ({
              label: `other-${locale}`,
              locale: locale as 'tr' | 'ar' | 'en',
            })),
          },
        ],
        reference: structuredReasonReference,
        required: false,
        translations: questionTranslations,
        type: 'SINGLE_CHOICE',
        version: 1,
      },
      {
        code: 'low_rating_comment',
        displayOrder: 8,
        options: [],
        reference: commentReference,
        required: false,
        translations: questionTranslations,
        type: 'FREE_TEXT',
        version: 1,
      },
    ],
    reference: randomUUID(),
    status: 'DRAFT',
    surveyReference: randomUUID(),
    translations,
    updatedAt: new Date('2026-08-04T00:00:00Z'),
    version: 1,
    versionNumber: 1,
  };
};

describe('survey domain', () => {
  it('accepts language-independent machine codes and rejects tampering', () => {
    expect(() => {
      assertMachineCode('doctor_service');
    }).not.toThrow();
    expect(() => {
      assertMachineCode('<script>');
    }).toThrow(/safe stable code/u);
    expect(() => {
      assertMachineCode('Patient Name');
    }).toThrow(/safe stable code/u);
  });

  it('reports a complete governed draft as ready', () => {
    expect(validateSurveyDraft(completeDraft())).toEqual({ issues: [], ready: true });
  });

  it('requires exactly six ratings, one structured choice, and one comment question', () => {
    const draft = completeDraft();
    const comment = draft.questions.find((question) => question.type === 'FREE_TEXT');
    if (comment === undefined) throw new Error('Comment fixture is missing.');
    const extraComment = {
      ...comment,
      code: 'extra_comment',
      displayOrder: draft.questions.length + 1,
      reference: randomUUID(),
    };
    expect(
      validateSurveyDraft({ ...draft, questions: [...draft.questions, extraComment] }).issues,
    ).toContainEqual({ code: 'QUESTION_COUNT_VIOLATION' });
  });

  it('reports missing locales, invalid order, rating labels, and policy target safely', () => {
    const draft = completeDraft();
    const invalid: SurveyVersionContract = {
      ...draft,
      conditionalPolicy: {
        ...(draft.conditionalPolicy ?? {
          effect: 'REQUIRE_FREE_TEXT',
          maximumCharacters: 1000,
          minimumCharacters: 20,
          minimumWords: 4,
          operator: 'LESS_THAN_OR_EQUAL',
          targetQuestionReference: randomUUID(),
          threshold: 3,
          triggerScope: 'ANY_RATING',
          version: 1,
        }),
        targetQuestionReference: randomUUID(),
      },
      questions: draft.questions.map((question, index) =>
        index === 0
          ? {
              ...question,
              displayOrder: 2,
              ratingConfiguration: {
                ...(question.ratingConfiguration ?? {
                  maximum: governedRatingMaximum,
                  minimum: governedRatingMinimum,
                }),
                labels: [],
              },
              translations: question.translations.filter((item) => item.locale !== 'ar'),
            }
          : question,
      ),
      translations: draft.translations.filter((item) => item.locale !== 'en'),
    };
    const codes = validateSurveyDraft(invalid).issues.map((issue) => issue.code);
    expect(codes).toContain('MISSING_REQUIRED_LOCALE');
    expect(codes).toContain('MISSING_QUESTION_TRANSLATION');
    expect(codes).toContain('MISSING_RATING_LABEL');
    expect(codes).toContain('INVALID_QUESTION_ORDER');
    expect(codes).toContain('MISSING_DESIGNATED_COMMENT_QUESTION');
  });

  it('keeps published versions immutable', () => {
    expect(() => {
      assertDraft({ ...completeDraft(), status: 'PUBLISHED' });
    }).toThrow(/Only a draft/u);
  });

  it('creates a stable content hash independent of concurrency metadata', () => {
    const draft = completeDraft();
    expect(surveyContentHash(draft)).toBe(surveyContentHash({ ...draft, version: 99 }));
  });
});
