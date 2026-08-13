import { parseWebPublicEnvironment } from '@medar/config';
import type { Locale, PublicSurveyManifest } from '@medar/types';
import type { Metadata } from 'next';
import Image from 'next/image';
import type { ReactElement } from 'react';

import { PublicSurvey } from './public-survey';

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Medar Survey',
};
const locales = ['tr', 'ar', 'en'] as const;
const isLocale = (value: string | string[] | undefined): value is Locale =>
  typeof value === 'string' && locales.some((item) => item === value);
const unavailable: Readonly<Record<Locale, { readonly heading: string; readonly body: string }>> = {
  en: {
    heading: 'Survey unavailable',
    body: 'Scan the current QR code or ask staff for assistance.',
  },
  tr: {
    heading: 'Anket kullanılamıyor',
    body: 'Güncel QR kodunu tarayın veya personelden yardım isteyin.',
  },
  ar: {
    heading: 'الاستبيان غير متاح',
    body: 'امسح رمز QR الحالي أو اطلب المساعدة من الموظفين.',
  },
};
export default async function Page({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly publicSourceReference: string }>;
  readonly searchParams: Promise<{ readonly locale?: string | string[] }>;
}): Promise<ReactElement> {
  const [{ publicSourceReference }, query] = await Promise.all([params, searchParams]);
  const locale: Locale = isLocale(query.locale) ? query.locale : 'tr';
  const baseUrl = parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL;
  let manifest: PublicSurveyManifest | undefined;
  try {
    const response = await fetch(
      `${baseUrl}/api/v1/public/survey-sources/${encodeURIComponent(publicSourceReference)}?locale=${locale}`,
      { cache: 'no-store', credentials: 'omit', headers: { accept: 'application/json' } },
    );
    if (response.ok) {
      const payload = (await response.json()) as { readonly data?: PublicSurveyManifest };
      manifest = payload.data;
    }
  } catch {
    manifest = undefined;
  }
  if (manifest === undefined)
    return (
      <main className="unavailable-page" dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}>
        <header className="unavailable-brand">
          <Image
            alt="Özel Medar Hastanesi"
            className="public-survey-logo"
            height={61}
            priority
            src="/brand/medar-logo.png"
            width={220}
          />
        </header>
        <section className="unavailable-card">
          <span aria-hidden="true" className="unavailable-icon">
            <svg viewBox="0 0 24 24">
              <path d="M12 3 5.5 5.8v4.5c0 4.6 2.8 8.8 6.5 10.3 3.7-1.5 6.5-5.7 6.5-10.3V5.8L12 3Zm0 3.1 3.5 1.5v2.7c0 3-1.6 5.9-3.5 7.2-1.9-1.3-3.5-4.2-3.5-7.2V7.6L12 6.1Z" />
            </svg>
          </span>
          <h1>{unavailable[locale].heading}</h1>
          <p>{unavailable[locale].body}</p>
          <nav aria-label="Language">
            {locales.map((item) => (
              <a
                aria-current={locale === item ? 'page' : undefined}
                href={`?locale=${item}`}
                key={item}
              >
                {item.toUpperCase()}
              </a>
            ))}
          </nav>
        </section>
      </main>
    );
  return <PublicSurvey apiBaseUrl={baseUrl} manifest={manifest} />;
}
