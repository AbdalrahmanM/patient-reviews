import { parseWebPublicEnvironment } from '@medar/config';
import { isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { FacilityIssueDetailView } from './view';
export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly locale: string; readonly reference: string }>;
}): Promise<ReactElement> {
  const { locale, reference } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <FacilityIssueDetailView
      apiBaseUrl={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      reference={reference}
    />
  );
}
