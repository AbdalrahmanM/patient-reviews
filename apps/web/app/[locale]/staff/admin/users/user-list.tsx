'use client';

import type { AdministrationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ErrorPanel, formatDate, StepUpCompleteNotice } from '../admin-ui';
import { AdministrationApi, shortReference, type UserSummary } from '../administration-api';

export const UserList = ({
  apiBaseUrl,
  locale,
  messages,
}: {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
  readonly messages: AdministrationMessages;
}): ReactElement => {
  const api = useMemo(() => new AdministrationApi(apiBaseUrl), [apiBaseUrl]);
  const [items, setItems] = useState<readonly UserSummary[]>([]);
  const [cursor, setCursor] = useState<string>();
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const load = useCallback(
    async (next?: string): Promise<void> => {
      setLoading(true);
      setError(undefined);
      try {
        const params = new URLSearchParams({ limit: '25', sort: 'reference' });
        if (status !== 'ALL') params.set('status', status);
        if (next !== undefined) params.set('cursor', next);
        const result = await api.users(`?${params.toString()}`);
        setItems(result.items);
        setCursor(result.nextCursor);
      } catch (caught: unknown) {
        setError(caught);
      } finally {
        setLoading(false);
      }
    },
    [api, status],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [load]);
  return (
    <>
      <StepUpCompleteNotice messages={messages} />
      <Surface aria-labelledby="users-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold" id="users-heading">
              {messages.users}
            </h1>
            <p className="mt-2 text-[var(--color-text-secondary)]">{messages.homeSummary}</p>
          </div>
          <label className="admin-field">
            <span>{messages.userStatus}</span>
            <select
              onChange={(event) => {
                setStatus(event.target.value as 'ALL' | 'ACTIVE' | 'DISABLED');
              }}
              value={status}
            >
              <option value="ALL">—</option>
              <option value="ACTIVE">{messages.active}</option>
              <option value="DISABLED">{messages.disabled}</option>
            </select>
          </label>
        </div>
        {loading ? (
          <div className="mt-6">
            <LoadingIndicator label={messages.loading} />
          </div>
        ) : null}
        {error === undefined ? null : (
          <ErrorPanel error={error} messages={messages} onRefresh={() => void load()} />
        )}
        {!loading && error === undefined && items.length === 0 ? (
          <p className="mt-6" role="status">
            {messages.empty}
          </p>
        ) : null}
        {items.length > 0 ? (
          <ul className="mt-6 grid gap-3">
            {items.map((user) => (
              <li className="admin-list-row" key={user.reference}>
                <div>
                  <strong>
                    {messages.genericUser} {shortReference(user.reference)}
                  </strong>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {messages.createdAt}: {formatDate(user.createdAt, locale)} ·{' '}
                    {user.status === 'ACTIVE' ? messages.active : messages.disabled}
                  </p>
                </div>
                <a
                  className="admin-link"
                  href={`/${locale}/staff/admin/users/${encodeURIComponent(user.reference)}`}
                >
                  {messages.userDetail}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {cursor === undefined ? null : (
          <Button className="mt-5" disabled={loading} onClick={() => void load(cursor)}>
            {messages.nextPage}
          </Button>
        )}
      </Surface>
    </>
  );
};
