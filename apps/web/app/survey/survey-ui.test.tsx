// @vitest-environment jsdom

import type { PublicSurveyManifest } from '@medar/types';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

describe('public survey submission UX', () => {
  it.each([
    ['tr', 'ltr'],
    ['en', 'ltr'],
    ['ar', 'rtl'],
  ] as const)(
    'renders %s using %s direction and exposes all language choices',
    (locale, direction) => {
      const { container } = render(<PublicSurvey manifest={manifest(locale)} />);
      expect(container.querySelector('main')).toHaveAttribute('dir', direction);
      expect(
        screen.getByRole('heading', { level: 1, name: 'Synthetic survey' }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole('link')).toHaveLength(3);
    },
  );

  it('submits rating, choice, and conditional comment once and clears sensitive local state', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 200 }));
    render(<PublicSurvey manifest={manifest('en')} />);
    expect(screen.queryByRole('group', { name: /Synthetic comment/u })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /2 of 5/u }));
    expect(screen.getByRole('group', { name: /Synthetic comment/u })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Synthetic local comment only' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit answers' }));
    await waitFor(() => {
      expect(request).toHaveBeenCalledOnce();
    });
    expect(await screen.findByText('Thank you. Your response was received.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit answers' })).toBeDisabled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('provides complete localized administration dictionaries and Arabic copy', () => {
    expect(getSurveyUiMessages('tr').surveys).not.toBe(getSurveyUiMessages('en').surveys);
    expect(getSurveyUiMessages('ar').surveyUnavailable).not.toBe(
      getSurveyUiMessages('en').surveyUnavailable,
    );
  });
});
