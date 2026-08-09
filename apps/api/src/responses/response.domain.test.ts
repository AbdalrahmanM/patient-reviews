import type { ResponseAnswerValue, ResponseSubmissionContext } from '@medar/types';
import { describe, expect, it } from 'vitest';

import {
  generateResponseReference,
  isIdempotencyKey,
  normalizeText,
  validateAnswers,
} from './response.domain';

const context: ResponseSubmissionContext = {
  bindingId: crypto.randomUUID(),
  sourceId: crypto.randomUUID(),
  surveyVersionId: crypto.randomUUID(),
  surveyVersionReference: crypto.randomUUID(),
  questions: [
    {
      code: 'care',
      id: crypto.randomUUID(),
      options: [],
      ratingValues: [1, 2, 3, 4, 5],
      required: true,
      type: 'RATING',
    },
    {
      code: 'reason',
      id: crypto.randomUUID(),
      options: [],
      ratingValues: [],
      required: false,
      type: 'FREE_TEXT',
    },
    {
      code: 'area',
      id: crypto.randomUUID(),
      options: [{ code: 'clean', id: crypto.randomUUID() }],
      ratingValues: [],
      required: true,
      type: 'SINGLE_CHOICE',
    },
  ],
  policy: {
    maximumCharacters: 1000,
    minimumCharacters: 20,
    minimumWords: 4,
    targetQuestionCode: 'reason',
    threshold: 3,
  },
};

const valid = (rating: number): ResponseAnswerValue[] => [
  { questionCode: 'care', ratingValue: rating, type: 'RATING' as const },
  { optionCode: 'clean', questionCode: 'area', type: 'SINGLE_CHOICE' as const },
];

describe('response domain', () => {
  it('generates opaque UUID response references and accepts UUID v4 idempotency keys', () => {
    const reference = generateResponseReference();
    expect(isIdempotencyKey(reference)).toBe(true);
    expect(isIdempotencyKey('sequential-1')).toBe(false);
  });
  it('normalizes safe text whitespace', () => {
    expect(normalizeText('  good\n  clear  service ')).toBe('good clear service');
  });
  it.each([1, 2, 3])('requires the governed comment for rating %s', (rating) => {
    expect(() => validateAnswers(context, valid(rating))).toThrow('CONDITIONAL_COMMENT_REQUIRED');
  });
  it.each([4, 5])('does not require a comment for rating %s', (rating) => {
    expect(validateAnswers(context, valid(rating))).toHaveLength(2);
  });
  it('rejects a short triggered comment and accepts a valid one', () => {
    expect(() =>
      validateAnswers(context, [
        ...valid(3),
        { questionCode: 'reason', textValue: 'too short', type: 'FREE_TEXT' },
      ]),
    ).toThrow('CONDITIONAL_COMMENT_TOO_SHORT');
    expect(
      validateAnswers(context, [
        ...valid(3),
        {
          questionCode: 'reason',
          textValue: 'The staff explained everything very clearly',
          type: 'FREE_TEXT',
        },
      ]),
    ).toHaveLength(3);
  });
  it('rejects duplicates, invalid ratings, choices, and value-field smuggling', () => {
    const [rating, choice] = valid(5);
    if (rating === undefined || choice === undefined) throw new Error('Invalid test fixture.');
    expect(() => validateAnswers(context, [...valid(5), rating])).toThrow();
    expect(() =>
      validateAnswers(context, [{ questionCode: 'care', ratingValue: 6, type: 'RATING' }, choice]),
    ).toThrow();
    expect(() =>
      validateAnswers(context, [
        { questionCode: 'care', ratingValue: 5, type: 'RATING' },
        { optionCode: 'other', questionCode: 'area', type: 'SINGLE_CHOICE' },
      ]),
    ).toThrow();
    expect(() =>
      validateAnswers(context, [
        { questionCode: 'care', ratingValue: 5, textValue: 'x', type: 'RATING' } as never,
        choice,
      ]),
    ).toThrow();
  });
});
