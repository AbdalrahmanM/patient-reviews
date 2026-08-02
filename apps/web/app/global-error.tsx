'use client';

import { defaultLocale, getFoundationMessages, isLocale } from '@medar/localization';
import { Button, Surface } from '@medar/ui';
import type { ReactElement } from 'react';

interface GlobalErrorProps {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}

const GlobalError = ({ error: _error, reset }: GlobalErrorProps): ReactElement => {
  const documentLocale =
    typeof document === 'undefined' ? defaultLocale : document.documentElement.lang;
  const locale = isLocale(documentLocale) ? documentLocale : defaultLocale;

  const messages = getFoundationMessages(locale);

  return (
    <html dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}>
      <body>
        <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12">
          <Surface aria-labelledby="global-error-heading" className="w-full">
            <h1 className="text-3xl font-bold" id="global-error-heading">
              {messages.notFoundHeading}
            </h1>
            <p className="mt-4 text-[var(--color-text-secondary)]">{messages.notFoundSummary}</p>
            <Button className="mt-6" onClick={reset}>
              {messages.foundationEyebrow}
            </Button>
          </Surface>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
