import {
  getFoundationMessage,
  getTextDirection,
  isLocale,
  supportedLocales,
} from '@medar/localization';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactElement, ReactNode } from 'react';

import '../globals.css';

interface LocaleLayoutProps {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
}

export const generateStaticParams = (): { locale: string }[] =>
  supportedLocales.map((locale) => ({ locale }));

export const generateMetadata = async ({ params }: LocaleLayoutProps): Promise<Metadata> => {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  return {
    description: getFoundationMessage(locale, 'foundationStatus'),
    title: getFoundationMessage(locale, 'foundationHeading'),
  };
};

const LocaleLayout = async ({ children, params }: LocaleLayoutProps): Promise<ReactElement> => {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return (
    <html dir={getTextDirection(locale)} lang={locale}>
      <body>{children}</body>
    </html>
  );
};

export default LocaleLayout;
