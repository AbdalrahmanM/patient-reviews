import type { ApiSuccess, Locale } from '@medar/types';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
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
  ConditionalPolicyDto,
  CorrectSurveyPurposeDto,
  CreateDraftDto,
  CreateQuestionDto,
  CreateSurveyDto,
  PublishSurveyDto,
  ReorderQuestionsDto,
  SurveyListDto,
  SurveyTranslationDto,
  UpdateQuestionDto,
  VersionPreconditionDto,
} from './survey.dto';
import { SurveyService, type SurveyRequestContext } from './survey.service';

const localeValues = { ar: 'ar', en: 'en', tr: 'tr' } as const;
const response = (data: unknown): ApiSuccess<unknown> => ({ data });

@Controller('admin')
@RequireGlobalAuthorizationScope()
@UseGuards(AuthorizationGuard)
export class SurveyController {
  public constructor(private readonly surveys: SurveyService) {}

  @Get('surveys')
  @RequirePermission('survey.read')
  public async list(
    @Query() query: SurveyListDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.listSurveys(query, this.context(request)));
  }

  @Post('surveys')
  @RequirePermission('survey.create')
  public async create(
    @Body() body: CreateSurveyDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.createSurvey(body, this.context(request)));
  }

  @Get('surveys/:surveyReference')
  @RequirePermission('survey.read')
  public async detail(
    @Param('surveyReference', new ParseUUIDPipe({ version: '4' })) surveyReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.getSurvey(surveyReference, this.context(request)));
  }

  @Patch('surveys/:surveyReference/purpose')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('survey.publish')
  public async correctPurpose(
    @Param('surveyReference', new ParseUUIDPipe({ version: '4' })) surveyReference: string,
    @Body() body: CorrectSurveyPurposeDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(
      await this.surveys.correctPurpose(surveyReference, body, this.context(request)),
    );
  }

  @Post('surveys/:surveyReference/archive')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('survey.publish')
  public async archive(
    @Param('surveyReference', new ParseUUIDPipe({ version: '4' })) surveyReference: string,
    @Body() body: VersionPreconditionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.archiveSurvey(surveyReference, body, this.context(request));
    return response({ status: 'ARCHIVED' });
  }

  @Delete('surveys/:surveyReference')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('survey.publish')
  public async removeSurvey(
    @Param('surveyReference', new ParseUUIDPipe({ version: '4' })) surveyReference: string,
    @Body() body: VersionPreconditionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.removeSurvey(surveyReference, body, this.context(request));
    return response({ status: 'REMOVED' });
  }

  @Get('surveys/:surveyReference/versions')
  @RequirePermission('survey.read')
  public async versions(
    @Param('surveyReference', new ParseUUIDPipe({ version: '4' })) surveyReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    const survey = await this.surveys.getSurvey(surveyReference, this.context(request));
    return response(survey.versions);
  }

  @Post('surveys/:surveyReference/versions')
  @RequirePermission('survey.edit_draft')
  public async createDraft(
    @Param('surveyReference', new ParseUUIDPipe({ version: '4' })) surveyReference: string,
    @Body() body: CreateDraftDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.createDraft(surveyReference, body, this.context(request)));
  }

  @Get('survey-versions/:versionReference')
  @RequirePermission('survey.read')
  public async version(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.getVersion(versionReference, this.context(request)));
  }

  @Get('survey-versions/:versionReference/preview')
  @RequirePermission('survey.read')
  public async preview(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    const version = await this.surveys.getVersion(versionReference, this.context(request));
    return response({ draftPreview: version.status === 'DRAFT', version });
  }

  @Post('survey-versions/:versionReference/questions')
  @RequirePermission('survey.edit_draft')
  public async addQuestion(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Body() body: CreateQuestionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.addQuestion(versionReference, body, this.context(request)));
  }

  @Patch('survey-versions/:versionReference/questions/:questionReference')
  @RequirePermission('survey.edit_draft')
  public async updateQuestion(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Param('questionReference', new ParseUUIDPipe({ version: '4' })) questionReference: string,
    @Body() body: UpdateQuestionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.updateQuestion(
      versionReference,
      questionReference,
      body,
      this.context(request),
    );
    return response({ status: 'UPDATED' });
  }

  @Delete('survey-versions/:versionReference/questions/:questionReference')
  @RequirePermission('survey.edit_draft')
  public async removeQuestion(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Param('questionReference', new ParseUUIDPipe({ version: '4' })) questionReference: string,
    @Body() body: VersionPreconditionDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.removeQuestion(
      versionReference,
      questionReference,
      body,
      this.context(request),
    );
    return response({ status: 'REMOVED' });
  }

  @Post('survey-versions/:versionReference/questions/reorder')
  @RequirePermission('survey.edit_draft')
  public async reorderQuestions(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Body() body: ReorderQuestionsDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.reorderQuestions(versionReference, body, this.context(request));
    return response({ status: 'REORDERED' });
  }

  @Put('survey-versions/:versionReference/translations/:locale')
  @RequirePermission('survey.translation.manage')
  public async updateTranslation(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Param('locale', new ParseEnumPipe(localeValues)) locale: Locale,
    @Body() body: SurveyTranslationDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.updateTranslation(versionReference, locale, body, this.context(request));
    return response({ status: 'UPDATED' });
  }

  @Put('survey-versions/:versionReference/conditional-comment-policy')
  @RequirePermission('survey.edit_draft')
  public async updatePolicy(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Body() body: ConditionalPolicyDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    await this.surveys.updatePolicy(versionReference, body, this.context(request));
    return response({ status: 'UPDATED' });
  }

  @Get('survey-versions/:versionReference/validate')
  @RequirePermission('survey.read')
  public async validate(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.validate(versionReference, this.context(request)));
  }

  @Post('survey-versions/:versionReference/publish')
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  @RequirePermission('survey.publish')
  public async publish(
    @Param('versionReference', new ParseUUIDPipe({ version: '4' })) versionReference: string,
    @Body() body: PublishSurveyDto,
    @Req() request: AuthorizedRequest,
  ): Promise<ApiSuccess<unknown>> {
    return response(await this.surveys.publish(versionReference, body, this.context(request)));
  }

  private context(request: AuthorizedRequest): SurveyRequestContext {
    if (request.principal === undefined) throw new UnauthorizedException();
    return {
      correlationId: request.correlationId,
      principal: request.principal,
      requestId: request.requestId,
    };
  }
}
