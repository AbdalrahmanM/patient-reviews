'use client';
import type { FacilityIssueDetail, FacilityIssueStatus, Locale } from '@medar/types';
import { useEffect, useState, type ReactElement } from 'react';
export function FacilityIssueDetailView({
  apiBaseUrl,
  locale,
  reference,
}: {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
  readonly reference: string;
}): ReactElement {
  const [item, setItem] = useState<FacilityIssueDetail>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void fetch(`${apiBaseUrl}/api/v1/facility-issues/${reference}?locale=${locale}`, {
      credentials: 'include',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const b = (await r.json()) as { readonly data: FacilityIssueDetail };
        setItem(b.data);
      })
      .catch(() => {
        setFailed(true);
      });
  }, [apiBaseUrl, locale, reference]);
  async function transition(targetStatus: FacilityIssueStatus): Promise<void> {
    if (item === undefined) return;
    const csrf = (await fetch(`${apiBaseUrl}/api/v1/auth/csrf`, { credentials: 'include' }).then(
      (r) => r.json(),
    )) as { readonly data: { readonly csrfToken: string } };
    await fetch(`${apiBaseUrl}/api/v1/facility-issues/${reference}/status`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf.data.csrfToken },
      body: JSON.stringify({ expectedVersion: item.version, targetStatus }),
    });
    location.reload();
  }
  if (failed) return <p className="error-banner">Unable to load issue.</p>;
  if (item === undefined) return <p>Loading…</p>;
  const next: Partial<Record<FacilityIssueStatus, FacilityIssueStatus[]>> = {
    NEW: ['ACKNOWLEDGED', 'CANCELLED'],
    ACKNOWLEDGED: ['IN_PROGRESS', 'CANCELLED'],
    ASSIGNED: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['RESOLVED', 'CANCELLED'],
    RESOLVED: ['CLOSED'],
  };
  return (
    <>
      <a href={`/${locale}/staff/facility-issues`}>← Back</a>
      <header className="page-heading">
        <h1>
          {item.location.room} · {item.category.replaceAll('_', ' ')}
        </h1>
        <p>
          {item.location.building} / {item.location.floor}
        </p>
      </header>
      <section className="detail-grid">
        <article className="entity-card">
          <h2>Status</h2>
          <p>
            {item.status} · {item.occurrenceCount} reports
          </p>
          {next[item.status]?.map((status) => (
            <button
              className="secondary-button"
              key={status}
              onClick={() => void transition(status)}
            >
              {status}
            </button>
          ))}
        </article>
        <article className="entity-card">
          <h2>Reports</h2>
          <ol>
            {item.occurrences.map((entry, index) => (
              <li key={`${new Date(entry.reportedAt).toISOString()}-${String(index)}`}>
                <time>{new Date(entry.reportedAt).toLocaleString(locale)}</time>
                {entry.description === undefined ? null : <p>{entry.description}</p>}
              </li>
            ))}
          </ol>
        </article>
        <article className="entity-card">
          <h2>Status history</h2>
          <ol>
            {item.history.map((entry, index) => (
              <li key={`${new Date(entry.occurredAt).toISOString()}-${String(index)}`}>
                {entry.from} → {entry.to} · {new Date(entry.occurredAt).toLocaleString(locale)}
              </li>
            ))}
          </ol>
        </article>
      </section>
    </>
  );
}
