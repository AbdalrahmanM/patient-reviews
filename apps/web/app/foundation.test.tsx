// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import LocaleLayout from './[locale]/layout';
import FoundationPage from './[locale]/page';
import { GET as getWebHealth } from './health/route';

describe('web foundation', () => {
  it.each([
    ['tr', 'Medar Hasta Deneyimi Platformu'],
    ['ar', 'منصة مدار لتجربة المرضى'],
    ['en', 'Medar Patient Experience Platform'],
  ] as const)('renders an accessible root heading for %s', async (locale, heading) => {
    render(await FoundationPage({ params: Promise.resolve({ locale }) }));

    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('renders Arabic with document-level RTL direction', async () => {
    const markup = renderToStaticMarkup(
      await LocaleLayout({ children: <p>محتوى</p>, params: Promise.resolve({ locale: 'ar' }) }),
    );

    expect(markup).toContain('<html dir="rtl" lang="ar">');
  });

  it('returns a database-independent web health response', async () => {
    const response = getWebHealth();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: { status: 'ok' } });
  });
});
