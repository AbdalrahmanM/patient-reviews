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
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import {
  RequireAuthenticationStrength,
  RequireGlobalAuthorizationScope,
  RequirePermission,
} from '../authorization/authorization.decorators';
import { AuthorizationGuard } from '../authorization/authorization.guard';
import type { AuthorizedRequest } from '../http/request-context';

import {
  AdministrationPageDto,
  CreateAssignmentDto,
  CreateDenyDto,
  CreateDoctorEligibilityDto,
  ReplaceScopesDto,
  SessionMutationDto,
  UpdateEffectivePeriodDto,
  UserListDto,
  VersionedReasonDto,
} from './administration.dto';
import { AdministrationService, type AdministrationRequestContext } from './administration.service';

const response = (data: unknown): ApiSuccess<unknown> => ({ data });

@Controller('admin')
@RequireGlobalAuthorizationScope()
@UseGuards(AuthorizationGuard)
export class AdministrationController {
  public constructor(private readonly administration: AdministrationService) {}

  @Get('users')
  @RequirePermission('user.manage')
  public async listUsers(
    @Query() query: UserListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.listUsers(query, this.context(request)));
  }

  @Get('users/:userReference')
  @RequirePermission('user.manage')
  public async getUser(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.getUser(userReference, this.context(request)));
  }

  @Post('users/:userReference/disable')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async disableUser(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.setUserStatus(userReference, 'DISABLED', body, this.context(request));
    return response({ status: 'DISABLED' });
  }

  @Post('users/:userReference/enable')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async enableUser(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.setUserStatus(userReference, 'ACTIVE', body, this.context(request));
    return response({ status: 'ACTIVE' });
  }

  @Get('users/:userReference/identities')
  @RequirePermission('user.manage')
  public async listIdentities(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Query() query: AdministrationPageDto,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.listIdentities(userReference, query));
  }

  @Post('identities/:identityReference/deactivate')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async deactivateIdentity(
    @Param('identityReference', new ParseUUIDPipe({ version: '4' })) identityReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.setIdentityStatus(
      identityReference,
      'INACTIVE',
      body,
      this.context(request),
    );
    return response({ status: 'INACTIVE' });
  }

  @Post('identities/:identityReference/reactivate')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async reactivateIdentity(
    @Param('identityReference', new ParseUUIDPipe({ version: '4' })) identityReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.setIdentityStatus(
      identityReference,
      'ACTIVE',
      body,
      this.context(request),
    );
    return response({ status: 'ACTIVE' });
  }

  @Get('users/:userReference/assignments')
  @RequirePermission('permission.assign')
  public async listAssignments(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Query() query: AdministrationPageDto,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.listAssignments(userReference, query));
  }

  @Post('users/:userReference/assignments')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async createAssignment(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: CreateAssignmentDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response({
      reference: await this.administration.createAssignment(
        userReference,
        body,
        this.context(request),
      ),
    });
  }

  @Post('assignments/:assignmentReference/revoke')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async revokeAssignment(
    @Param('assignmentReference', new ParseUUIDPipe({ version: '4' })) assignmentReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.revokeAssignment(assignmentReference, body, this.context(request));
    return response({ status: 'REVOKED' });
  }

  @Patch('assignments/:assignmentReference/scopes')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async replaceAssignmentScopes(
    @Param('assignmentReference', new ParseUUIDPipe({ version: '4' })) assignmentReference: string,
    @Body() body: ReplaceScopesDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.replaceAssignmentScopes(
      assignmentReference,
      body,
      this.context(request),
    );
    return response({ status: 'UPDATED' });
  }

  @Patch('assignments/:assignmentReference/effective-period')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async updateAssignmentPeriod(
    @Param('assignmentReference', new ParseUUIDPipe({ version: '4' })) assignmentReference: string,
    @Body() body: UpdateEffectivePeriodDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.updateAssignmentPeriod(
      assignmentReference,
      body,
      this.context(request),
    );
    return response({ status: 'UPDATED' });
  }

  @Get('users/:userReference/denies')
  @RequirePermission('permission.assign')
  public async listDenies(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Query() query: AdministrationPageDto,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.listDenies(userReference, query));
  }

  @Post('users/:userReference/denies')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async createDeny(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: CreateDenyDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response({
      reference: await this.administration.createDeny(userReference, body, this.context(request)),
    });
  }

  @Post('denies/:denyReference/revoke')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async revokeDeny(
    @Param('denyReference', new ParseUUIDPipe({ version: '4' })) denyReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.revokeDeny(denyReference, body, this.context(request));
    return response({ status: 'REVOKED' });
  }

  @Get('users/:userReference/doctor-data-eligibility')
  @RequirePermission('permission.assign')
  public async listDoctorEligibility(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Query() query: AdministrationPageDto,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.listDoctorEligibility(userReference, query));
  }

  @Post('users/:userReference/doctor-data-eligibility')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async createDoctorEligibility(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: CreateDoctorEligibilityDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response({
      reference: await this.administration.createDoctorEligibility(
        userReference,
        body,
        this.context(request),
      ),
    });
  }

  @Post('doctor-data-eligibility/:eligibilityReference/revoke')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('permission.assign')
  public async revokeDoctorEligibility(
    @Param('eligibilityReference', new ParseUUIDPipe({ version: '4' }))
    eligibilityReference: string,
    @Body() body: VersionedReasonDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.administration.revokeDoctorEligibility(
      eligibilityReference,
      body,
      this.context(request),
    );
    return response({ status: 'REVOKED' });
  }

  @Get('authorization/catalog')
  @RequirePermission('user.manage')
  public async getCatalog(): Promise<ApiSuccess<unknown>> {
    return response(await this.administration.getCatalog());
  }

  @Get('users/:userReference/effective-access')
  @RequirePermission('user.manage')
  public async getEffectiveAccess(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(
      await this.administration.getEffectiveAccess(userReference, this.context(request)),
    );
  }

  @Get('users/:userReference/sessions')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async listSessions(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Query() query: AdministrationPageDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(
      await this.administration.listSessions(userReference, query, this.context(request)),
    );
  }

  @Post('sessions/:sessionReference/revoke')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async revokeSession(
    @Param('sessionReference', new ParseUUIDPipe({ version: '4' })) sessionReference: string,
    @Body() body: SessionMutationDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response({
      revoked: await this.administration.revokeSession(
        sessionReference,
        body.reasonCode,
        this.context(request),
      ),
    });
  }

  @Post('users/:userReference/sessions/revoke-all')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async revokeAllSessions(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: SessionMutationDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response({
      revoked: await this.administration.revokeAllSessions(
        userReference,
        body.reasonCode,
        this.context(request),
      ),
    });
  }

  @Post('users/:userReference/force-reauthentication')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('user.manage')
  public async forceReauthentication(
    @Param('userReference', new ParseUUIDPipe({ version: '4' })) userReference: string,
    @Body() body: SessionMutationDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response({
      revoked: await this.administration.forceReauthentication(
        userReference,
        body.reasonCode,
        this.context(request),
      ),
    });
  }

  private context(request: AuthorizedRequest): AdministrationRequestContext {
    if (request.principal === undefined) throw new UnauthorizedException();
    return {
      correlationId: request.correlationId,
      principal: request.principal,
      requestId: request.requestId,
    };
  }
}
