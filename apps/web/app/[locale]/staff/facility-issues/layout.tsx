import { parseWebPublicEnvironment } from '@medar/config';
import { isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement, ReactNode } from 'react';

import { StaffAppShell } from '../staff-app-shell';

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
    <StaffAppShell active="facilities" locale={locale}>
      <div data-api-base-url={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}>
        {children}
      </div>
    </StaffAppShell>
  );
}
