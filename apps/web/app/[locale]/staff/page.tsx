import { parseWebPublicEnvironment } from '@medar/config';
import { getStaffAuthenticationMessages, isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { StaffShell } from './staff-shell';

interface StaffPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

const StaffPage = async ({ params }: StaffPageProps): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const environment = parseWebPublicEnvironment(process.env);
  return (
    <StaffShell
      apiBaseUrl={environment.NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      messages={getStaffAuthenticationMessages(locale)}
    />
  );
};

export default StaffPage;
