import { createHash, randomUUID } from 'node:crypto';

import type { Locale, ResponseAnswerValue, ResponseSubmissionContext } from '@medar/types';

export class ResponseValidationError extends Error {
  public constructor(
    public readonly code: string,
    public readonly field = 'answers',
  ) {
    super(code);
  }
}

export const isIdempotencyKey = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export const generateResponseReference = (): string => randomUUID();
export const hashValue = (value: string): string =>
  createHash('sha256').update(value).digest('hex');
export const normalizeText = (value: string): string => value.trim().replace(/\s+/gu, ' ');
const wordCount = (value: string): number => value.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

const canonicalAnswers = (
  answers: readonly ResponseAnswerValue[],
): readonly ResponseAnswerValue[] =>
  [...answers].sort((left, right) => left.questionCode.localeCompare(right.questionCode));

export const payloadDigest = (
  locale: Locale,
  versionReference: string,
  answers: readonly ResponseAnswerValue[],
): string =>
  hashValue(JSON.stringify({ answers: canonicalAnswers(answers), locale, versionReference }));

export const validateAnswers = (
  context: ResponseSubmissionContext,
  rawAnswers: readonly ResponseAnswerValue[],
): readonly ResponseAnswerValue[] => {
  if (rawAnswers.length === 0 || rawAnswers.length > context.questions.length) {
    throw new ResponseValidationError('INVALID_ANSWER_COUNT');
  }
  const seen = new Set<string>();
  const answers = rawAnswers.map((answer) => {
    if (seen.has(answer.questionCode)) throw new ResponseValidationError('DUPLICATE_ANSWER');
    seen.add(answer.questionCode);
    const question = context.questions.find((item) => item.code === answer.questionCode);
    if (question === undefined) throw new ResponseValidationError('UNKNOWN_QUESTION');
    if (question.type !== answer.type) throw new ResponseValidationError('ANSWER_TYPE_MISMATCH');
    if (answer.type === 'RATING') {
      if (
        ('textValue' in answer && answer.textValue !== undefined) ||
        ('optionCode' in answer && answer.optionCode !== undefined)
      )
        throw new ResponseValidationError('UNEXPECTED_ANSWER_VALUE');
      if (
        !Number.isInteger(answer.ratingValue) ||
        !question.ratingValues.includes(answer.ratingValue)
      ) {
        throw new ResponseValidationError('INVALID_RATING');
      }
      return answer;
    }
    if (answer.type === 'SINGLE_CHOICE') {
      if (
        ('ratingValue' in answer && answer.ratingValue !== undefined) ||
        ('textValue' in answer && answer.textValue !== undefined)
      )
        throw new ResponseValidationError('UNEXPECTED_ANSWER_VALUE');
      if (!question.options.some((option) => option.code === answer.optionCode)) {
        throw new ResponseValidationError('INVALID_CHOICE');
      }
      return answer;
    }
    if (
      ('ratingValue' in answer && answer.ratingValue !== undefined) ||
      ('optionCode' in answer && answer.optionCode !== undefined)
    )
      throw new ResponseValidationError('UNEXPECTED_ANSWER_VALUE');
    const normalized = normalizeText(answer.textValue);
    if (normalized.length > 1000) throw new ResponseValidationError('FREE_TEXT_TOO_LONG');
    return { ...answer, textValue: normalized };
  });
  const policy = context.policy;
  const conditionalCommentRequired =
    policy !== undefined &&
    answers.some((answer) => answer.type === 'RATING' && answer.ratingValue <= policy.threshold);
  for (const question of context.questions) {
    const conditionalTarget = policy?.targetQuestionCode === question.code;
    if (question.required && !conditionalTarget && !seen.has(question.code)) {
      throw new ResponseValidationError('REQUIRED_ANSWER_MISSING', `answers.${question.code}`);
    }
  }
  if (policy !== undefined && conditionalCommentRequired) {
    const comment = answers.find(
      (answer): answer is Extract<ResponseAnswerValue, { readonly type: 'FREE_TEXT' }> =>
        answer.questionCode === policy.targetQuestionCode && answer.type === 'FREE_TEXT',
    );
    if (comment === undefined || comment.textValue.length === 0) {
      throw new ResponseValidationError('CONDITIONAL_COMMENT_REQUIRED');
    }
    if (
      comment.textValue.length < policy.minimumCharacters ||
      wordCount(comment.textValue) < policy.minimumWords
    ) {
      throw new ResponseValidationError('CONDITIONAL_COMMENT_TOO_SHORT');
    }
    if (comment.textValue.length > policy.maximumCharacters) {
      throw new ResponseValidationError('FREE_TEXT_TOO_LONG');
    }
  }
  return answers;
};
