import type { ApiSuccess } from '@medar/types';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req } from '@nestjs/common';

import type { AuthorizedRequest } from '../http/request-context';

import { CaseListDto, CaseTransitionDto } from './case.dto';
import { CaseService } from './case.service';
import type { CaseRequestContext } from './case.service';

@Controller('cases')
export class CaseController {
  public constructor(private readonly cases: CaseService) {}
  @Get() public async list(
    @Query() query: CaseListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.cases.list(query, this.context(request)) };
  }
  @Get(':reference') public async detail(
    @Param('reference', new ParseUUIDPipe({ version: '4' })) reference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.cases.detail(reference, this.context(request)) };
  }
  @Patch(':reference/status') public async transition(
    @Param('reference', new ParseUUIDPipe({ version: '4' })) reference: string,
    @Body() body: CaseTransitionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.cases.transition(reference, body, this.context(request));
    return { data: { status: 'UPDATED' } };
  }
  private context(request: AuthorizedRequest): CaseRequestContext {
    return {
      correlationId: request.correlationId,
      requestId: request.requestId,
      ...(request.principal === undefined ? {} : { principal: request.principal }),
    };
  }
}
