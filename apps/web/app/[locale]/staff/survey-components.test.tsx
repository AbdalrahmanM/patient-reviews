// @vitest-environment jsdom

import { getSurveyUiMessages } from '@medar/localization';
import type {
  QrSourceDetailContract,
  SurveyDetailContract,
  SurveyVersionContract,
} from '@medar/types';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QrDetail } from './qr-sources/[sourceReference]/qr-detail';
import { QrList } from './qr-sources/qr-list';
import type { SurveyAdministrationApi } from './survey-api';
import { SurveyEditor } from './surveys/[surveyReference]/survey-editor';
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
  it('renders bounded survey results, filters locally, and exposes create', async () => {
    context.api = {
      surveys: vi.fn().mockResolvedValue({ items: [survey], nextCursor: undefined }),
    };
    render(<SurveyList />);
    expect(await screen.findByRole('heading', { name: 'synthetic_survey' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create survey' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'absent' } });
    expect(screen.getByText('No surveys match these filters.')).toBeInTheDocument();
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
        latestPublishedVersionReference: publishedReference,
      }),
    };

    render(<SurveyEditor surveyReference={surveyReference} />);

    expect(await screen.findByRole('option', { name: 'Cardiology' })).toBeInTheDocument();
    expect(screen.queryByText(contextReference)).not.toBeInTheDocument();
    expect(context.api.governedContexts).toHaveBeenCalledWith('en');
  });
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
    context.api = { qrSources: vi.fn().mockResolvedValue({ items: [qr] }) };
    render(<QrList />);
    expect(await screen.findByRole('heading', { name: 'synthetic_qr' })).toBeInTheDocument();
    expect(screen.getAllByText('ACTIVE')).toHaveLength(2);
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
    expect(screen.getByRole('combobox')).not.toHaveDisplayValue(/Synthetic/u);
    fireEvent.click(screen.getByRole('button', { name: 'Rotate public URL' }));
    await waitFor(() => {
      expect(rotate).toHaveBeenCalledWith(boundQr.reference, 2);
    });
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
    fireEvent.change(await screen.findByRole('combobox'), {
      target: { value: publishedReference },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rebind to published version' }));
    await waitFor(() => {
      expect(bind).toHaveBeenCalledWith(
        boundQr.reference,
        publishedReference,
        boundQr.currentBinding?.context,
        'SURVEY_VERSION_CHANGE',
        2,
      );
    });
    expect(context.api.qrSource).toHaveBeenCalledTimes(2);
  });
});
