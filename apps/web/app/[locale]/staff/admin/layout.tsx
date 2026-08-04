import { parseWebPublicEnvironment } from '@medar/config';
import { getAdministrationMessages, isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement, ReactNode } from 'react';

import { AdminShell } from './admin-shell';

const AdminLayout = async ({
  children,
  params,
}: {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const environment = parseWebPublicEnvironment(process.env);
  return (
    <AdminShell
      apiBaseUrl={environment.NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      messages={getAdministrationMessages(locale)}
    >
      {children}
    </AdminShell>
  );
};

export default AdminLayout;
