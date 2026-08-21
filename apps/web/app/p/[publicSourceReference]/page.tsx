import { parseWebPublicEnvironment } from '@medar/config';
import type { Locale, PublicRoomLandingDescriptor } from '@medar/types';
import type { Metadata } from 'next';
import Image from 'next/image';
import type { ReactElement } from 'react';

import { roomLandingCopy } from '../room-landing-copy';

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Medar Patient Services',
};

const locales = ['tr', 'ar', 'en'] as const;
const isLocale = (value: string | string[] | undefined): value is Locale =>
  typeof value === 'string' && locales.some((locale) => locale === value);

const LanguageNavigation = ({ locale }: { readonly locale: Locale }): ReactElement => (
  <nav aria-label={roomLandingCopy[locale].language} className="room-language">
    {locales.map((item) => (
      <a aria-current={item === locale ? 'page' : undefined} href={`?locale=${item}`} key={item}>
        {item.toUpperCase()}
      </a>
    ))}
  </nav>
);

export default async function Page({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly publicSourceReference: string }>;
  readonly searchParams: Promise<{ readonly locale?: string | string[] }>;
}): Promise<ReactElement> {
  const [{ publicSourceReference }, query] = await Promise.all([params, searchParams]);
  const locale: Locale = isLocale(query.locale) ? query.locale : 'tr';
  const copy = roomLandingCopy[locale];
  const apiBaseUrl = parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL;
  let descriptor: PublicRoomLandingDescriptor | undefined;
  try {
    const response = await fetch(
      `${apiBaseUrl}/api/v1/public/service-points/${encodeURIComponent(publicSourceReference)}?locale=${locale}`,
      { cache: 'no-store', credentials: 'omit', headers: { accept: 'application/json' } },
    );
    if (response.ok) {
      const payload = (await response.json()) as { readonly data?: PublicRoomLandingDescriptor };
      descriptor = payload.data;
    }
  } catch {
    descriptor = undefined;
  }

  if (descriptor === undefined) {
    return (
      <main
        className="room-landing room-unavailable"
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        lang={locale}
      >
        <section className="room-landing-card" aria-labelledby="unavailable-heading">
          <Image
            alt="Özel Medar Hastanesi"
            height={61}
            priority
            src="/brand/medar-logo.png"
            width={220}
          />
          <h1 id="unavailable-heading">{copy.unavailableHeading}</h1>
          <p>{copy.unavailableBody}</p>
          <LanguageNavigation locale={locale} />
        </section>
      </main>
    );
  }

  const surveyAvailable = descriptor.capabilities.survey.state === 'AVAILABLE';
  return (
    <main className="room-landing" dir={descriptor.direction} lang={descriptor.locale}>
      <section className="room-landing-card" aria-labelledby="room-heading">
        <header className="room-landing-header">
          <Image
            alt="Özel Medar Hastanesi"
            height={61}
            priority
            src="/brand/medar-logo.png"
            width={220}
          />
          <LanguageNavigation locale={locale} />
        </header>
        <p className="room-hospital">{descriptor.display.hospital}</p>
        <h1 id="room-heading">
          {copy.room} <bdi>{descriptor.display.room}</bdi>
        </h1>
        <p className="room-location">
          {copy.building} <bdi>{descriptor.display.building}</bdi> · {copy.floor}{' '}
          <bdi>{descriptor.display.floor}</bdi>
        </p>
        <h2>{copy.heading}</h2>
        <div className="room-actions">
          {surveyAvailable ? (
            <a
              className="room-action room-action-primary"
              href={`/survey/${encodeURIComponent(publicSourceReference)}?locale=${locale}`}
            >
              {copy.evaluate}
            </a>
          ) : (
            <span aria-disabled="true" className="room-action room-action-disabled">
              {copy.surveyUnavailable}
            </span>
          )}
          <a
            className="room-action"
            href={`/p/${encodeURIComponent(publicSourceReference)}/issues?locale=${locale}`}
          >
            {copy.report}
          </a>
        </div>
        <aside className="room-emergency" role="note">
          {copy.emergency}
        </aside>
      </section>
    </main>
  );
}
