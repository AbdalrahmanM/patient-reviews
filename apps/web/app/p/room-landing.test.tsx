// @vitest-environment jsdom

import type { Locale, PublicRoomLandingDescriptor } from '@medar/types';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Page from './[publicSourceReference]/page';

const reference = `qrs_${'r'.repeat(43)}`;
const descriptor = (
  locale: Locale,
  survey: 'AVAILABLE' | 'UNAVAILABLE' = 'AVAILABLE',
): PublicRoomLandingDescriptor => ({
  capabilities: { facilityIssue: { state: 'COMING_SOON' }, survey: { state: survey } },
  direction: locale === 'ar' ? 'rtl' : 'ltr',
  display: { building: 'A', floor: '3', hospital: 'Medar Hospital', room: '303' },
  kind: 'ROOM',
  locale,
  publicSourceReference: reference,
});

beforeEach(() => {
  process.env['NEXT_PUBLIC_API_BASE_URL'] = 'https://api.example.test';
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('public Room landing', () => {
  it.each([
    ['tr', 'ltr', 'Deneyiminizi değerlendirin'],
    ['ar', 'rtl', 'قيّم تجربتك'],
    ['en', 'ltr', 'Evaluate your experience'],
  ] as const)('renders the safe %s landing in %s direction', async (locale, direction, action) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: descriptor(locale) }), { status: 200 }),
    );
    const view = await Page({
      params: Promise.resolve({ publicSourceReference: reference }),
      searchParams: Promise.resolve({ locale }),
    });
    const { container } = render(view);
    expect(container.querySelector('main')).toHaveAttribute('dir', direction);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('303');
    expect(screen.getByRole('link', { name: action })).toHaveAttribute(
      'href',
      `/survey/${reference}?locale=${locale}`,
    );
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(
      screen.getByText(
        locale === 'en'
          ? 'Coming soon'
          : locale === 'tr'
            ? 'Yakında kullanıma açılacak'
            : 'سيتوفر قريبًا',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      locale === 'en'
        ? 'not for medical emergencies'
        : locale === 'tr'
          ? 'tıbbi acil durumlar'
          : 'للطوارئ الطبية',
    );
  });

  it('does not expose an actionable issue control and disables an unavailable survey', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: descriptor('en', 'UNAVAILABLE') }), { status: 200 }),
    );
    render(
      await Page({
        params: Promise.resolve({ publicSourceReference: reference }),
        searchParams: Promise.resolve({ locale: 'en' }),
      }),
    );
    expect(
      screen.queryByRole('link', { name: 'Evaluate your experience' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /room problem/iu })).not.toBeInTheDocument();
    expect(
      screen.getByText('Report a room problem').closest('[aria-disabled="true"]'),
    ).not.toBeNull();
  });

  it('renders one generic unavailable state for invalid or inactive sources', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 404 }));
    render(
      await Page({
        params: Promise.resolve({ publicSourceReference: 'invalid' }),
        searchParams: Promise.resolve({ locale: 'en' }),
      }),
    );
    expect(
      screen.getByRole('heading', { name: 'This service point is unavailable' }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/suspended|retired|database|owner|machine/iu);
  });
});
