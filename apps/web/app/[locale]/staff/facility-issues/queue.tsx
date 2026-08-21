'use client';
import type { FacilityIssueStatus, FacilityIssueSummary, Locale } from '@medar/types';
import { useEffect, useState, type ReactElement } from 'react';
const labels = {
  en: { empty: 'No facility issues found.', title: 'Facility issues' },
  tr: { empty: 'Tesis sorunu bulunamadı.', title: 'Tesis sorunları' },
  ar: { empty: 'لم يتم العثور على مشكلات مرافق.', title: 'مشكلات المرافق' },
} as const;
const statuses: readonly FacilityIssueStatus[] = [
  'NEW',
  'ACKNOWLEDGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
];
export function FacilityIssueQueue({
  apiBaseUrl,
  locale,
}: {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
}): ReactElement {
  const [items, setItems] = useState<readonly FacilityIssueSummary[]>([]);
  const [status, setStatus] = useState<FacilityIssueStatus>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams({ locale });
    if (status !== undefined) query.set('status', status);
    void fetch(`${apiBaseUrl}/api/v1/facility-issues?${query}`, { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const body = (await response.json()) as {
          readonly data?: { readonly items?: readonly FacilityIssueSummary[] };
        };
        setItems(body.data?.items ?? []);
        setFailed(false);
      })
      .catch(() => {
        setFailed(true);
      });
  }, [apiBaseUrl, locale, status]);
  return (
    <>
      <header className="page-heading">
        <h1>{labels[locale].title}</h1>
      </header>
      <div className="filter-surface">
        <label>
          Status{' '}
          <select
            onChange={(event) => {
              setStatus(
                event.target.value === '' ? undefined : (event.target.value as FacilityIssueStatus),
              );
            }}
            value={status ?? ''}
          >
            <option value="">All active</option>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      {failed ? (
        <p className="error-banner" role="alert">
          Unable to load facility issues.
        </p>
      ) : items.length === 0 ? (
        <p>{labels[locale].empty}</p>
      ) : (
        <div className="entity-grid">
          {items.map((item) => (
            <a
              className="entity-card"
              href={`/${locale}/staff/facility-issues/${item.reference}`}
              key={item.reference}
            >
              <h2>
                {item.location.room} · {item.category.replaceAll('_', ' ')}
              </h2>
              <p>
                {item.location.building} / {item.location.floor}
              </p>
              <dl>
                <dt>Status</dt>
                <dd>{item.status}</dd>
                <dt>Reports</dt>
                <dd>{item.occurrenceCount}</dd>
                <dt>Latest</dt>
                <dd>{new Date(item.latestReportedAt).toLocaleString(locale)}</dd>
              </dl>
            </a>
          ))}
        </div>
      )}
    </>
  );
}
