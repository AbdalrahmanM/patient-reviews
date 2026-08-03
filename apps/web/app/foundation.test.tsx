// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import LocaleLayout from './[locale]/layout';
import FoundationPage from './[locale]/page';
import AccessPendingPage from './[locale]/staff/access-pending/page';
import ReauthenticationRequiredPage from './[locale]/staff/reauthentication-required/page';
import SignInPage from './[locale]/staff/sign-in/page';
import StepUpFailedPage from './[locale]/staff/step-up-failed/page';
import { GET as getWebHealth } from './health/route';

afterEach(cleanup);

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

  it('renders localized safe step-up and reauthentication states', async () => {
    render(await StepUpFailedPage({ params: Promise.resolve({ locale: 'en' }) }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Additional verification unavailable' }),
    ).toBeInTheDocument();
    cleanup();
    render(await ReauthenticationRequiredPage({ params: Promise.resolve({ locale: 'tr' }) }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Yeniden oturum açmanız gerekiyor' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['tr', 'Personel girişi'],
    ['ar', 'دخول الموظفين'],
    ['en', 'Staff sign-in'],
  ] as const)(
    'renders localized staff sign-in without a password or role selector for %s',
    async (locale, heading) => {
      render(await SignInPage({ params: Promise.resolve({ locale }) }));
      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Microsoft/u })).toHaveAttribute(
        'href',
        expect.stringContaining(`/api/v1/auth/login?locale=${locale}`),
      );
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    },
  );

  it('renders the Arabic no-assignment state under the RTL document contract', async () => {
    render(await AccessPendingPage({ params: Promise.resolve({ locale: 'ar' }) }));
    expect(screen.getByRole('heading', { name: 'الوصول غير متاح' })).toBeInTheDocument();
    const markup = renderToStaticMarkup(
      await LocaleLayout({
        children: await AccessPendingPage({ params: Promise.resolve({ locale: 'ar' }) }),
        params: Promise.resolve({ locale: 'ar' }),
      }),
    );
    expect(markup).toContain('<html dir="rtl" lang="ar">');
  });
});
