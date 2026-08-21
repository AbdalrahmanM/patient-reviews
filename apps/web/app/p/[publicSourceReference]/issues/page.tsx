import { parseWebPublicEnvironment } from '@medar/config';
import type { Locale } from '@medar/types';
import type { ReactElement } from 'react';

import { FacilityIssueForm } from './report-form';

const locales = ['tr', 'ar', 'en'] as const;
const isLocale = (value: string | string[] | undefined): value is Locale =>
  typeof value === 'string' && locales.some((item) => item === value);

export default async function Page({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly publicSourceReference: string }>;
  readonly searchParams: Promise<{ readonly locale?: string | string[] }>;
}): Promise<ReactElement> {
  const [{ publicSourceReference }, query] = await Promise.all([params, searchParams]);
  const locale: Locale = isLocale(query.locale) ? query.locale : 'tr';
  return (
    <FacilityIssueForm
      apiBaseUrl={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      publicSourceReference={publicSourceReference}
    />
  );
}
