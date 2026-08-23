import type { SurveyRepository, SurveyVersionContract } from '@medar/types';
import { describe, expect, it, vi } from 'vitest';

import { createApiValidationPipe } from '../bootstrap';

import { ConditionalPolicyDto, CorrectSurveyPurposeDto, CreateSurveyDto } from './survey.dto';
import { SurveyService, type SurveyRequestContext } from './survey.service';

const versionReference = '11111111-1111-4111-8111-111111111111';
const surveyReference = '22222222-2222-4222-8222-222222222222';
const commentReference = '33333333-3333-4333-8333-333333333333';
const reasonReference = '44444444-4444-4444-8444-444444444444';

const draft = (): SurveyVersionContract => ({
  createdAt: new Date('2026-08-11T00:00:00.000Z'),
  questions: [
    {
      code: 'reason',
      displayOrder: 1,
      options: [],
      reference: reasonReference,
      required: false,
      translations: [],
      type: 'SINGLE_CHOICE',
      version: 1,
    },
    {
      code: 'comment',
      displayOrder: 2,
      options: [],
      reference: commentReference,
      required: false,
      translations: [],
      type: 'FREE_TEXT',
      version: 1,
    },
  ],
  reference: versionReference,
  status: 'DRAFT',
  surveyReference,
  translations: [],
  updatedAt: new Date('2026-08-11T00:00:00.000Z'),
  version: 14,
  versionNumber: 1,
});

const context: SurveyRequestContext = {
  correlationId: 'correlation',
  principal: {
    authenticationStrength: 'STANDARD',
    externalIdentityId: '55555555-5555-4555-8555-555555555555',
    internalUserId: '66666666-6666-4666-8666-666666666666',
    kind: 'VERIFIED_INTERNAL',
  },
  requestId: 'request',
};

const policy = {
  effect: 'REQUIRE_FREE_TEXT' as const,
  expectedVersion: 14,
  maximumCharacters: 1000 as const,
  minimumCharacters: 20 as const,
  minimumWords: 4 as const,
  operator: 'LESS_THAN_OR_EQUAL' as const,
  targetQuestionReference: commentReference,
  threshold: 3 as const,
  triggerScope: 'ANY_RATING' as const,
};

describe('survey policy service', () => {
  it('validates purpose corrections and emits safe old/new audit metadata', async () => {
    await expect(
      createApiValidationPipe().transform(
        { expectedVersion: 3, purpose: 'ROOM_EXPERIENCE', reason: 'Owner-approved repair' },
        { data: '', metatype: CorrectSurveyPurposeDto, type: 'body' },
      ),
    ).resolves.toMatchObject({ purpose: 'ROOM_EXPERIENCE' });
    await expect(
      createApiValidationPipe().transform(
        { expectedVersion: 3, purpose: 'ROOM', reason: 'Invalid' },
        { data: '', metatype: CorrectSurveyPurposeDto, type: 'body' },
      ),
    ).rejects.toThrow();

    const correctSurveyPurpose = vi
      .fn<SurveyRepository['correctSurveyPurpose']>()
      .mockResolvedValue('APPLIED');
    const findSurvey = vi.fn<SurveyRepository['findSurvey']>().mockResolvedValue({
      category: 'SERVICE',
      createdAt: new Date(),
      machineCode: 'room_test',
      purpose: 'GENERAL',
      reference: surveyReference,
      status: 'ACTIVE',
      updatedAt: new Date(),
      version: 3,
      versions: [],
    });
    const repository = { correctSurveyPurpose, findSurvey } as unknown as SurveyRepository;
    await new SurveyService(repository).correctPurpose(
      surveyReference,
      { expectedVersion: 3, purpose: 'ROOM_EXPERIENCE', reason: 'Owner-approved repair' },
      context,
    );
    const input = correctSurveyPurpose.mock.calls[0]?.[0];
    expect(input?.audit.action).toBe('SURVEY_PURPOSE_CORRECTED');
    expect(input?.audit.safeMetadata).toMatchObject({
      newPurpose: 'ROOM_EXPERIENCE',
      oldPurpose: 'GENERAL',
      administrativeReason: 'Owner-approved repair',
    });
  });

  it('returns a typed condition when the purpose is already set', async () => {
    const repository = {
      correctSurveyPurpose: vi.fn().mockResolvedValue('ALREADY_SET'),
      findSurvey: vi.fn().mockResolvedValue({ purpose: 'ROOM_EXPERIENCE' }),
    } as unknown as SurveyRepository;
    await expect(
      new SurveyService(repository).correctPurpose(
        surveyReference,
        { expectedVersion: 3, purpose: 'ROOM_EXPERIENCE', reason: 'Verification' },
        context,
      ),
    ).rejects.toMatchObject({ response: { code: 'SURVEY_PURPOSE_ALREADY_SET' } });
  });
  it('defaults generic creation to GENERAL and persists explicit Room purpose', async () => {
    await expect(
      createApiValidationPipe().transform(
        { category: 'SERVICE', machineCode: 'generic_service' },
        { data: '', metatype: CreateSurveyDto, type: 'body' },
      ),
    ).resolves.toMatchObject({ purpose: 'GENERAL' });

    const createSurvey = vi.fn<SurveyRepository['createSurvey']>().mockResolvedValue('APPLIED');
    const repository = { createSurvey } as unknown as SurveyRepository;
    await new SurveyService(repository).createSurvey(
      { category: 'SERVICE', machineCode: 'abc123', purpose: 'ROOM_EXPERIENCE' },
      context,
    );
    expect(createSurvey.mock.calls[0]?.[0].purpose).toBe('ROOM_EXPERIENCE');
  });

  it('rejects unsupported survey purpose values at the validation boundary', async () => {
    await expect(
      createApiValidationPipe().transform(
        { category: 'SERVICE', machineCode: 'invalid_purpose', purpose: 'ROOM' },
        { data: '', metatype: CreateSurveyDto, type: 'body' },
      ),
    ).rejects.toThrow();
  });

  it('archives without deleting survey history and records an audit mutation', async () => {
    const archiveSurvey = vi.fn<SurveyRepository['archiveSurvey']>().mockResolvedValue('APPLIED');
    const repository = { archiveSurvey } as unknown as SurveyRepository;

    await new SurveyService(repository).archiveSurvey(
      surveyReference,
      { expectedVersion: 7 },
      context,
    );

    const input = archiveSurvey.mock.calls[0]?.[0];
    expect(input?.audit.action).toBe('SURVEY_ARCHIVED');
    expect(input?.expectedVersion).toBe(7);
    expect(input?.surveyReference).toBe(surveyReference);
  });

  it('permanently removes only through the governed repository mutation with QR audit coverage', async () => {
    const removeSurvey = vi.fn<SurveyRepository['removeSurvey']>().mockResolvedValue('APPLIED');
    const repository = { removeSurvey } as unknown as SurveyRepository;
    await new SurveyService(repository).removeSurvey(
      surveyReference,
      { expectedVersion: 8 },
      context,
    );
    const input = removeSurvey.mock.calls[0]?.[0];
    expect(input?.audit.action).toBe('SURVEY_PERMANENT_REMOVAL_COMPLETED');
    expect(input?.qrAudit.action).toBe('QR_SOURCES_RETIRED_BY_SURVEY_REMOVAL');
    expect(input?.expectedVersion).toBe(8);
  });

  it('accepts the reproduced legacy request at the strict HTTP validation boundary', async () => {
    await expect(
      createApiValidationPipe().transform(policy, {
        data: '',
        metatype: ConditionalPolicyDto,
        type: 'body',
      }),
    ).resolves.toMatchObject(policy);
  });

  it.each([
    ['current request', { ...policy, structuredReasonQuestionReference: reasonReference }],
    ['legacy request that reproduced INVALID_REQUEST', policy],
  ])('persists both designations from the %s', async (_name, body) => {
    const saveDraft = vi.fn<SurveyRepository['saveDraft']>().mockResolvedValue('APPLIED');
    const repository = {
      findVersion: vi.fn<SurveyRepository['findVersion']>().mockResolvedValue(draft()),
      saveDraft,
    } as unknown as SurveyRepository;

    await new SurveyService(repository).updatePolicy(versionReference, body, context);

    const saved = saveDraft.mock.calls[0]?.[0];
    expect(saved?.expectedVersion).toBe(14);
    expect(saved?.draft.conditionalPolicy).toMatchObject({
      structuredReasonQuestionReference: reasonReference,
      targetQuestionReference: commentReference,
    });
  });
});
