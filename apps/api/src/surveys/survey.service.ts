import { randomUUID } from 'node:crypto';

import type {
  Locale,
  SurveyAuditInput,
  SurveyConditionalPolicyContract,
  SurveyDetailContract,
  SurveyMutationResult,
  SurveyPageContract,
  SurveyQuestionContract,
  SurveyReadinessResult,
  SurveyRepository,
  SurveyTranslationContract,
  SurveyVersionContract,
  VerifiedRequestPrincipal,
} from '@medar/types';
import {
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { SURVEY_REPOSITORY } from '../database/database.constants';

import {
  assertDraft,
  assertMachineCode,
  assertManagedContent,
  nextQuestionOrder,
  surveyContentHash,
  validateSurveyDraft,
} from './survey.domain';
import type {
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
import { rethrowSurveyDomainError, throwForSurveyMutation } from './survey.exception';

export interface SurveyRequestContext {
  readonly correlationId: string;
  readonly principal: VerifiedRequestPrincipal;
  readonly requestId: string;
}

const audit = (
  context: SurveyRequestContext,
  action: string,
  targetType: string,
  targetId?: string,
  state = 'APPLIED',
): SurveyAuditInput => ({
  action,
  actorId: context.principal.internalUserId,
  actorType: 'STAFF',
  authenticationStrength: context.principal.authenticationStrength,
  correlationId: context.correlationId,
  eventId: randomUUID(),
  occurredAtUtc: new Date(),
  outcome: 'SUCCESS',
  requestId: context.requestId,
  safeMetadata: { state },
  sourceChannel: 'API',
  ...(targetId === undefined ? {} : { targetId }),
  targetType,
});

@Injectable()
export class SurveyService {
  public constructor(@Inject(SURVEY_REPOSITORY) private readonly repository: SurveyRepository) {}

  public async listSurveys(
    query: SurveyListDto,
    context: SurveyRequestContext,
  ): Promise<SurveyPageContract> {
    const result = await this.repository.listSurveys(query);
    await this.repository.appendSurveyAudit(
      audit(context, 'SURVEY_ADMIN_LIST_ACCESSED', 'SurveyTemplate', undefined, 'VIEWED'),
    );
    return result;
  }

  public async getSurvey(
    reference: string,
    context: SurveyRequestContext,
  ): Promise<SurveyDetailContract> {
    const result = await this.repository.findSurvey(reference);
    if (result === undefined) throw new NotFoundException('Survey was not found.');
    await this.repository.appendSurveyAudit(
      audit(context, 'SURVEY_ADMIN_VIEWED', 'SurveyTemplate', reference, 'VIEWED'),
    );
    return result;
  }

  public async getVersion(
    reference: string,
    context: SurveyRequestContext,
  ): Promise<SurveyVersionContract> {
    const result = await this.requireVersion(reference);
    await this.repository.appendSurveyAudit(
      audit(context, 'SURVEY_ADMIN_VIEWED', 'SurveyVersion', reference, 'VIEWED'),
    );
    return result;
  }

  public async createSurvey(
    body: CreateSurveyDto,
    context: SurveyRequestContext,
  ): Promise<{ readonly draftReference: string; readonly reference: string }> {
    try {
      assertMachineCode(body.machineCode);
      const surveyReference = randomUUID();
      const draftReference = randomUUID();
      const result = await this.repository.createSurvey({
        audit: audit(context, 'SURVEY_CREATED', 'SurveyTemplate', surveyReference),
        category: body.category,
        createdAt: new Date(),
        createdById: context.principal.internalUserId,
        draftReference,
        machineCode: body.machineCode,
        purpose: body.purpose,
        surveyReference,
      });
      throwForSurveyMutation(result);
      return { draftReference, reference: surveyReference };
    } catch (error: unknown) {
      return rethrowSurveyDomainError(error);
    }
  }

  public async archiveSurvey(
    surveyReference: string,
    body: VersionPreconditionDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const result = await this.repository.archiveSurvey({
      archivedAt: new Date(),
      audit: audit(context, 'SURVEY_ARCHIVED', 'SurveyTemplate', surveyReference),
      expectedVersion: body.expectedVersion,
      surveyReference,
    });
    await this.auditRejectedConflict(result, context, 'SURVEY_ARCHIVED', surveyReference);
    throwForSurveyMutation(result);
  }

  public async correctPurpose(
    surveyReference: string,
    body: CorrectSurveyPurposeDto,
    context: SurveyRequestContext,
  ): Promise<{ readonly purpose: 'GENERAL' | 'ROOM_EXPERIENCE' }> {
    assertManagedContent(body.reason, 'administrativeReason');
    const current = await this.repository.findSurvey(surveyReference);
    if (current === undefined) throw new NotFoundException('Survey was not found.');
    const result = await this.repository.correctSurveyPurpose({
      audit: {
        ...audit(context, 'SURVEY_PURPOSE_CORRECTED', 'SurveyTemplate', surveyReference),
        safeMetadata: {
          newPurpose: body.purpose,
          oldPurpose: current.purpose,
          administrativeReason: body.reason,
          state: 'APPLIED',
        },
      },
      expectedVersion: body.expectedVersion,
      purpose: body.purpose,
      surveyReference,
    });
    if (result === 'ALREADY_SET') {
      throw new UnprocessableEntityException({ code: 'SURVEY_PURPOSE_ALREADY_SET' });
    }
    await this.auditRejectedConflict(result, context, 'SURVEY_PURPOSE_CORRECTED', surveyReference);
    throwForSurveyMutation(result);
    return { purpose: body.purpose };
  }

  public async removeSurvey(
    surveyReference: string,
    body: VersionPreconditionDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const removedAt = new Date();
    const result = await this.repository.removeSurvey({
      audit: audit(
        context,
        'SURVEY_PERMANENT_REMOVAL_COMPLETED',
        'SurveyTemplate',
        surveyReference,
        'REMOVED',
      ),
      expectedVersion: body.expectedVersion,
      qrAudit: audit(
        context,
        'QR_SOURCES_RETIRED_BY_SURVEY_REMOVAL',
        'QrSource',
        surveyReference,
        'RETIRED',
      ),
      removedAt,
      removedById: context.principal.internalUserId,
      surveyReference,
    });
    await this.auditRejectedConflict(
      result,
      context,
      'SURVEY_PERMANENT_REMOVAL_FAILED',
      surveyReference,
    );
    throwForSurveyMutation(result);
  }

  public async createDraft(
    surveyReference: string,
    body: CreateDraftDto,
    context: SurveyRequestContext,
  ): Promise<{ readonly reference: string }> {
    const draftReference = randomUUID();
    const result = await this.repository.createDraftFromPublished({
      audit: audit(context, 'SURVEY_DRAFT_CREATED', 'SurveyTemplate', surveyReference),
      createdAt: new Date(),
      createdById: context.principal.internalUserId,
      draftReference,
      expectedSurveyVersion: body.expectedSurveyVersion,
      sourceVersionReference: body.sourceVersionReference,
      surveyReference,
    });
    await this.auditRejectedConflict(result, context, 'SURVEY_DRAFT_CREATED', surveyReference);
    throwForSurveyMutation(result);
    return { reference: draftReference };
  }

  public async addQuestion(
    versionReference: string,
    body: CreateQuestionDto,
    context: SurveyRequestContext,
  ): Promise<{ readonly reference: string }> {
    const draft = await this.requireDraft(versionReference);
    if (draft.version !== body.expectedVersion) {
      await this.appendRejectedConflict(context, 'SURVEY_QUESTION_CREATED', versionReference);
      throwForSurveyMutation('CONFLICT');
    }
    this.validateQuestionInput(body);
    if (draft.questions.some((question) => question.code === body.code)) {
      throwForSurveyMutation('DUPLICATE');
    }
    const reference = randomUUID();
    const question: SurveyQuestionContract = {
      code: body.code,
      displayOrder: nextQuestionOrder(draft.questions),
      options: body.options.map((option, index) => ({
        code: option.code,
        displayOrder: index + 1,
        isOther: option.isOther,
        reference: randomUUID(),
        translations: option.translations,
      })),
      ...(body.ratingConfiguration === undefined
        ? {}
        : { ratingConfiguration: body.ratingConfiguration }),
      reference,
      required: body.required,
      translations: body.translations,
      type: body.type,
      version: 1,
    };
    await this.save(
      { ...draft, questions: [...draft.questions, question] },
      body.expectedVersion,
      audit(context, 'SURVEY_QUESTION_CREATED', 'SurveyQuestion', reference),
    );
    return { reference };
  }

  public async updateQuestion(
    versionReference: string,
    questionReference: string,
    body: UpdateQuestionDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const draft = await this.requireDraft(versionReference);
    if (draft.version !== body.expectedVersion) {
      await this.appendRejectedConflict(context, 'SURVEY_QUESTION_UPDATED', questionReference);
      throwForSurveyMutation('CONFLICT');
    }
    this.validateQuestionInput(body);
    const current = draft.questions.find((question) => question.reference === questionReference);
    if (current === undefined) throw new NotFoundException('Question was not found.');
    if (current.version !== body.expectedQuestionVersion) {
      await this.appendRejectedConflict(context, 'SURVEY_QUESTION_UPDATED', questionReference);
      throwForSurveyMutation('CONFLICT');
    }
    if (
      draft.questions.some(
        (question) => question.reference !== questionReference && question.code === body.code,
      )
    ) {
      throwForSurveyMutation('DUPLICATE');
    }
    const questions = draft.questions.map((question) =>
      question.reference === questionReference
        ? {
            code: body.code,
            displayOrder: question.displayOrder,
            options: body.options.map((option, index) => ({
              code: option.code,
              displayOrder: index + 1,
              isOther: option.isOther,
              reference: current.options[index]?.reference ?? randomUUID(),
              translations: option.translations,
            })),
            ...(body.ratingConfiguration === undefined
              ? {}
              : { ratingConfiguration: body.ratingConfiguration }),
            reference: question.reference,
            required: body.required,
            translations: body.translations,
            type: body.type,
            version: question.version + 1,
          }
        : question,
    );
    await this.save(
      { ...draft, questions },
      body.expectedVersion,
      audit(context, 'SURVEY_QUESTION_UPDATED', 'SurveyQuestion', questionReference),
    );
  }

  public async removeQuestion(
    versionReference: string,
    questionReference: string,
    body: VersionPreconditionDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const draft = await this.requireDraft(versionReference);
    if (!draft.questions.some((question) => question.reference === questionReference)) {
      throw new NotFoundException('Question was not found.');
    }
    const questions = draft.questions
      .filter((question) => question.reference !== questionReference)
      .map((question, index) => ({ ...question, displayOrder: index + 1 }));
    const { conditionalPolicy: _conditionalPolicy, ...draftWithoutPolicy } = draft;
    void _conditionalPolicy;
    const nextDraft =
      draft.conditionalPolicy?.targetQuestionReference === questionReference ||
      draft.conditionalPolicy?.structuredReasonQuestionReference === questionReference
        ? { ...draftWithoutPolicy, questions }
        : { ...draft, questions };
    await this.save(
      nextDraft,
      body.expectedVersion,
      audit(context, 'SURVEY_QUESTION_REMOVED', 'SurveyQuestion', questionReference),
    );
  }

  public async reorderQuestions(
    versionReference: string,
    body: ReorderQuestionsDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const draft = await this.requireDraft(versionReference);
    const requested = new Set(body.questionReferences);
    if (
      requested.size !== body.questionReferences.length ||
      requested.size !== draft.questions.length ||
      draft.questions.some((question) => !requested.has(question.reference))
    ) {
      throw new UnprocessableEntityException('Question order must contain every question once.');
    }
    const byReference = new Map(draft.questions.map((question) => [question.reference, question]));
    const questions = body.questionReferences.map((reference, index) => {
      const question = byReference.get(reference);
      if (question === undefined) {
        throw new UnprocessableEntityException('Question order contains an unknown question.');
      }
      return { ...question, displayOrder: index + 1 };
    });
    await this.save(
      { ...draft, questions },
      body.expectedVersion,
      audit(context, 'SURVEY_QUESTIONS_REORDERED', 'SurveyVersion', versionReference),
    );
  }

  public async updateTranslation(
    versionReference: string,
    locale: Locale,
    body: SurveyTranslationDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const draft = await this.requireDraft(versionReference);
    for (const [field, value] of Object.entries(body)) {
      if (field !== 'expectedVersion' && value !== undefined)
        assertManagedContent(String(value), field);
    }
    const translation: SurveyTranslationContract = {
      ...(body.completionInstructions === undefined
        ? {}
        : { completionInstructions: body.completionInstructions }),
      ...(body.description === undefined ? {} : { description: body.description }),
      ...(body.introductoryText === undefined ? {} : { introductoryText: body.introductoryText }),
      locale,
      lowRatingValidationMessage: body.lowRatingValidationMessage,
      thankYouMessage: body.thankYouMessage,
      title: body.title,
    };
    await this.save(
      {
        ...draft,
        translations: [...draft.translations.filter((item) => item.locale !== locale), translation],
      },
      body.expectedVersion,
      audit(context, 'SURVEY_TRANSLATION_UPDATED', 'SurveyVersion', versionReference),
    );
  }

  public async updatePolicy(
    versionReference: string,
    body: ConditionalPolicyDto,
    context: SurveyRequestContext,
  ): Promise<void> {
    const draft = await this.requireDraft(versionReference);
    const target = draft.questions.find(
      (question) => question.reference === body.targetQuestionReference,
    );
    if (target?.type !== 'FREE_TEXT') {
      throw new UnprocessableEntityException(
        'Conditional policy requires a draft free-text target.',
      );
    }
    const structuredReasonCandidates = draft.questions.filter(
      (question) => question.type === 'SINGLE_CHOICE',
    );
    const structuredReason =
      body.structuredReasonQuestionReference === undefined
        ? structuredReasonCandidates.length === 1
          ? structuredReasonCandidates[0]
          : undefined
        : structuredReasonCandidates.find(
            (question) => question.reference === body.structuredReasonQuestionReference,
          );
    if (structuredReason?.type !== 'SINGLE_CHOICE') {
      throw new UnprocessableEntityException(
        'Conditional policy requires a draft single-choice structured reason.',
      );
    }
    const policy: SurveyConditionalPolicyContract = {
      effect: body.effect,
      maximumCharacters: body.maximumCharacters,
      minimumCharacters: body.minimumCharacters,
      minimumWords: body.minimumWords,
      operator: body.operator,
      targetQuestionReference: body.targetQuestionReference,
      structuredReasonQuestionReference: structuredReason.reference,
      threshold: body.threshold,
      triggerScope: body.triggerScope,
      version: (draft.conditionalPolicy?.version ?? 0) + 1,
    };
    await this.save(
      { ...draft, conditionalPolicy: policy },
      body.expectedVersion,
      audit(context, 'SURVEY_POLICY_UPDATED', 'SurveyVersion', versionReference),
    );
  }

  public async validate(
    versionReference: string,
    context: SurveyRequestContext,
  ): Promise<SurveyReadinessResult> {
    const draft = await this.requireVersion(versionReference);
    const result = validateSurveyDraft(draft);
    await this.repository.appendSurveyAudit(
      audit(
        context,
        'SURVEY_VALIDATION_EXECUTED',
        'SurveyVersion',
        versionReference,
        result.ready ? 'READY' : 'NOT_READY',
      ),
    );
    return result;
  }

  public async publish(
    versionReference: string,
    body: PublishSurveyDto,
    context: SurveyRequestContext,
  ): Promise<{
    readonly contentHash: string;
    readonly reference: string;
    readonly status: 'PUBLISHED';
  }> {
    const draft = await this.requireDraft(versionReference);
    const readiness = validateSurveyDraft(draft);
    if (!readiness.ready) {
      throw new UnprocessableEntityException({
        code: 'SURVEY_NOT_READY',
        issues: readiness.issues,
      });
    }
    const contentHash = surveyContentHash(draft);
    const result = await this.repository.publishDraft({
      audit: audit(context, 'SURVEY_PUBLISHED', 'SurveyVersion', versionReference),
      contentHash,
      expectedVersion: body.expectedVersion,
      ...(body.note === undefined ? {} : { note: body.note }),
      publishedAt: new Date(),
      publishedById: context.principal.internalUserId,
      versionReference,
    });
    await this.auditRejectedConflict(result, context, 'SURVEY_PUBLISHED', versionReference);
    throwForSurveyMutation(result);
    return { contentHash, reference: versionReference, status: 'PUBLISHED' as const };
  }

  private async requireVersion(reference: string): Promise<SurveyVersionContract> {
    const version = await this.repository.findVersion(reference);
    if (version === undefined) throw new NotFoundException('Survey version was not found.');
    return version;
  }

  private async requireDraft(reference: string): Promise<SurveyVersionContract> {
    const draft = await this.requireVersion(reference);
    try {
      assertDraft(draft);
      return draft;
    } catch (error: unknown) {
      return rethrowSurveyDomainError(error);
    }
  }

  private validateQuestionInput(body: CreateQuestionDto): void {
    assertMachineCode(body.code, 'questionCode');
    for (const translation of body.translations) {
      assertManagedContent(translation.text, 'questionText');
      if (translation.helpText !== undefined)
        assertManagedContent(translation.helpText, 'helpText');
    }
    if (body.type === 'RATING' && body.ratingConfiguration === undefined) {
      throw new UnprocessableEntityException('Rating configuration is required.');
    }
    if (body.type !== 'RATING' && body.ratingConfiguration !== undefined) {
      throw new UnprocessableEntityException('Rating configuration is not allowed.');
    }
    if (body.ratingConfiguration !== undefined) {
      const labelKeys = new Set<string>();
      for (const label of body.ratingConfiguration.labels) {
        assertManagedContent(label.label, 'ratingLabel');
        const key = `${label.locale}:${String(label.value)}`;
        if (labelKeys.has(key)) {
          throw new UnprocessableEntityException('Duplicate rating label.');
        }
        labelKeys.add(key);
      }
    }
    if (body.type === 'SINGLE_CHOICE' && body.options.length < 2) {
      throw new UnprocessableEntityException(
        'Single-choice questions require at least two options.',
      );
    }
    if (body.type !== 'SINGLE_CHOICE' && body.options.length > 0) {
      throw new UnprocessableEntityException(
        'Options are only allowed for single-choice questions.',
      );
    }
    const locales = new Set(body.translations.map((translation) => translation.locale));
    if (locales.size !== body.translations.length) {
      throw new UnprocessableEntityException('Duplicate question locale.');
    }
    const optionCodes = new Set<string>();
    for (const option of body.options) {
      assertMachineCode(option.code, 'optionCode');
      if (optionCodes.has(option.code))
        throw new UnprocessableEntityException('Duplicate option code.');
      optionCodes.add(option.code);
      for (const translation of option.translations)
        assertManagedContent(translation.label, 'optionLabel');
    }
  }

  private async save(
    draft: SurveyVersionContract,
    expectedVersion: number,
    mutationAudit: SurveyAuditInput,
  ): Promise<void> {
    const result = await this.repository.saveDraft({
      audit: mutationAudit,
      draft,
      expectedVersion,
      savedAt: new Date(),
    });
    if (result === 'CONFLICT') await this.appendRejectedConflictFromAudit(mutationAudit);
    throwForSurveyMutation(result);
  }

  private async auditRejectedConflict(
    result: SurveyMutationResult,
    context: SurveyRequestContext,
    attemptedAction: string,
    targetId?: string,
  ): Promise<void> {
    if (result === 'CONFLICT') {
      await this.appendRejectedConflictFromAudit(
        audit(context, attemptedAction, 'SurveyVersion', targetId),
      );
    }
  }

  private async appendRejectedConflict(
    context: SurveyRequestContext,
    attemptedAction: string,
    targetId?: string,
  ): Promise<void> {
    await this.appendRejectedConflictFromAudit(
      audit(context, attemptedAction, 'SurveyVersion', targetId),
    );
  }

  private async appendRejectedConflictFromAudit(attempt: SurveyAuditInput): Promise<void> {
    await this.repository.appendSurveyAudit({
      ...attempt,
      action: 'SURVEY_ADMIN_CONFLICT_REJECTED',
      eventId: randomUUID(),
      outcome: 'DENIED',
      reasonCode: 'STALE_WRITE',
      safeMetadata: { attemptedAction: attempt.action, state: 'REJECTED' },
    });
  }
}
