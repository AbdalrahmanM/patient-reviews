import { parseWebPublicEnvironment } from '@medar/config';
import { getSurveyUiMessages, isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement, ReactNode } from 'react';

import { SurveyShell } from '../survey-shell';

export default async function Layout({
  children,
  params,
}: {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <SurveyShell
      apiBaseUrl={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      messages={getSurveyUiMessages(locale)}
    >
      {children}
    </SurveyShell>
  );
}
