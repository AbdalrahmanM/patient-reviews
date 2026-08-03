import { getAdministrationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

const AdminHome = async ({
  params,
}: {
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getAdministrationMessages(locale);
  return (
    <Surface aria-labelledby="admin-home-heading">
      <h1 className="text-3xl font-bold" id="admin-home-heading">
        {messages.adminHome}
      </h1>
      <p className="mt-4 max-w-3xl leading-7 text-[var(--color-text-secondary)]">
        {messages.homeSummary}
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        <a className="admin-link" href={`/${locale}/staff/admin/users`}>
          {messages.users}
        </a>
        <a className="admin-link" href={`/${locale}/staff/admin/authorization/catalog`}>
          {messages.catalog}
        </a>
      </div>
    </Surface>
  );
};

export default AdminHome;
