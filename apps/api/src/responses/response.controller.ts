import type { ApiSuccess, ResponseAcknowledgement } from '@medar/types';
import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Param,
  Post,
  Req,
  UnsupportedMediaTypeException,
  ValidationPipe,
} from '@nestjs/common';

import { SkipCsrfProtection } from '../authentication/csrf.decorators';
import type { CorrelatedRequest } from '../http/request-context';
import { isPublicSourceReference } from '../qr-sources/qr-source.domain';

import { SubmitResponseDto } from './response.dto';
import { ResponseService } from './response.service';

@Controller('public/survey-sources')
export class ResponseController {
  public constructor(private readonly responses: ResponseService) {}

  @Post(':publicSourceReference/responses')
  @SkipCsrfProtection()
  public async submit(
    @Param('publicSourceReference') publicSourceReference: string,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() rawBody: unknown,
    @Req() request: CorrelatedRequest,
  ): Promise<ApiSuccess<ResponseAcknowledgement>> {
    if (request.is('application/json') !== 'application/json')
      throw new UnsupportedMediaTypeException('JSON_REQUIRED');
    if (!isPublicSourceReference(publicSourceReference))
      throw new BadRequestException('INVALID_SOURCE_REFERENCE');
    const body = (await new ValidationPipe({
      forbidNonWhitelisted: true,
      transform: true,
      whitelist: true,
    }).transform(rawBody, {
      data: '',
      metatype: SubmitResponseDto,
      type: 'body',
    })) as SubmitResponseDto;
    return {
      data: await this.responses.submit(publicSourceReference, idempotencyKey, body, {
        correlationId: request.correlationId,
        requestId: request.requestId,
      }),
    };
  }
}
