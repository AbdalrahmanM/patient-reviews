import { getAdministrationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

const SessionsPage = async ({
  params,
}: {
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getAdministrationMessages(locale);
  return (
    <Surface aria-labelledby="sessions-heading">
      <h1 className="text-3xl font-bold" id="sessions-heading">
        {messages.allSessions}
      </h1>
      <p className="mt-4 text-[var(--color-text-secondary)]">{messages.homeSummary}</p>
      <a className="admin-link mt-5" href={`/${locale}/staff/admin/users`}>
        {messages.users}
      </a>
    </Surface>
  );
};
export default SessionsPage;
