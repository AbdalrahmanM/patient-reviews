import type { ApiSuccess } from '@medar/types';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';

import { SkipCsrfProtection } from '../authentication/csrf.decorators';
import type { AuthorizedRequest, CorrelatedRequest } from '../http/request-context';
import { isPublicSourceReference } from '../qr-sources/qr-source.domain';

import {
  FacilityIssueListDto,
  FacilityIssueTransitionDto,
  SubmitFacilityIssueDto,
} from './facility-issue.dto';
import { FacilityIssueService, type FacilityIssueRequestContext } from './facility-issue.service';

@Controller('public/service-points')
export class PublicFacilityIssueController {
  public constructor(private readonly issues: FacilityIssueService) {}
  @Post(':publicSourceReference/issues')
  @SkipCsrfProtection()
  public async submit(
    @Param('publicSourceReference') reference: string,
    @Body() body: SubmitFacilityIssueDto,
    @Req() request: CorrelatedRequest,
  ): Promise<ApiSuccess<unknown>> {
    if (!isPublicSourceReference(reference))
      throw new BadRequestException('INVALID_SOURCE_REFERENCE');
    const address = request.ip ?? request.socket.remoteAddress ?? 'unknown';
    return { data: await this.issues.submit(reference, body, address, this.context(request)) };
  }
  private context(request: CorrelatedRequest): FacilityIssueRequestContext {
    return { correlationId: request.correlationId, requestId: request.requestId };
  }
}

@Controller('facility-issues')
export class FacilityIssueController {
  public constructor(private readonly issues: FacilityIssueService) {}
  @Get() public async list(
    @Query() query: FacilityIssueListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.issues.list(query, this.context(request)) };
  }
  @Get(':reference') public async detail(
    @Param('reference', new ParseUUIDPipe({ version: '4' })) reference: string,
    @Query('locale') locale: 'tr' | 'ar' | 'en' = 'tr',
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return { data: await this.issues.detail(reference, locale, this.context(request)) };
  }
  @Patch(':reference/status') public async transition(
    @Param('reference', new ParseUUIDPipe({ version: '4' })) reference: string,
    @Body() body: FacilityIssueTransitionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.issues.transition(reference, body, this.context(request));
    return { data: { status: 'UPDATED' } };
  }
  private context(request: AuthorizedRequest): FacilityIssueRequestContext {
    return {
      correlationId: request.correlationId,
      requestId: request.requestId,
      ...(request.principal === undefined ? {} : { principal: request.principal }),
    };
  }
}
