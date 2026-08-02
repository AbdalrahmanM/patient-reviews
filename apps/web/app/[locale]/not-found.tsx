'use client';

import { defaultLocale, getFoundationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ReactElement } from 'react';

const NotFound = (): ReactElement => {
  const params = useParams<{ locale?: string | string[] }>();
  const localeValue = typeof params.locale === 'string' ? params.locale : defaultLocale;
  const locale = isLocale(localeValue) ? localeValue : defaultLocale;
  const messages = getFoundationMessages(locale);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12">
      <Surface aria-labelledby="not-found-heading" className="w-full">
        <h1 className="text-3xl font-bold" id="not-found-heading">
          {messages.notFoundHeading}
        </h1>
        <p className="mt-4 text-[var(--color-text-secondary)]">{messages.notFoundSummary}</p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-focus-ring)]"
          href={`/${locale}`}
        >
          {messages.foundationHeading}
        </Link>
      </Surface>
    </main>
  );
};

export default NotFound;
