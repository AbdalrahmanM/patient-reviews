import { parseWebPublicEnvironment } from '@medar/config';
import { getAdministrationMessages, isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { SessionManager } from './session-manager';

const SecuritySessionsPage = async ({
  params,
}: {
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <SessionManager
      apiBaseUrl={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      messages={getAdministrationMessages(locale)}
    />
  );
};
export default SecuritySessionsPage;
