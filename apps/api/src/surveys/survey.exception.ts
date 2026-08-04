import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

import { SurveyDomainError } from './survey.domain';

export const throwForSurveyMutation = (
  result: 'APPLIED' | 'CONFLICT' | 'DUPLICATE' | 'INVALID_STATE' | 'NOT_FOUND',
): void => {
  if (result === 'APPLIED') return;
  if (result === 'NOT_FOUND') throw new NotFoundException('Survey resource was not found.');
  if (result === 'CONFLICT') throw new ConflictException('Survey version conflict.');
  if (result === 'DUPLICATE') throw new ConflictException('Survey resource already exists.');
  throw new ConflictException('Survey state does not permit this operation.');
};

export const rethrowSurveyDomainError = (error: unknown): never => {
  if (error instanceof SurveyDomainError) {
    if (error.code === 'IMMUTABLE_PUBLISHED_VERSION') throw new ConflictException(error.message);
    throw new BadRequestException(error.message);
  }
  throw error;
};
