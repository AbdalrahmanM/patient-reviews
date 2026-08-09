import { parseWebPublicEnvironment } from '@medar/config';
import type { Locale, PublicSurveyManifest } from '@medar/types';
import type { Metadata } from 'next';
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
        <div className="public-brand">
          <span aria-hidden="true">M</span>
          <strong>Medar</strong>
        </div>
        <section>
          <h1>{unavailable[locale].heading}</h1>
          <p>{unavailable[locale].body}</p>
          <nav>
            {locales.map((item) => (
              <a href={`?locale=${item}`} key={item}>
                {item.toUpperCase()}
              </a>
            ))}
          </nav>
        </section>
      </main>
    );
  return <PublicSurvey apiBaseUrl={baseUrl} manifest={manifest} />;
}
