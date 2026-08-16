import type { ApiEnvironment } from '@medar/config';
import type {
  PublicSubmissionAvailability,
  ResponseAcknowledgement,
  ResponseAnswerValue,
  ResponseRepository,
} from '@medar/types';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RESPONSE_REPOSITORY } from '../database/database.constants';

import {
  generateResponseReference,
  hashValue,
  isIdempotencyKey,
  payloadDigest,
  ResponseValidationError,
  validateAnswers,
} from './response.domain';
import type { SubmitResponseDto } from './response.dto';
import { PublicSubmissionDuplicateWindowException } from './response.exception';

@Injectable()
export class ResponseService {
  readonly #cooldownSeconds: number;

  public constructor(
    @Inject(RESPONSE_REPOSITORY) private readonly repository: ResponseRepository,
    config: ConfigService<ApiEnvironment, true>,
  ) {
    this.#cooldownSeconds = config.getOrThrow('PUBLIC_SUBMISSION_COOLDOWN_SECONDS', {
      infer: true,
    });
  }

  public async availability(
    publicSourceReference: string,
    anonymousClientHash: string,
    now = new Date(),
  ): Promise<PublicSubmissionAvailability> {
    const availability = await this.repository.findSubmissionAvailability(
      publicSourceReference,
      anonymousClientHash,
      now,
    );
    if (availability === undefined) throw new NotFoundException('SURVEY_UNAVAILABLE');
    return availability;
  }

  public async submit(
    publicSourceReference: string,
    idempotencyKey: string | undefined,
    anonymousClientHash: string,
    body: SubmitResponseDto,
    requestContext: { readonly correlationId: string; readonly requestId: string } = {
      correlationId: 'response-service',
      requestId: 'response-service',
    },
  ): Promise<ResponseAcknowledgement> {
    if (idempotencyKey === undefined || !isIdempotencyKey(idempotencyKey)) {
      throw new BadRequestException('INVALID_IDEMPOTENCY_KEY');
    }
    const context = await this.repository.findSubmissionContext(publicSourceReference);
    if (context === undefined) throw new NotFoundException('SURVEY_UNAVAILABLE');
    if (context.surveyVersionReference !== body.surveyVersionReference) {
      throw new ConflictException('STALE_SURVEY_VERSION');
    }
    let answers: readonly ResponseAnswerValue[];
    try {
      answers = validateAnswers(context, body.answers as readonly ResponseAnswerValue[]);
    } catch (error: unknown) {
      if (error instanceof ResponseValidationError) throw new BadRequestException(error.code);
      throw error;
    }
    const result = await this.repository.persistResponse({
      answers,
      anonymousClientHash,
      cooldownSeconds: this.#cooldownSeconds,
      idempotencyKeyHash: hashValue(idempotencyKey),
      locale: body.locale,
      publicReference: generateResponseReference(),
      publicSourceReference,
      receivedAt: new Date(),
      requestPayloadHash: payloadDigest(body.locale, body.surveyVersionReference, answers),
      surveyVersionReference: body.surveyVersionReference,
      correlationId: requestContext.correlationId,
      requestId: requestContext.requestId,
    });
    switch (result.outcome) {
      case 'UNAVAILABLE':
        throw new NotFoundException('SURVEY_UNAVAILABLE');
      case 'STALE_VERSION':
        throw new ConflictException('STALE_SURVEY_VERSION');
      case 'IDEMPOTENCY_CONFLICT':
        throw new ConflictException('IDEMPOTENCY_CONFLICT');
      case 'COOLDOWN': {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((result.cooldownExpiresAt.getTime() - Date.now()) / 1000),
        );
        throw new PublicSubmissionDuplicateWindowException(
          result.cooldownExpiresAt,
          retryAfterSeconds,
        );
      }
      case 'CREATED':
      case 'REPLAY':
        return {
          cooldownExpiresAt: result.cooldownExpiresAt,
          receivedAt: result.receivedAt,
          responseReference: result.publicReference,
          status: 'ACCEPTED',
        };
    }
  }
}
