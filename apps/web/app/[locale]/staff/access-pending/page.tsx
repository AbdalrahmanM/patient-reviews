import { getStaffAuthenticationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

interface AccessPendingPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

const AccessPendingPage = async ({ params }: AccessPendingPageProps): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const messages = getStaffAuthenticationMessages(locale);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12 sm:px-8">
      <Surface aria-labelledby="access-pending-heading" className="w-full">
        <h1 className="text-3xl font-bold" id="access-pending-heading">
          {messages.accessPendingHeading}
        </h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">
          {messages.accessPendingBody}
        </p>
      </Surface>
    </main>
  );
};

export default AccessPendingPage;
