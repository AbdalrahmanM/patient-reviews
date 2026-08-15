import type { ApiSuccess } from '@medar/types';
import { Controller, Get, Param, ParseUUIDPipe, Query, Req, UseGuards } from '@nestjs/common';

import {
  RequireGlobalAuthorizationScope,
  RequirePermission,
} from '../authorization/authorization.decorators';
import { AuthorizationGuard } from '../authorization/authorization.guard';
import type { AuthorizedRequest } from '../http/request-context';

import { EvaluationListDto } from './evaluation.dto';
import { EvaluationService, type EvaluationRequestContext } from './evaluation.service';

@Controller('historical-evaluations')
@RequireGlobalAuthorizationScope()
@UseGuards(AuthorizationGuard)
export class HistoricalEvaluationController {
  public constructor(private readonly evaluations: EvaluationService) {}

  @Get()
  @RequirePermission('historical_response.read')
  public async list(
    @Query() query: EvaluationListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.evaluations.listHistorical(query, this.context(request)) };
  }

  @Get(':reference')
  @RequirePermission('historical_response.read')
  public async detail(
    @Param('reference', new ParseUUIDPipe({ version: '4' })) reference: string,
    @Query('locale') locale: 'tr' | 'ar' | 'en' = 'tr',
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return {
      data: await this.evaluations.detailHistorical(reference, locale, this.context(request)),
    };
  }

  private context(request: AuthorizedRequest): EvaluationRequestContext {
    return {
      correlationId: request.correlationId,
      requestId: request.requestId,
      ...(request.principal === undefined ? {} : { principal: request.principal }),
    };
  }
}
