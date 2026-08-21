// @vitest-environment jsdom

import type { Locale, PublicRoomLandingDescriptor } from '@medar/types';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Page from './[publicSourceReference]/page';
import { roomLandingCopy } from './room-landing-copy';

const reference = `qrs_${'r'.repeat(43)}`;
const descriptor = (
  locale: Locale,
  survey: 'AVAILABLE' | 'UNAVAILABLE' = 'AVAILABLE',
): PublicRoomLandingDescriptor => ({
  capabilities: { facilityIssue: { state: 'AVAILABLE' }, survey: { state: survey } },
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
    expect(screen.getByRole('link', { name: roomLandingCopy[locale].report })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      locale === 'en'
        ? 'not for medical emergencies'
        : locale === 'tr'
          ? 'tıbbi acil durumlar'
          : 'للطوارئ الطبية',
    );
  });

  it('exposes the issue flow and disables an unavailable survey', async () => {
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
    expect(screen.getByRole('link', { name: 'Report a room problem' })).toHaveAttribute(
      'href',
      `/p/${reference}/issues?locale=en`,
    );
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
