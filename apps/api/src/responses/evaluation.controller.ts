import type { ApiSuccess } from '@medar/types';
import { Controller, Get, Param, ParseUUIDPipe, Query, Req } from '@nestjs/common';

import type { AuthorizedRequest } from '../http/request-context';

import { EvaluationListDto } from './evaluation.dto';
import { EvaluationService, type EvaluationRequestContext } from './evaluation.service';

@Controller('evaluations')
export class EvaluationController {
  public constructor(private readonly evaluations: EvaluationService) {}
  @Get() public async list(
    @Query() query: EvaluationListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.evaluations.list(query, this.context(request)) };
  }
  @Get(':reference') public async detail(
    @Param('reference', new ParseUUIDPipe({ version: '4' })) reference: string,
    @Query('locale') locale: 'tr' | 'ar' | 'en' = 'tr',
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.evaluations.detail(reference, locale, this.context(request)) };
  }
  private context(request: AuthorizedRequest): EvaluationRequestContext {
    return {
      correlationId: request.correlationId,
      requestId: request.requestId,
      ...(request.principal === undefined ? {} : { principal: request.principal }),
    };
  }
}
