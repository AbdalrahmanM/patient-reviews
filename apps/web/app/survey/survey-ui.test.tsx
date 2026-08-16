// @vitest-environment jsdom

import type { PublicSurveyManifest } from '@medar/types';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getSurveyUiMessages } from '../../../../packages/localization/src/survey-ui';

import { PublicSurvey } from './[publicSourceReference]/public-survey';

const manifest = (locale: 'tr' | 'ar' | 'en'): PublicSurveyManifest => ({
  category: 'SERVICE',
  conditionalCommentPolicy: {
    maximumCharacters: 1000,
    minimumCharacters: 20,
    minimumWords: 4,
    targetQuestionCode: 'comment',
    threshold: 3,
  },
  direction: locale === 'ar' ? 'rtl' : 'ltr',
  locale,
  lowRatingValidationMessage: 'Explain the low score.',
  publicSourceReference: 'qrs_public_synthetic_reference',
  publishedAt: new Date('2026-08-04T12:00:00Z'),
  questions: [
    {
      code: 'rating',
      options: [],
      ratingLabels: [1, 2, 3, 4, 5].map((value) => ({ label: `${String(value)} of 5`, value })),
      required: true,
      text: 'Synthetic rating',
      type: 'RATING',
    },
    {
      code: 'reason',
      options: [{ code: 'other', isOther: true, label: 'Other' }],
      ratingLabels: [],
      required: true,
      text: 'Synthetic reason',
      type: 'SINGLE_CHOICE',
    },
    {
      code: 'comment',
      options: [],
      ratingLabels: [],
      required: true,
      text: 'Synthetic comment',
      type: 'FREE_TEXT',
    },
  ],
  surveyVersionReference: '55555555-5555-4555-8555-555555555555',
  thankYouMessage: 'Synthetic thanks',
  title: 'Synthetic survey',
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ data: { submissionAvailability: { status: 'AVAILABLE' } } }), {
      status: 200,
    }),
  );
});

describe('public survey submission UX', () => {
  it.each([
    ['tr', 'ltr'],
    ['en', 'ltr'],
    ['ar', 'rtl'],
  ] as const)(
    'renders %s using %s direction and exposes all language choices',
    async (locale, direction) => {
      const { container } = render(<PublicSurvey manifest={manifest(locale)} />);
      await screen.findByRole('button', {
        name:
          locale === 'en'
            ? 'Submit answers'
            : locale === 'tr'
              ? 'Yanıtları gönder'
              : 'إرسال الإجابات',
      });
      expect(container.querySelector('main')).toHaveAttribute('dir', direction);
      expect(
        screen.getByRole('heading', { level: 1, name: 'Synthetic survey' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Özel Medar Hastanesi' })).toHaveAttribute(
        'src',
        expect.stringContaining('medar-logo.png'),
      );
      expect(screen.getAllByRole('link')).toHaveLength(3);
    },
  );

  it('enables submission for complete high-score answers without a conditional comment', async () => {
    render(<PublicSurvey manifest={manifest('en')} />);
    const submit = await screen.findByRole('button', { name: 'Submit answers' });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: /5 of 5/u }));
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    expect(screen.queryByRole('group', { name: /Synthetic comment/u })).not.toBeInTheDocument();
    expect(submit).toBeEnabled();
  });

  it('requires a valid conditional comment only while a low score is selected', async () => {
    render(<PublicSurvey manifest={manifest('en')} />);
    const submit = await screen.findByRole('button', { name: 'Submit answers' });
    fireEvent.click(screen.getByRole('radio', { name: /3 of 5/u }));
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    expect(screen.getByRole('group', { name: /Synthetic comment/u })).toBeInTheDocument();
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'The staff explained everything very clearly' },
    });
    expect(submit).toBeEnabled();
    fireEvent.click(screen.getByRole('radio', { name: /4 of 5/u }));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(submit).toBeEnabled();
  });

  it('submits rating, choice, and conditional comment once and clears sensitive local state', async () => {
    const request = vi.mocked(globalThis.fetch);
    request
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: { submissionAvailability: { status: 'AVAILABLE' } } }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { cooldownExpiresAt: '2026-08-16T12:15:00.000Z' } }), {
          status: 200,
        }),
      );
    render(<PublicSurvey manifest={manifest('en')} />);
    await screen.findByRole('button', { name: 'Submit answers' });
    expect(screen.queryByRole('group', { name: /Synthetic comment/u })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /2 of 5/u }));
    expect(screen.getByRole('group', { name: /Synthetic comment/u })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Synthetic local comment only' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit answers' }));
    await waitFor(() => {
      expect(request).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('Thank you. Your response was received.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit answers' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('renders rating labels in numeric order even when the contract arrives out of order', async () => {
    const value = manifest('en');
    const rating = value.questions[0];
    if (rating === undefined) throw new Error('Rating fixture is missing.');
    render(
      <PublicSurvey
        manifest={{
          ...value,
          questions: [
            {
              ...rating,
              ratingLabels: [3, 4, 5, 1, 2].map((score) => ({
                label: `${String(score)} of 5`,
                value: score,
              })),
            },
            ...value.questions.slice(1),
          ],
        }}
      />,
    );
    await screen.findByRole('button', { name: 'Submit answers' });
    expect(
      screen
        .getAllByRole('radio')
        .slice(0, 5)
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['1', '2', '3', '4', '5']);
  });

  it('provides complete localized administration dictionaries and Arabic copy', () => {
    expect(getSurveyUiMessages('tr').surveys).not.toBe(getSurveyUiMessages('en').surveys);
    expect(getSurveyUiMessages('ar').surveyUnavailable).not.toBe(
      getSurveyUiMessages('en').surveyUnavailable,
    );
  });

  it.each([
    [
      'tr',
      'Teşekkür ederiz. Bu QR kaynağı için kısa süre önce bir değerlendirme gönderdiniz. Yaklaşık 12 dakika sonra yeniden değerlendirme gönderebilirsiniz.',
    ],
    [
      'ar',
      'شكرًا لك. لقد أرسلت تقييمًا مؤخرًا من هذا الرمز. يمكنك إرسال تقييم جديد بعد حوالي 12 دقيقة.',
    ],
    [
      'en',
      'Thank you. You recently submitted an evaluation from this QR source. You can submit another evaluation in approximately 12 minutes.',
    ],
  ] as const)(
    'keeps the refreshed %s form unavailable during cooldown',
    async (locale, message) => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              submissionAvailability: {
                cooldownExpiresAt: new Date(Date.now() + 12 * 60_000).toISOString(),
                retryAfterSeconds: 720,
                status: 'COOLDOWN',
              },
            },
          }),
          { status: 200 },
        ),
      );
      render(<PublicSurvey manifest={manifest(locale)} />);
      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    },
  );
});
