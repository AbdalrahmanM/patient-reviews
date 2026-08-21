import type { ApiSuccess } from '@medar/types';
import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';

import {
  RequireAuthenticationStrength,
  RequireGlobalAuthorizationScope,
  RequirePermission,
} from '../authorization/authorization.decorators';
import { AuthorizationGuard } from '../authorization/authorization.guard';
import type { AuthorizedRequest, CorrelatedRequest } from '../http/request-context';
import { PublicClientService } from '../responses/public-client.service';
import { ResponseService } from '../responses/response.service';

import { isPublicSourceReference } from './qr-source.domain';
import {
  BindQrSourceDto,
  AssignRoomOwnerDto,
  BulkRoomDto,
  BulkRoomQrDto,
  BulkRoomSurveyBindingDto,
  CreateQrSourceDto,
  LifecycleTransitionDto,
  ManageDistributionContextDto,
  EndRoomOwnerDto,
  PublicManifestQueryDto,
  PlaceQrSourceDto,
  QrArtifactQueryDto,
  QrSourceListDto,
  RemoveQrSourcesDto,
  VersionPreconditionDto,
  WithdrawSurveyVersionDto,
} from './qr-source.dto';
import { QrSourceService, type QrSourceRequestContext } from './qr-source.service';

const success = (data: unknown): ApiSuccess<unknown> => ({ data });

@Controller('admin')
@RequireGlobalAuthorizationScope()
@UseGuards(AuthorizationGuard)
export class QrSourceAdminController {
  public constructor(private readonly sources: QrSourceService) {}

  @Get('distribution-contexts')
  @RequirePermission('qr_source.manage')
  public async distributionContexts(
    @Query() query: PublicManifestQueryDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.governedContexts(query.locale, this.context(request)));
  }

  @Get('organization-contexts')
  @RequirePermission('department.manage')
  public async organizationContexts(
    @Query() query: PublicManifestQueryDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.allGovernedContexts(query.locale, this.context(request)));
  }

  @Post('organization-contexts')
  @RequirePermission('department.manage')
  public async createOrganizationContext(
    @Body() body: ManageDistributionContextDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.createGovernedContext(body, this.context(request)));
  }

  @Post('organization-contexts/rooms/bulk-preview')
  @RequirePermission('department.manage')
  public async previewBulkRooms(
    @Body() body: BulkRoomDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.previewBulkRooms(body, this.context(request)));
  }

  @Post('organization-contexts/rooms/bulk')
  @RequirePermission('department.manage')
  public async createBulkRooms(
    @Body() body: BulkRoomDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.createBulkRooms(body, this.context(request)));
  }

  @Put('organization-contexts/:contextReference')
  @RequirePermission('department.manage')
  public async updateOrganizationContext(
    @Param('contextReference', new ParseUUIDPipe({ version: '4' })) contextReference: string,
    @Body() body: ManageDistributionContextDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.updateGovernedContext(contextReference, body, this.context(request));
    return success({ status: 'UPDATED' });
  }

  @Get('organization-contexts/:contextReference/ownership')
  @RequirePermission('department.manage')
  public async currentRoomOwner(
    @Param('contextReference', new ParseUUIDPipe({ version: '4' })) contextReference: string,
    @Query() query: PublicManifestQueryDto,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.currentRoomOwner(contextReference, query.locale));
  }

  @Post('organization-contexts/:contextReference/ownership')
  @RequirePermission('department.manage')
  public async assignRoomOwner(
    @Param('contextReference', new ParseUUIDPipe({ version: '4' })) contextReference: string,
    @Body() body: AssignRoomOwnerDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.assignRoomOwner(contextReference, body, this.context(request));
    return success({ status: 'ASSIGNED' });
  }

  @Post('organization-contexts/:contextReference/ownership/end')
  @RequirePermission('department.manage')
  public async endRoomOwner(
    @Param('contextReference', new ParseUUIDPipe({ version: '4' })) contextReference: string,
    @Body() body: EndRoomOwnerDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.endRoomOwner(contextReference, body, this.context(request));
    return success({ status: 'ENDED' });
  }

  @Get('qr-sources')
  @RequirePermission('qr_source.read')
  public async list(
    @Query() query: QrSourceListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.list(query, this.context(request)));
  }

  @Post('qr-sources')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async create(
    @Body() body: CreateQrSourceDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.create(body, this.context(request)));
  }

  @Post('qr-sources/bulk-remove')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async removeSources(
    @Body() body: RemoveQrSourcesDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.removeSources(body, this.context(request));
    return success({ removed: body.sources.length });
  }

  @Post('qr-sources/room-bulk-preview')
  @RequirePermission('qr_source.manage')
  public async previewBulkRoomQr(
    @Body() body: BulkRoomQrDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.previewBulkRoomQr(body, this.context(request)));
  }

  @Post('qr-sources/room-bulk')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async provisionBulkRoomQr(
    @Body() body: BulkRoomQrDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.provisionBulkRoomQr(body, this.context(request)));
  }

  @Post('qr-sources/room-survey-binding-preview')
  @RequirePermission('qr_source.manage')
  public async previewBulkRoomSurveyBinding(
    @Body() body: BulkRoomSurveyBindingDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.previewBulkRoomSurveyBinding(body, this.context(request)));
  }

  @Post('qr-sources/room-survey-binding')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async bindBulkRoomSurvey(
    @Body() body: BulkRoomSurveyBindingDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.bindBulkRoomSurvey(body, this.context(request)));
  }

  @Get('qr-sources/:sourceReference')
  @RequirePermission('qr_source.read')
  public async detail(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.detail(sourceReference, this.context(request)));
  }

  @Get('qr-sources/:sourceReference/bindings')
  @RequirePermission('qr_source.read')
  public async bindings(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.bindingHistory(sourceReference, this.context(request)));
  }

  @Post('qr-sources/:sourceReference/bindings')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async bind(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: BindQrSourceDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.bind(sourceReference, body, this.context(request));
    return success({ status: 'BOUND' });
  }

  @Post('qr-sources/:sourceReference/placement')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async place(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: PlaceQrSourceDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.place(sourceReference, body, this.context(request));
    return success({ status: 'PLACED' });
  }

  @Post('qr-sources/:sourceReference/activate')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async activate(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: LifecycleTransitionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.transition(
      sourceReference,
      body,
      'ACTIVE',
      'QR_SOURCE_ACTIVATED',
      this.context(request),
    );
    return success({ status: 'ACTIVE' });
  }

  @Post('qr-sources/:sourceReference/suspend')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async suspend(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: LifecycleTransitionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.transition(
      sourceReference,
      body,
      'SUSPENDED',
      'QR_SOURCE_SUSPENDED',
      this.context(request),
    );
    return success({ status: 'SUSPENDED' });
  }

  @Post('qr-sources/:sourceReference/reactivate')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async reactivate(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: LifecycleTransitionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.transition(
      sourceReference,
      body,
      'ACTIVE',
      'QR_SOURCE_REACTIVATED',
      this.context(request),
    );
    return success({ status: 'ACTIVE' });
  }

  @Post('qr-sources/:sourceReference/retire')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async retire(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: LifecycleTransitionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.transition(
      sourceReference,
      body,
      'RETIRED',
      'QR_SOURCE_RETIRED',
      this.context(request),
    );
    return success({ status: 'RETIRED' });
  }

  @Post('qr-sources/:sourceReference/rotate-public-reference')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('qr_source.manage')
  public async rotate(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Body() body: VersionPreconditionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return success(await this.sources.rotate(sourceReference, body, this.context(request)));
  }

  @Get('qr-sources/:sourceReference/qr.svg')
  @RequirePermission('qr_source.manage')
  public async svg(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Query() query: QrArtifactQueryDto,
    @Req() request: AuthorizedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Buffer | string> {
    return this.artifact(sourceReference, query, 'svg', request, response);
  }

  @Get('qr-sources/:sourceReference/qr.png')
  @RequirePermission('qr_source.manage')
  public async png(
    @Param('sourceReference', new ParseUUIDPipe({ version: '4' })) sourceReference: string,
    @Query() query: QrArtifactQueryDto,
    @Req() request: AuthorizedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Buffer | string> {
    return this.artifact(sourceReference, query, 'png', request, response);
  }

  @Post('survey-versions/:versionReference/withdraw')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('survey.publish')
  public async withdraw(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Body() body: WithdrawSurveyVersionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.sources.withdraw(versionReference, body, this.context(request));
    return success({ status: 'WITHDRAWN' });
  }

  private async artifact(
    sourceReference: string,
    query: QrArtifactQueryDto,
    format: 'svg' | 'png',
    request: AuthorizedRequest,
    response: Response,
  ): Promise<Buffer | string> {
    const artifact = await this.sources.artifact(
      sourceReference,
      query,
      format,
      this.context(request),
    );
    response.setHeader('Content-Type', artifact.type);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Disposition', `attachment; filename="${artifact.filename}"`);
    if (format === 'svg')
      response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    return artifact.body;
  }

  private context(request: AuthorizedRequest): QrSourceRequestContext {
    if (request.principal === undefined) throw new UnauthorizedException();
    return {
      correlationId: request.correlationId,
      principal: request.principal,
      requestId: request.requestId,
    };
  }
}

@Controller('public/survey-sources')
export class PublicSurveySourceController {
  public constructor(
    private readonly sources: QrSourceService,
    private readonly responses: ResponseService,
    private readonly publicClients: PublicClientService,
  ) {}

  @Get(':publicSourceReference')
  public async resolve(
    @Param('publicSourceReference') publicSourceReference: string,
    @Query() query: PublicManifestQueryDto,
    @Req() request: CorrelatedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<unknown>> {
    response.setHeader('Cache-Control', 'no-store, max-age=0');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    if (!isPublicSourceReference(publicSourceReference)) {
      throw new NotFoundException('Survey source is unavailable.');
    }
    const manifest = await this.sources.resolve(publicSourceReference, query.locale);
    const client = this.publicClients.identify(request, response);
    const submissionAvailability = await this.responses.availability(
      publicSourceReference,
      client.hash,
    );
    return success({ ...manifest, submissionAvailability });
  }
}

@Controller('public/service-points')
export class PublicServicePointController {
  public constructor(private readonly sources: QrSourceService) {}

  @Get(':publicSourceReference')
  public async resolve(
    @Param('publicSourceReference') publicSourceReference: string,
    @Query() query: PublicManifestQueryDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<unknown>> {
    response.setHeader('Cache-Control', 'no-store, max-age=0');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    if (!isPublicSourceReference(publicSourceReference)) {
      throw new NotFoundException('Service point is unavailable.');
    }
    return success(await this.sources.resolveRoomLanding(publicSourceReference, query.locale));
  }
}
