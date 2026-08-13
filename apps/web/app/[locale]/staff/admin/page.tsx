import { getAdministrationMessages, isLocale } from '@medar/localization';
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
    <div>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">{messages.administration}</p>
          <h1 id="admin-home-heading">{messages.adminHome}</h1>
          <p>{messages.homeSummary}</p>
        </div>
      </div>
      <div aria-labelledby="admin-home-heading" className="admin-home-grid">
        <a className="admin-home-card" href={`/${locale}/staff/admin/users`}>
          <span aria-hidden="true">01</span>
          <h2>{messages.users}</h2>
          <p>{messages.effectiveAccessExplanation}</p>
          <b aria-hidden="true">→</b>
        </a>
        <a className="admin-home-card" href={`/${locale}/staff/admin/authorization/catalog`}>
          <span aria-hidden="true">02</span>
          <h2>{messages.catalog}</h2>
          <p>{messages.catalogReadOnly}</p>
          <b aria-hidden="true">→</b>
        </a>
      </div>
    </div>
  );
};

export default AdminHome;
