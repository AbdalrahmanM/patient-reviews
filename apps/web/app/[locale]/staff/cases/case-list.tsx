'use client';
import { caseStatuses, type CasePage, type CasePriority, type CaseStatus } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { CaseApiError } from './case-api';
import { useCaseContext } from './case-shell';

const priorities = ['CRITICAL', 'HIGH', 'MEDIUM'] as const;
export const CaseList = (): ReactElement => {
  const { api, locale, messages } = useCaseContext();
  const [page, setPage] = useState<CasePage>({ items: [] });
  const [status, setStatus] = useState<CaseStatus | ''>('');
  const [priority, setPriority] = useState<CasePriority | ''>('');
  const [state, setState] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const load = useCallback(
    (cursor?: string): void => {
      setState('loading');
      const query = new URLSearchParams({
        limit: '25',
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...(cursor ? { cursor } : {}),
      });
      void api
        .cases(`?${query}`)
        .then((result) => {
          setPage((current) =>
            cursor
              ? {
                  items: [...current.items, ...result.items],
                  ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
                }
              : result,
          );
          setState('ready');
        })
        .catch((error: unknown) => {
          setState(
            error instanceof CaseApiError &&
              (error.kind === 'denied' || error.kind === 'authentication')
              ? 'denied'
              : 'error',
          );
        });
    },
    [api, priority, status],
  );
  useEffect(() => {
    queueMicrotask(() => {
      load();
    });
  }, [load]);
  const submit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    load();
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / {messages.cases}</p>
          <h1>{messages.lowRatingCases}</h1>
        </div>
      </div>
      <Surface className="filter-surface">
        <form aria-label={messages.filters} className="filter-grid" onSubmit={submit}>
          <label>
            {messages.status}
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as CaseStatus | '');
              }}
            >
              <option value="">{messages.all}</option>
              {caseStatuses.map((item) => (
                <option key={item} value={item}>
                  {messages.statusLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {messages.priority}
            <select
              value={priority}
              onChange={(event) => {
                setPriority(event.target.value as CasePriority | '');
              }}
            >
              <option value="">{messages.all}</option>
              {priorities.map((item) => (
                <option key={item} value={item}>
                  {messages.priorityLabels[item]}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">{messages.applyFilters}</Button>
        </form>
      </Surface>
      {state === 'loading' ? (
        <div className="mt-5">
          <LoadingIndicator label={messages.loading} />
        </div>
      ) : state === 'denied' ? (
        <Surface className="mt-5">
          <p role="alert">{messages.denied}</p>
        </Surface>
      ) : state === 'error' ? (
        <Surface className="mt-5">
          <p role="alert">{messages.error}</p>
          <Button
            className="mt-5"
            onClick={() => {
              load();
            }}
          >
            {messages.retry}
          </Button>
        </Surface>
      ) : page.items.length === 0 ? (
        <Surface className="mt-5">
          <p>{messages.empty}</p>
        </Surface>
      ) : (
        <>
          <ul className="entity-grid case-grid mt-5">
            {page.items.map((item) => (
              <li key={item.reference}>
                <a className="entity-card" href={`/${locale}/staff/cases/${item.reference}`}>
                  <div className="case-badges">
                    <span className={`status-pill priority-${item.priority.toLowerCase()}`}>
                      {messages.priorityLabels[item.priority]}
                    </span>
                    <span className="status-pill">{messages.statusLabels[item.status]}</span>
                  </div>
                  <h2>{messages.caseSummary}</h2>
                  <p className="case-reference-compact" dir="ltr">
                    <span>{messages.caseReference}: </span>
                    <code>{item.reference}</code>
                  </p>
                  <dl>
                    <div>
                      <dt>{messages.category}</dt>
                      <dd>{messages.categoryLabels[item.category]}</dd>
                    </div>
                    <div>
                      <dt>{messages.createdAt}</dt>
                      <dd>
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(item.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt>{messages.scope}</dt>
                      <dd>
                        {(Object.keys(item.scope) as (keyof typeof messages.scopeLabels)[])
                          .map((key) => messages.scopeLabels[key])
                          .join(', ') || messages.noScope}
                      </dd>
                    </div>
                    <div>
                      <dt>{messages.version}</dt>
                      <dd>{item.version}</dd>
                    </div>
                  </dl>
                </a>
              </li>
            ))}
          </ul>
          {page.nextCursor && (
            <Button
              className="mt-5"
              onClick={() => {
                load(page.nextCursor);
              }}
            >
              {messages.loadMore}
            </Button>
          )}
        </>
      )}
    </>
  );
};
