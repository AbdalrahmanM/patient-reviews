// @vitest-environment jsdom

import { getSurveyUiMessages } from '@medar/localization';
import type {
  QrSourceDetailContract,
  QrSourceSummaryContract,
  SurveyDetailContract,
  SurveyVersionContract,
} from '@medar/types';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QrDetail } from './qr-sources/[sourceReference]/qr-detail';
import { QrList } from './qr-sources/qr-list';
import { SurveyApiError, type SurveyAdministrationApi } from './survey-api';
import { SurveyEditor } from './surveys/[surveyReference]/survey-editor';
import NewSurveyPage from './surveys/new/page';
import { RoomSurveyList } from './surveys/rooms/room-survey-list';
import { SurveyList } from './surveys/survey-list';

const context: {
  api: Partial<SurveyAdministrationApi>;
  locale: 'en';
  messages: ReturnType<typeof getSurveyUiMessages>;
} = { api: {}, locale: 'en', messages: getSurveyUiMessages('en') };
vi.mock('./survey-shell', () => ({ useSurveyContext: () => context }));

const surveyReference = '11111111-1111-4111-8111-111111111111';
const draftReference = '22222222-2222-4222-8222-222222222222';
const questionReference = '33333333-3333-4333-8333-333333333333';
const publishedReference = '66666666-6666-4666-8666-666666666666';
const survey: SurveyDetailContract = {
  category: 'SERVICE',
  createdAt: new Date('2026-08-04T12:00:00Z'),
  draftVersionReference: draftReference,
  machineCode: 'synthetic_survey',
  purpose: 'GENERAL',
  reference: surveyReference,
  status: 'ACTIVE',
  updatedAt: new Date('2026-08-04T12:00:00Z'),
  version: 1,
  versions: [
    {
      createdAt: new Date('2026-08-04T12:00:00Z'),
      reference: draftReference,
      status: 'DRAFT',
      updatedAt: new Date('2026-08-04T12:00:00Z'),
      version: 1,
      versionNumber: 1,
    },
    {
      createdAt: new Date('2026-08-03T12:00:00Z'),
      publishedAt: new Date('2026-08-03T13:00:00Z'),
      reference: publishedReference,
      status: 'PUBLISHED',
      updatedAt: new Date('2026-08-03T13:00:00Z'),
      version: 2,
      versionNumber: 2,
    },
  ],
};
const draft: SurveyVersionContract = {
  createdAt: new Date('2026-08-04T12:00:00Z'),
  questions: [
    {
      code: 'rating_one',
      displayOrder: 1,
      options: [],
      ratingConfiguration: { labels: [], maximum: 5, minimum: 1 },
      reference: questionReference,
      required: true,
      translations: [
        { locale: 'tr', text: 'Sentetik soru' },
        { locale: 'ar', text: 'سؤال اصطناعي' },
        { locale: 'en', text: 'Synthetic question' },
      ],
      type: 'RATING',
      version: 1,
    },
    {
      code: 'comment',
      displayOrder: 2,
      options: [],
      reference: '44444444-4444-4444-8444-444444444444',
      required: true,
      translations: [
        { locale: 'tr', text: 'Sentetik yorum' },
        { locale: 'ar', text: 'تعليق اصطناعي' },
        { locale: 'en', text: 'Synthetic comment' },
      ],
      type: 'FREE_TEXT',
      version: 1,
    },
  ],
  reference: draftReference,
  status: 'DRAFT',
  surveyReference,
  translations: [
    {
      locale: 'tr',
      lowRatingValidationMessage: 'Açıklayın',
      thankYouMessage: 'Teşekkürler',
      title: 'Sentetik',
    },
    {
      locale: 'ar',
      lowRatingValidationMessage: 'اشرح',
      thankYouMessage: 'شكراً',
      title: 'اصطناعي',
    },
    {
      locale: 'en',
      lowRatingValidationMessage: 'Explain',
      thankYouMessage: 'Thanks',
      title: 'Synthetic',
    },
  ],
  updatedAt: new Date('2026-08-04T12:00:00Z'),
  version: 1,
  versionNumber: 1,
};
const published: SurveyVersionContract = {
  ...draft,
  publishedAt: new Date('2026-08-03T13:00:00Z'),
  reference: publishedReference,
  status: 'PUBLISHED',
  version: 2,
  versionNumber: 2,
};

afterEach(() => {
  cleanup();
  context.api = {};
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('survey administration components', () => {
  it('shows a specific safe message when the survey machine code is already used', async () => {
    context.api = {
      createSurvey: vi.fn().mockRejectedValue(new SurveyApiError('duplicate', 409)),
    };
    render(<NewSurveyPage />);

    fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: 'test01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This machine code is already in use.',
    );
    expect(screen.queryByText('The requested information could not be loaded safely.')).toBeNull();
  });

  it('renders bounded survey results, filters locally, and exposes create', async () => {
    const archived = {
      ...survey,
      draftVersionReference: undefined,
      machineCode: 'archived_survey',
      reference: '99999999-9999-4999-8999-999999999999',
      status: 'ARCHIVED' as const,
    };
    const removeSurvey = vi.fn().mockResolvedValue({ status: 'REMOVED' });
    context.api = {
      removeSurvey,
      surveys: vi
        .fn()
        .mockResolvedValueOnce({ items: [survey, archived], nextCursor: undefined })
        .mockResolvedValue({ items: [survey], nextCursor: undefined }),
    };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<SurveyList />);
    expect(await screen.findByRole('heading', { name: 'synthetic_survey' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Active surveys' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Archived surveys' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete permanently' })).toBeEnabled();
    expect(screen.getAllByRole('button', { name: 'Delete permanently' })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Create survey' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Room experience surveys' })).toHaveAttribute(
      'href',
      '/en/staff/surveys/rooms',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => {
      expect(removeSurvey).toHaveBeenCalledWith(archived.reference, archived.version);
      expect(screen.queryByRole('heading', { name: 'archived_survey' })).not.toBeInTheDocument();
    });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'absent' } });
    expect(screen.getByText('No active surveys match these filters.')).toBeInTheDocument();
    expect(screen.getByText('No archived surveys match these filters.')).toBeInTheDocument();
  });
  it('renders the empty state when all Surveys are GENERAL', async () => {
    context.api = {
      surveys: vi.fn().mockResolvedValue({ items: [survey] }),
      qrSources: vi.fn().mockResolvedValue({ items: [] }),
      governedContexts: vi.fn().mockResolvedValue([]),
    };
    render(<RoomSurveyList />);
    expect(await screen.findByText('No Room experience survey found.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows one Room survey serving multiple Room QR sources', async () => {
    const roomSurvey = {
      ...survey,
      machineCode: 'room_test',
      latestPublishedVersionReference: publishedReference,
      purpose: 'ROOM_EXPERIENCE' as const,
    };
    context.api = {
      surveys: vi.fn().mockResolvedValue({
        items: [
          roomSurvey,
          {
            ...survey,
            machineCode: 'room_experience_fake',
            reference: '11111111-1111-4111-8111-111111111198',
          },
        ],
      }),
      qrSources: vi.fn().mockResolvedValue({
        items: [
          {
            reference: '77777777-7777-4777-8777-777777777771',
            machineCode: 'room_301',
            status: 'ACTIVE',
            version: 1,
            currentPlacement: {
              contextReference: '88888888-8888-4888-8888-888888888881',
              contextType: 'ROOM',
              placedAt: new Date(),
            },
            currentBinding: {
              surveyVersionReference: publishedReference,
              boundAt: new Date(),
              context: {},
            },
          },
          {
            reference: '77777777-7777-4777-8777-777777777772',
            machineCode: 'room_302',
            status: 'ACTIVE',
            version: 1,
            currentPlacement: {
              contextReference: '88888888-8888-4888-8888-888888888882',
              contextType: 'ROOM',
              placedAt: new Date(),
            },
            currentBinding: {
              surveyVersionReference: publishedReference,
              boundAt: new Date(),
              context: {},
            },
          },
        ],
      }),
      governedContexts: vi.fn().mockResolvedValue([
        {
          reference: '88888888-8888-4888-8888-888888888881',
          type: 'ROOM',
          code: 'room_301',
          label: 'Room 301',
          displayCode: '301',
          path: 'Room 301',
          active: true,
          nameAr: '301',
          nameEn: 'Room 301',
          nameTr: 'Oda 301',
          version: 1,
        },
        {
          reference: '88888888-8888-4888-8888-888888888882',
          type: 'ROOM',
          code: 'room_302',
          label: 'Room 302',
          displayCode: '302',
          path: 'Room 302',
          active: true,
          nameAr: '302',
          nameEn: 'Room 302',
          nameTr: 'Oda 302',
          version: 1,
        },
      ]),
    };
    render(<RoomSurveyList />);
    expect(await screen.findByRole('heading', { name: 'room_test' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'room_experience_fake' })).not.toBeInTheDocument();
    expect(screen.getByText('301 · 302')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit questions' })).toHaveAttribute(
      'href',
      `/en/staff/surveys/${surveyReference}?roomExperience=1`,
    );
    expect(context.api.qrSources).toHaveBeenCalledWith('?limit=50');
    expect(context.api.surveys).toHaveBeenCalledWith('?status=ACTIVE&limit=50');
    expect(context.api.qrSources).not.toHaveBeenCalledWith(expect.stringContaining('limit=100'));
    expect(context.api.surveys).not.toHaveBeenCalledWith(expect.stringContaining('limit=100'));
  });

  it('loads and deduplicates a Room survey beyond the first 50 active Surveys', async () => {
    const firstPage = Array.from({ length: 50 }, (_, index) => ({
      ...survey,
      machineCode: `active_survey_${String(index)}`,
      reference: `11111111-1111-4111-8111-${String(index).padStart(12, '0')}`,
    }));
    const laterRoomSurvey = {
      ...survey,
      machineCode: 'abc123',
      reference: '11111111-1111-4111-8111-111111111199',
      latestPublishedVersionReference: publishedReference,
      purpose: 'ROOM_EXPERIENCE' as const,
    };
    const surveys = vi
      .fn()
      .mockResolvedValueOnce({ items: firstPage, nextCursor: firstPage[49]?.reference })
      .mockResolvedValueOnce({ items: [laterRoomSurvey, laterRoomSurvey] });
    context.api = {
      surveys,
      qrSources: vi.fn().mockResolvedValue({ items: [] }),
      governedContexts: vi.fn().mockResolvedValue([]),
    };

    render(<RoomSurveyList />);

    expect(await screen.findByRole('heading', { name: 'abc123' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: 'abc123' })).toHaveLength(1);
    expect(surveys).toHaveBeenNthCalledWith(1, '?status=ACTIVE&limit=50');
    expect(surveys).toHaveBeenNthCalledWith(
      2,
      `?status=ACTIVE&limit=50&cursor=${encodeURIComponent(firstPage[49]?.reference ?? '')}`,
    );
    expect(surveys).toHaveBeenCalledTimes(2);
    expect(surveys).not.toHaveBeenCalledWith(expect.stringContaining('limit=100'));
  });

  it.each([
    ['Survey', 'surveys'],
    ['QR source', 'qrSources'],
  ] as const)('fails safely when a %s pagination cursor repeats', async (_label, method) => {
    const repeatedCursor = '99999999-9999-4999-8999-999999999999';
    const repeating = vi.fn().mockResolvedValue({ items: [], nextCursor: repeatedCursor });
    context.api = {
      surveys:
        method === 'surveys'
          ? repeating
          : vi.fn().mockResolvedValue({ items: [], nextCursor: undefined }),
      qrSources:
        method === 'qrSources'
          ? repeating
          : vi.fn().mockResolvedValue({ items: [], nextCursor: undefined }),
      governedContexts: vi.fn().mockResolvedValue([]),
    };

    render(<RoomSurveyList />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The requested information could not be loaded safely.',
    );
    expect(repeating).toHaveBeenCalledTimes(2);
  });

  it('loads Room distributions beyond the first 50 QR sources without duplicates', async () => {
    const laterRoomReference = '88888888-8888-4888-8888-888888888899';
    const laterSource = {
      reference: '77777777-7777-4777-8777-777777777799',
      machineCode: 'room_399',
      status: 'ACTIVE' as const,
      version: 1,
      currentPlacement: {
        contextReference: laterRoomReference,
        contextType: 'ROOM' as const,
        placedAt: new Date(),
      },
      currentBinding: {
        surveyVersionReference: publishedReference,
        boundAt: new Date(),
        context: {},
      },
    };
    const firstPage = Array.from({ length: 50 }, (_, index) => ({
      ...laterSource,
      currentBinding: undefined,
      machineCode: `unbound_${String(index)}`,
      reference: `77777777-7777-4777-8777-${String(index).padStart(12, '0')}`,
    }));
    const qrSources = vi
      .fn()
      .mockResolvedValueOnce({ items: firstPage, nextCursor: firstPage[49]?.reference })
      .mockResolvedValueOnce({ items: [laterSource, laterSource] });
    context.api = {
      surveys: vi.fn().mockResolvedValue({
        items: [
          {
            ...survey,
            machineCode: 'room_experience_01',
            latestPublishedVersionReference: publishedReference,
            purpose: 'ROOM_EXPERIENCE',
          },
        ],
      }),
      qrSources,
      governedContexts: vi.fn().mockResolvedValue([
        {
          reference: laterRoomReference,
          type: 'ROOM',
          code: 'room_399',
          label: 'Room 399',
          displayCode: '399',
          path: 'Room 399',
          active: true,
          nameAr: '399',
          nameEn: 'Room 399',
          nameTr: 'Oda 399',
          version: 1,
        },
      ]),
    };

    render(<RoomSurveyList />);

    expect(await screen.findByText('399')).toBeInTheDocument();
    expect(screen.getByText('Room distributions').nextElementSibling).toHaveTextContent('1');
    expect(qrSources).toHaveBeenNthCalledWith(1, '?limit=50');
    expect(qrSources).toHaveBeenNthCalledWith(
      2,
      `?limit=50&cursor=${encodeURIComponent(firstPage[49]?.reference ?? '')}`,
    );
    expect(qrSources).not.toHaveBeenCalledWith(expect.stringContaining('limit=100'));
    expect(qrSources).toHaveBeenCalledTimes(2);
  });

  it('keeps archived survey removal in place and offers step-up without replay', async () => {
    const archived = {
      ...survey,
      draftVersionReference: undefined,
      machineCode: 'archived_survey',
      reference: '99999999-9999-4999-8999-999999999999',
      status: 'ARCHIVED' as const,
    };
    const removeSurvey = vi.fn().mockRejectedValue(new SurveyApiError('step-up', 403));
    context.api = {
      removeSurvey,
      surveys: vi.fn().mockResolvedValue({ items: [archived], nextCursor: undefined }),
    };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<SurveyList />);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete permanently' }));
    expect(
      await screen.findByRole('button', { name: 'Verify with Microsoft' }),
    ).toBeInTheDocument();
    expect(removeSurvey).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'archived_survey' })).toBeInTheDocument();
  });

  it('renders translation editors, readiness, confirmation, and keyboard reorder controls', async () => {
    const reorder = vi.fn().mockResolvedValue({});
    const publish = vi.fn().mockResolvedValue({});
    context.api = {
      publish,
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      reorder,
      survey: vi.fn().mockResolvedValue(survey),
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'synthetic_survey' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: /TR|AR|EN/u })).toHaveLength(3);
    expect(screen.getByRole('button', { name: /Move down: rating_one/u })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: /Move down: rating_one/u }));
    await waitFor(() => {
      expect(reorder).toHaveBeenCalledWith(
        draftReference,
        [draft.questions[1]?.reference, draft.questions[0]?.reference],
        1,
      );
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));
    await waitFor(() => {
      expect(publish).toHaveBeenCalled();
    });
  });

  it('shows Room distribution UX from persisted purpose independent of machine code', async () => {
    context.api = {
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue({
        ...survey,
        latestPublishedVersionReference: publishedReference,
        machineCode: 'abc123',
        purpose: 'ROOM_EXPERIENCE',
      }),
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);
    expect(await screen.findByRole('link', { name: 'Manage room distribution' })).toBeVisible();
  });

  it('does not show Room distribution UX for a GENERAL survey with a Room-like code', async () => {
    context.api = {
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue({
        ...survey,
        latestPublishedVersionReference: publishedReference,
        machineCode: 'room_experience_fake',
      }),
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);
    await screen.findByRole('heading', { level: 1, name: 'room_experience_fake' });
    expect(
      screen.queryByRole('link', { name: 'Manage room distribution' }),
    ).not.toBeInTheDocument();
  });

  it('adds localized choice options beyond two and preserves the two-option minimum', async () => {
    const addQuestion = vi.fn().mockResolvedValue({ status: 'UPDATED' });
    context.api = {
      addQuestion,
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue(survey),
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add question' }));
    const form = screen.getByRole('group', { name: 'Basic information' }).closest('form');
    if (form === null) throw new Error('Question creation form is missing.');
    fireEvent.change(within(form).getByLabelText('Code'), { target: { value: 'choice_test' } });
    fireEvent.change(within(form).getByLabelText('Type'), { target: { value: 'SINGLE_CHOICE' } });
    const optionGroup = within(form).getByRole('group', { name: 'Choice options' });
    expect(within(optionGroup).getAllByLabelText('Option code')).toHaveLength(2);
    expect(
      within(optionGroup)
        .getAllByRole('button', { name: 'Remove' })
        .every((button) => (button as HTMLButtonElement).disabled),
    ).toBe(true);
    fireEvent.click(within(optionGroup).getByRole('button', { name: 'Add option' }));
    expect(within(optionGroup).getAllByLabelText('Option code')).toHaveLength(3);
    const optionCards = within(optionGroup).getAllByRole('article');
    const third = optionCards[2];
    if (third === undefined) throw new Error('Third option card is missing.');
    fireEvent.change(within(third).getByLabelText('TR'), { target: { value: 'Üçüncü' } });
    fireEvent.change(within(third).getByLabelText('AR'), { target: { value: 'الثالث' } });
    fireEvent.change(within(third).getByLabelText('EN'), { target: { value: 'Third' } });
    expect(within(third).getByLabelText('TR')).toHaveValue('Üçüncü');
    fireEvent.click(within(third).getByRole('button', { name: 'Remove' }));
    expect(within(optionGroup).getAllByLabelText('Option code')).toHaveLength(2);
  });

  it('persists each locale from its editor state and refreshes optimistic versions sequentially', async () => {
    const versions = [1, 2, 3, 4].map((version) => ({ ...draft, version }));
    const updateTranslation = vi
      .fn<SurveyAdministrationApi['updateTranslation']>()
      .mockResolvedValue({ status: 'UPDATED' });
    context.api = {
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue(survey),
      updateTranslation,
      version: vi
        .fn()
        .mockResolvedValueOnce(versions[0])
        .mockResolvedValueOnce(versions[1])
        .mockResolvedValueOnce(versions[2])
        .mockResolvedValueOnce(versions[3]),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);

    const values = {
      tr: ['TR title', 'TR description', 'TR intro', 'TR thanks', 'TR validation'],
      ar: ['عنوان عربي', 'وصف عربي', 'مقدمة عربية', 'شكرا', 'تحقق عربي'],
      en: ['EN title', 'EN description', 'EN intro', 'EN thanks', 'EN validation'],
    } as const;
    const fieldNames = [
      'Title',
      'Description',
      'Introductory text',
      'Thank-you message',
      'Low-rating validation message',
    ] as const;

    for (const [index, editorLocale] of (['tr', 'ar', 'en'] as const).entries()) {
      const save = await screen.findByRole('button', {
        name: `Save ${editorLocale.toUpperCase()}`,
      });
      const form = save.closest('form');
      if (form === null) throw new Error(`Missing ${editorLocale} translation form.`);
      fieldNames.forEach((fieldName, fieldIndex) => {
        fireEvent.change(within(form).getByLabelText(fieldName), {
          target: { value: values[editorLocale][fieldIndex] },
        });
      });
      fireEvent.click(save);
      await waitFor(() => {
        expect(updateTranslation).toHaveBeenCalledTimes(index + 1);
      });
    }

    (['tr', 'ar', 'en'] as const).forEach((editorLocale, index) => {
      expect(updateTranslation).toHaveBeenNthCalledWith(index + 1, draftReference, editorLocale, {
        description: values[editorLocale][1],
        expectedVersion: index + 1,
        introductoryText: values[editorLocale][2],
        lowRatingValidationMessage: values[editorLocale][4],
        thankYouMessage: values[editorLocale][3],
        title: values[editorLocale][0],
      });
    });
    const payloads = updateTranslation.mock.calls.map((call) => call[2]);
    payloads.forEach((payload) => {
      expect(Object.keys(payload)).not.toContain('locale');
    });
    expect(JSON.stringify(payloads)).not.toContain(survey.machineCode);
  });

  it('keeps a missing translation empty and never displays an API error body as content', async () => {
    const serializedError = JSON.stringify({
      code: 'NOT_FOUND',
      message: 'The requested translation was not found.',
    });
    context.api = {
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: false }),
      survey: vi.fn().mockResolvedValue(survey),
      version: vi.fn().mockResolvedValue({
        ...draft,
        translations: draft.translations.filter((translation) => translation.locale !== 'ar'),
      }),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);

    const save = await screen.findByRole('button', { name: 'Save AR' });
    const form = save.closest('form');
    if (form === null) throw new Error('Missing AR translation form.');
    within(form)
      .getAllByRole('textbox')
      .forEach((field) => expect(field).toHaveValue(''));
    expect(screen.queryByDisplayValue(serializedError)).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(survey.machineCode)).not.toBeInTheDocument();
  });

  it('keeps question edits on the existing question mutation path', async () => {
    const updateQuestion = vi
      .fn<SurveyAdministrationApi['updateQuestion']>()
      .mockResolvedValue({ status: 'UPDATED' });
    context.api = {
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue(survey),
      updateQuestion,
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);

    const questionHeading = await screen.findByRole('heading', { name: 'rating_one' });
    const card = questionHeading.closest('article');
    if (card === null) throw new Error('Missing rating question card.');
    fireEvent.change(within(card).getByLabelText('EN'), {
      target: { value: 'Updated question only' },
    });
    fireEvent.click(within(card).getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(updateQuestion).toHaveBeenCalledTimes(1);
    });
    const call = updateQuestion.mock.calls[0];
    expect(call?.[0]).toBe(draftReference);
    expect(call?.[1]).toBe(1);
    expect(call?.[2].code).toBe('rating_one');
    expect(call?.[2].translations.find((translation) => translation.locale === 'en')?.text).toBe(
      'Updated question only',
    );
  });

  it('deletes a question only through the editable draft mutation path', async () => {
    const deleteQuestion = vi.fn().mockResolvedValue({ status: 'UPDATED' });
    context.api = {
      deleteQuestion,
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue(survey),
      version: vi.fn().mockResolvedValue(draft),
    };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<SurveyEditor surveyReference={surveyReference} />);
    const questionHeading = await screen.findByRole('heading', { name: 'rating_one' });
    const card = questionHeading.closest('article');
    if (card === null) throw new Error('Missing rating question card.');
    fireEvent.click(within(card).getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(deleteQuestion).toHaveBeenCalledWith(draftReference, questionReference, draft.version);
    });
  });

  it('persists both low-rating designations, reloads them, and revalidates authoritatively', async () => {
    const commentReference = '44444444-4444-4444-8444-444444444444';
    const reasonReference = '55555555-5555-4555-8555-555555555555';
    const ratingQuestion = draft.questions[0];
    const commentQuestion = draft.questions[1];
    if (ratingQuestion === undefined || commentQuestion === undefined)
      throw new Error('Survey fixture questions are missing.');
    const reasonQuestion = {
      code: 'test6',
      displayOrder: 2,
      options: [
        {
          code: 'reason_one',
          displayOrder: 1,
          isOther: false,
          reference: '77777777-7777-4777-8777-777777777777',
          translations: [
            { label: 'TR reason', locale: 'tr' as const },
            { label: 'AR reason', locale: 'ar' as const },
            { label: 'EN reason', locale: 'en' as const },
          ],
        },
        {
          code: 'other',
          displayOrder: 2,
          isOther: true,
          reference: '88888888-8888-4888-8888-888888888888',
          translations: [
            { label: 'TR other', locale: 'tr' as const },
            { label: 'AR other', locale: 'ar' as const },
            { label: 'EN other', locale: 'en' as const },
          ],
        },
      ],
      reference: reasonReference,
      required: false,
      translations: draft.questions[0]?.translations ?? [],
      type: 'SINGLE_CHOICE' as const,
      version: 1,
    };
    const designated = {
      ...draft,
      conditionalPolicy: {
        effect: 'REQUIRE_FREE_TEXT' as const,
        maximumCharacters: 1000 as const,
        minimumCharacters: 20 as const,
        minimumWords: 4 as const,
        operator: 'LESS_THAN_OR_EQUAL' as const,
        structuredReasonQuestionReference: reasonReference,
        targetQuestionReference: commentReference,
        threshold: 3,
        triggerScope: 'ANY_RATING' as const,
        version: 1,
      },
      questions: [ratingQuestion, reasonQuestion, commentQuestion],
      version: 2,
    } satisfies SurveyVersionContract;
    const updatePolicy = vi.fn().mockResolvedValue({ status: 'UPDATED' });
    const readiness = vi
      .fn()
      .mockResolvedValueOnce({
        issues: [{ code: 'MISSING_STRUCTURED_REASON_QUESTION' }],
        ready: false,
      })
      .mockResolvedValue({ issues: [], ready: true });
    context.api = {
      readiness,
      survey: vi.fn().mockResolvedValue(survey),
      updatePolicy,
      version: vi
        .fn()
        .mockResolvedValueOnce({ ...designated, conditionalPolicy: undefined, version: 1 })
        .mockResolvedValue(designated),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);

    expect(
      await screen.findByText('Select a structured low-rating reason question.'),
    ).toBeInTheDocument();
    const reasonCard = screen.getByRole('heading', { name: 'test6' }).closest('article');
    if (reasonCard === null) throw new Error('Structured reason editor is missing.');
    expect(within(reasonCard).getAllByLabelText('Option code')).toHaveLength(2);
    fireEvent.click(within(reasonCard).getByRole('button', { name: 'Add option' }));
    expect(within(reasonCard).getAllByLabelText('Option code')).toHaveLength(3);
    fireEvent.click(within(reasonCard).getByRole('button', { name: 'Move option_3 up' }));
    expect(within(reasonCard).getAllByLabelText('Option code')[1]).toHaveValue('option_3');
    fireEvent.click(screen.getByRole('button', { name: 'Save policy' }));
    await waitFor(() => {
      expect(updatePolicy).toHaveBeenCalledWith(
        draftReference,
        commentReference,
        reasonReference,
        1,
      );
      expect(screen.getByText('Ready to publish')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Validate again' }));
    await waitFor(() => {
      expect(readiness).toHaveBeenCalledTimes(3);
    });
  });

  it('archives an old pilot survey with confirmation and preserves read-only history', async () => {
    const archiveSurvey = vi.fn().mockResolvedValue({ status: 'ARCHIVED' });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    context.api = {
      archiveSurvey,
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi
        .fn()
        .mockResolvedValueOnce(survey)
        .mockResolvedValue({ ...survey, status: 'ARCHIVED' }),
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Archive survey' }));
    await waitFor(() => {
      expect(archiveSurvey).toHaveBeenCalledWith(surveyReference, 1);
      expect(screen.getByText('ARCHIVED')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Version history' })).toBeInTheDocument();
  });

  it('offers step-up for protected survey archival without automatically replaying it', async () => {
    const archiveSurvey = vi.fn().mockRejectedValue(new SurveyApiError('step-up', 403));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    context.api = {
      archiveSurvey,
      readiness: vi.fn().mockResolvedValue({ issues: [], ready: true }),
      survey: vi.fn().mockResolvedValue(survey),
      version: vi.fn().mockResolvedValue(draft),
    };
    render(<SurveyEditor surveyReference={surveyReference} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Archive survey' }));
    expect(
      await screen.findByRole('button', { name: 'Verify with Microsoft' }),
    ).toBeInTheDocument();
    expect(archiveSurvey).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('ACTIVE').length).toBeGreaterThan(0);
  });

  it('offers localized governed distribution labels without exposing raw references', async () => {
    const contextReference = '77777777-7777-4777-8777-777777777777';
    context.api = {
      governedContexts: vi
        .fn()
        .mockResolvedValue([
          { label: 'Cardiology', reference: contextReference, type: 'DEPARTMENT' },
        ]),
      qrSources: vi.fn().mockResolvedValue({ items: [], nextCursor: undefined }),
      survey: vi.fn().mockResolvedValue({
        ...survey,
        draftVersionReference: undefined,
        machineCode: 'archived_survey',
        latestPublishedVersionReference: publishedReference,
      }),
    };

    render(<SurveyEditor surveyReference={surveyReference} />);

    expect(
      await screen.findByRole('option', { name: 'Cardiology — DEPARTMENT' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(contextReference)).not.toBeInTheDocument();
    expect(context.api.governedContexts).toHaveBeenCalledWith('en');
  });

  it('projects multiple current Room QR bindings for one published Survey version', async () => {
    const room301 = '77777777-7777-4777-8777-777777777301';
    const room302 = '77777777-7777-4777-8777-777777777302';
    const binding = {
      context: {},
      effectiveFrom: new Date('2026-08-22T08:00:00Z'),
      reason: 'INITIAL_ASSIGNMENT' as const,
      surveyVersionReference: publishedReference,
    };
    const source = (roomReference: string, suffix: string): QrSourceSummaryContract => ({
      createdAt: new Date('2026-08-22T08:00:00Z'),
      currentBinding: { ...binding, context: { contextReference: roomReference } },
      currentPlacement: { contextReference: roomReference, contextType: 'ROOM' as const },
      machineCode: `room_qr_generated_${suffix}`,
      publicReference: `qrs_${suffix.padEnd(43, 'a')}`,
      reference: `55555555-5555-4555-8555-555555555${suffix}`,
      status: 'ACTIVE' as const,
      updatedAt: new Date('2026-08-22T08:00:00Z'),
      version: 1,
    });
    context.api = {
      governedContexts: vi.fn().mockResolvedValue([
        {
          label: 'Room 301',
          path: 'MEDAR Hospital / Building A / Floor 3 / Room 301',
          reference: room301,
          type: 'ROOM',
        },
        {
          label: 'Room 302',
          path: 'MEDAR Hospital / Building A / Floor 3 / Room 302',
          reference: room302,
          type: 'ROOM',
        },
      ]),
      qrSources: vi.fn().mockResolvedValue({
        items: [source(room301, '301'), source(room302, '302')],
      }),
      survey: vi.fn().mockResolvedValue({
        ...survey,
        draftVersionReference: undefined,
        latestPublishedVersionReference: publishedReference,
      }),
    };

    render(<SurveyEditor surveyReference={surveyReference} />);

    expect(await screen.findByText('Used by 2 current QR distributions.')).toBeInTheDocument();
    expect(screen.getByText('DISTRIBUTED')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'MEDAR Hospital / Building A / Floor 3 / Room 301',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'MEDAR Hospital / Building A / Floor 3 / Room 302',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText('NOT CONFIGURED')).not.toBeInTheDocument();
  });

  it.each([
    ['ACTIVE', 'Used by 1 current QR distribution.'],
    ['INACTIVE', 'Used by 1 current QR distribution.'],
    ['SUSPENDED', 'Used by 1 current QR distribution.'],
    ['RETIRED', 'This survey has no active QR access.'],
  ] as const)(
    'communicates authoritative %s QR availability separately from survey status',
    async (status, message) => {
      const source = {
        canonicalUrl: 'https://survey.example/survey/qrs_survey_public_reference',
        createdAt: new Date('2026-08-04T12:00:00Z'),
        currentBinding: {
          context: { locationReference: '44444444-4444-4444-8444-444444444444' },
          effectiveFrom: new Date('2026-08-04T12:00:00Z'),
          reason: 'INITIAL_ASSIGNMENT' as const,
          surveyVersionReference: publishedReference,
        },
        machineCode: 'synthetic_survey_pilot',
        publicReference: 'qrs_survey_public_reference',
        reference: '55555555-5555-4555-8555-555555555555',
        status,
        updatedAt: new Date('2026-08-04T12:00:00Z'),
        version: 2,
      };
      context.api = {
        artifact: vi.fn().mockRejectedValue(new Error('artifact unavailable in component test')),
        governedContexts: vi.fn().mockResolvedValue([]),
        qrSource: vi.fn().mockResolvedValue(source),
        qrSources: vi.fn().mockResolvedValue({ items: [source], nextCursor: undefined }),
        survey: vi.fn().mockResolvedValue({
          ...survey,
          draftVersionReference: undefined,
          latestPublishedVersionReference: publishedReference,
        }),
      };

      render(<SurveyEditor surveyReference={surveyReference} />);

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.getByText('QR status')).toBeInTheDocument();
      expect(screen.getAllByText('ACTIVE')).not.toHaveLength(0);
      expect(screen.getByRole('heading', { name: 'synthetic_survey' })).toBeInTheDocument();
    },
  );
});

describe('QR administration components', () => {
  const qr: QrSourceDetailContract & { readonly canonicalUrl: string } = {
    canonicalUrl: 'https://survey.example/survey/qrs_synthetic_public_reference',
    createdAt: new Date('2026-08-04T12:00:00Z'),
    machineCode: 'synthetic_qr',
    publicReference: 'qrs_synthetic_public_reference',
    reference: '55555555-5555-4555-8555-555555555555',
    status: 'ACTIVE',
    updatedAt: new Date('2026-08-04T12:00:00Z'),
    version: 2,
  };
  it('renders QR list and lifecycle status', async () => {
    context.api = {
      governedContexts: vi.fn().mockResolvedValue([]),
      qrSources: vi.fn().mockResolvedValue({ items: [qr] }),
    };
    render(<QrList />);
    expect(await screen.findByRole('heading', { name: 'synthetic_qr' })).toBeInTheDocument();
    expect(screen.getAllByText('ACTIVE')).toHaveLength(2);
  });
  it('uses the localized Room path as the primary label and keeps machine code secondary', async () => {
    const roomReference = '77777777-7777-4777-8777-777777777777';
    const roomQr = {
      ...qr,
      currentPlacement: { contextReference: roomReference, contextType: 'ROOM' as const },
      machineCode: 'room_qr_generated_302',
    };
    context.api = {
      governedContexts: vi.fn().mockResolvedValue([
        {
          label: 'Room 302',
          path: 'MEDAR Hospital / Building A / Floor 3 / Room 302',
          reference: roomReference,
          type: 'ROOM',
        },
      ]),
      qrSources: vi.fn().mockResolvedValue({ items: [roomQr] }),
    };
    render(<QrList />);
    expect(
      await screen.findByRole('heading', {
        name: 'MEDAR Hospital / Building A / Floor 3 / Room 302',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Code: room_qr_generated_302')).toBeInTheDocument();
  });
  it('uses the same human-readable Room label on QR detail', async () => {
    const roomReference = '77777777-7777-4777-8777-777777777777';
    const roomQr = {
      ...qr,
      currentPlacement: { contextReference: roomReference, contextType: 'ROOM' as const },
      machineCode: 'room_qr_generated_302',
    };
    context.api = {
      artifact: vi.fn().mockResolvedValue(new Blob(['svg'], { type: 'image/svg+xml' })),
      governedContexts: vi.fn().mockResolvedValue([
        {
          label: 'Room 302',
          path: 'MEDAR Hospital / Building A / Floor 3 / Room 302',
          reference: roomReference,
          type: 'ROOM',
        },
      ]),
      qrBindings: vi.fn().mockResolvedValue([]),
      qrSource: vi.fn().mockResolvedValue(roomQr),
      surveys: vi.fn().mockResolvedValue({ items: [] }),
    };

    render(<QrDetail sourceReference={roomQr.reference} />);

    expect(
      await screen.findByRole('heading', {
        name: 'MEDAR Hospital / Building A / Floor 3 / Room 302',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Machine code: room_qr_generated_302')).toBeInTheDocument();
  });
  it('switches cards from navigation to accessible whole-card selection in edit mode', async () => {
    const retired = {
      ...qr,
      machineCode: 'retired_qr',
      reference: '88888888-8888-4888-8888-888888888888',
      status: 'RETIRED' as const,
    };
    context.api = {
      governedContexts: vi.fn().mockResolvedValue([]),
      qrSources: vi.fn().mockResolvedValue({ items: [qr, retired] }),
    };
    render(<QrList />);
    expect(await screen.findByRole('heading', { name: 'Active QR sources' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Out-of-service QR sources' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /synthetic_qr/u })).toHaveAttribute(
      'href',
      `/en/staff/qr-sources/${qr.reference}`,
    );
    expect(screen.getByRole('link', { name: /retired_qr/u })).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Organization / Locations' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit QR sources' }));
    expect(screen.queryByRole('link', { name: /synthetic_qr/u })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /retired_qr/u })).not.toBeInTheDocument();
    const active = screen.getByRole('button', { name: /synthetic_qr/u });
    expect(active).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(active);
    expect(screen.getByText('0 QR selected')).toBeInTheDocument();
    const eligible = screen.getByRole('button', { name: /retired_qr/u });
    expect(eligible).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(eligible);
    expect(eligible).toHaveAttribute('aria-pressed', 'true');
    expect(within(eligible).getByText('✓')).toBeInTheDocument();
    expect(within(eligible).getByText('Selected')).toBeInTheDocument();
    expect(screen.getByText('1 QR selected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove permanently' })).toBeEnabled();
    fireEvent.click(eligible);
    expect(eligible).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Remove permanently' })).toBeDisabled();
    fireEvent.click(eligible);
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(eligible).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('link', { name: /retired_qr/u })).toBeInTheDocument();
  });
  it('keeps a newly created QR visible when an older list request finishes later', async () => {
    let resolveInitial:
      ((page: { readonly items: readonly QrSourceDetailContract[] }) => void) | undefined;
    const initial = new Promise<{ readonly items: readonly QrSourceDetailContract[] }>(
      (resolve) => {
        resolveInitial = resolve;
      },
    );
    const created = { ...qr, machineCode: 'new_qr', status: 'INACTIVE' as const };
    const qrSources = vi
      .fn()
      .mockReturnValueOnce(initial)
      .mockResolvedValueOnce({ items: [created] });
    context.api = {
      createQr: vi.fn().mockResolvedValue({
        canonicalUrl: created.canonicalUrl,
        publicReference: created.publicReference,
        reference: created.reference,
        status: 'INACTIVE',
      }),
      qrSources,
      governedContexts: vi.fn().mockResolvedValue([]),
    };
    render(<QrList />);
    fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: 'new_qr' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create QR source' }));
    expect(await screen.findByRole('heading', { name: 'new_qr' })).toBeInTheDocument();
    resolveInitial?.({ items: [] });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'new_qr' })).toBeInTheDocument();
    });
  });
  it('binds an inactive source only to an explicit published version and governed context', async () => {
    const bind = vi.fn().mockResolvedValue({});
    const inactive = { ...qr, currentBinding: undefined, status: 'INACTIVE' as const };
    context.api = {
      artifact: vi.fn().mockResolvedValue(new Blob(['svg'], { type: 'image/svg+xml' })),
      bind,
      governedContexts: vi.fn().mockResolvedValue([
        {
          label: 'Cardiology',
          reference: '77777777-7777-4777-8777-777777777777',
          type: 'DEPARTMENT',
        },
      ]),
      qrBindings: vi.fn().mockResolvedValue([]),
      qrSource: vi.fn().mockResolvedValue(inactive),
      survey: vi.fn().mockResolvedValue(survey),
      surveys: vi.fn().mockResolvedValue({ items: [survey] }),
      version: vi
        .fn()
        .mockImplementation((reference: string) =>
          Promise.resolve(reference === publishedReference ? published : draft),
        ),
    };
    render(<QrDetail sourceReference={inactive.reference} />);
    expect(await screen.findByRole('button', { name: 'Activate' })).toBeDisabled();
    expect(screen.queryByRole('option', { name: /DRAFT/u })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Published survey version'), {
      target: { value: publishedReference },
    });
    fireEvent.change(screen.getByLabelText('Distribution context'), {
      target: { value: '77777777-7777-4777-8777-777777777777' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Bind published version and context' }));
    await waitFor(() => {
      expect(bind).toHaveBeenCalledWith(
        inactive.reference,
        publishedReference,
        { contextReference: '77777777-7777-4777-8777-777777777777' },
        'INITIAL_ASSIGNMENT',
        2,
      );
    });
  });
  it('offers established step-up without replaying QR creation', async () => {
    const { SurveyApiError } = await import('./survey-api');
    const createQr = vi
      .fn<SurveyAdministrationApi['createQr']>()
      .mockRejectedValue(new SurveyApiError('step-up', 403));
    context.api = {
      createQr,
      qrSources: vi.fn().mockResolvedValue({ items: [] }),
      governedContexts: vi.fn().mockResolvedValue([]),
    };
    render(<QrList />);
    await screen.findByText('No QR sources match these filters.');
    fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: 'pilot_test_3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create QR source' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Additional authentication is required for this action.',
    );
    expect(screen.getByRole('button', { name: 'Verify with Microsoft' })).toBeInTheDocument();
    expect(createQr).toHaveBeenCalledTimes(1);
  });
  it('returns from step-up with an explicit review-and-retry notice', async () => {
    window.sessionStorage.setItem('medar-step-up-complete', 'true');
    context.api = {
      governedContexts: vi.fn().mockResolvedValue([]),
      qrSources: vi.fn().mockResolvedValue({ items: [] }),
    };
    render(<QrList />);
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Review the machine code and click Create QR source again.',
    );
    expect(context.api.createQr).toBeUndefined();
    expect(window.sessionStorage.getItem('medar-step-up-complete')).toBeNull();
  });
  it('separates lifecycle from withdrawn-binding availability and loads only published choices', async () => {
    const rotate = vi.fn().mockResolvedValue({ publicReference: 'qrs_rotated' });
    const withdrawn = { ...published, status: 'WITHDRAWN' as const };
    const boundQr: QrSourceDetailContract = {
      ...qr,
      currentBinding: {
        context: { locationReference: '44444444-4444-4444-8444-444444444444' },
        effectiveFrom: new Date('2026-08-04T12:00:00Z'),
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionReference: publishedReference,
      },
    };
    context.api = {
      artifact: vi.fn().mockResolvedValue(new Blob(['svg'], { type: 'image/svg+xml' })),
      bind: vi.fn().mockResolvedValue({}),
      governedContexts: vi.fn().mockResolvedValue([
        {
          label: 'Main location',
          reference: '44444444-4444-4444-8444-444444444444',
          type: 'LOCATION',
        },
      ]),
      qrBindings: vi.fn().mockResolvedValue([boundQr.currentBinding]),
      qrSource: vi.fn().mockResolvedValue(boundQr),
      rotate,
      survey: vi.fn().mockResolvedValue(survey),
      surveys: vi.fn().mockResolvedValue({ items: [survey] }),
      version: vi.fn().mockResolvedValue(withdrawn),
    };
    const NativeUrl = URL;
    vi.stubGlobal(
      'URL',
      class extends NativeUrl {
        public static override createObjectURL = vi.fn().mockReturnValue('blob:qr');
        public static override revokeObjectURL = vi.fn();
      },
    );
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<QrDetail sourceReference={boundQr.reference} />);
    expect(
      await screen.findByText('https://survey.example/survey/qrs_synthetic_public_reference'),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('bound survey version is unavailable');
    expect(screen.getAllByText('ACTIVE')).toHaveLength(2);
    expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0);
    expect(screen.queryByText(publishedReference)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Published survey version')).not.toHaveDisplayValue(/Synthetic/u);
    fireEvent.click(screen.getByRole('button', { name: 'Rotate public URL' }));
    await waitFor(() => {
      expect(rotate).toHaveBeenCalledWith(boundQr.reference, 2);
    });
  });

  it('reloads authoritative QR state after suspend and permanent retirement', async () => {
    const transition = vi.fn().mockResolvedValue({});
    const suspended = { ...qr, status: 'SUSPENDED' as const, version: 3 };
    const retired = { ...qr, retiredAt: new Date(), status: 'RETIRED' as const, version: 4 };
    context.api = {
      artifact: vi.fn().mockResolvedValue(new Blob(['svg'], { type: 'image/svg+xml' })),
      governedContexts: vi.fn().mockResolvedValue([]),
      qrBindings: vi.fn().mockResolvedValue([]),
      qrSource: vi
        .fn()
        .mockResolvedValueOnce(qr)
        .mockResolvedValueOnce(suspended)
        .mockResolvedValueOnce(retired),
      survey: vi.fn().mockResolvedValue(survey),
      surveys: vi.fn().mockResolvedValue({ items: [survey] }),
      transition,
      version: vi.fn().mockResolvedValue(published),
    };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<QrDetail sourceReference={qr.reference} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
    await waitFor(() => {
      expect(transition).toHaveBeenCalledWith(qr.reference, 'suspend', 'ADMINISTRATIVE', 2);
      expect(screen.getAllByText('SUSPENDED')).toHaveLength(2);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retire permanently' }));
    await waitFor(() => {
      expect(transition).toHaveBeenCalledWith(qr.reference, 'retire', 'ADMINISTRATIVE', 3);
      expect(screen.getAllByText('RETIRED')).toHaveLength(2);
    });
    expect(
      screen.queryByText('The requested information could not be loaded safely.'),
    ).not.toBeInTheDocument();
  });

  it('preserves typed QR lifecycle errors and offers step-up without replay', async () => {
    const transition = vi.fn().mockRejectedValue(new SurveyApiError('step-up', 403));
    context.api = {
      artifact: vi.fn().mockResolvedValue(new Blob(['svg'], { type: 'image/svg+xml' })),
      governedContexts: vi.fn().mockResolvedValue([]),
      qrBindings: vi.fn().mockResolvedValue([]),
      qrSource: vi.fn().mockResolvedValue(qr),
      survey: vi.fn().mockResolvedValue(survey),
      surveys: vi.fn().mockResolvedValue({ items: [survey] }),
      transition,
      version: vi.fn().mockResolvedValue(published),
    };
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<QrDetail sourceReference={qr.reference} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
    expect(
      await screen.findByRole('button', { name: 'Verify with Microsoft' }),
    ).toBeInTheDocument();
    expect(transition).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('ACTIVE')).toHaveLength(2);
  });

  it('retains context when rebinding and refreshes authoritative data', async () => {
    const bind = vi.fn().mockResolvedValue({});
    const boundQr: QrSourceDetailContract = {
      ...qr,
      currentBinding: {
        context: { locationReference: '44444444-4444-4444-8444-444444444444' },
        effectiveFrom: new Date('2026-08-04T12:00:00Z'),
        reason: 'INITIAL_ASSIGNMENT',
        surveyVersionReference: publishedReference,
      },
    };
    context.api = {
      artifact: vi.fn().mockResolvedValue(new Blob(['svg'], { type: 'image/svg+xml' })),
      bind,
      governedContexts: vi.fn().mockResolvedValue([
        {
          label: 'Main location',
          reference: '44444444-4444-4444-8444-444444444444',
          type: 'LOCATION',
        },
      ]),
      qrBindings: vi.fn().mockResolvedValue([boundQr.currentBinding]),
      qrSource: vi.fn().mockResolvedValue(boundQr),
      survey: vi.fn().mockResolvedValue(survey),
      surveys: vi.fn().mockResolvedValue({ items: [survey] }),
      version: vi.fn().mockResolvedValue(published),
    };
    const NativeUrl = URL;
    vi.stubGlobal(
      'URL',
      class extends NativeUrl {
        public static override createObjectURL = vi.fn().mockReturnValue('blob:qr');
        public static override revokeObjectURL = vi.fn();
      },
    );
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<QrDetail sourceReference={boundQr.reference} />);
    fireEvent.change(await screen.findByLabelText('Published survey version'), {
      target: { value: publishedReference },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rebind to published version' }));
    await waitFor(() => {
      expect(bind).toHaveBeenCalledWith(
        boundQr.reference,
        publishedReference,
        { contextReference: '44444444-4444-4444-8444-444444444444' },
        'SURVEY_VERSION_CHANGE',
        2,
      );
    });
    expect(context.api.qrSource).toHaveBeenCalledTimes(2);
  });
});
