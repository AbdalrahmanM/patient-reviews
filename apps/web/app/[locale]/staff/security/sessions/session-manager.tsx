'use client';

import type { AdministrationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ConfirmDialog, ErrorPanel, formatDate } from '../../admin/admin-ui';
import { AdministrationApi, type Session } from '../../admin/administration-api';

export const SessionManager = ({
  apiBaseUrl,
  locale,
  messages,
}: {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
  readonly messages: AdministrationMessages;
}): ReactElement => {
  const api = useMemo(() => new AdministrationApi(apiBaseUrl), [apiBaseUrl]);
  const [sessions, setSessions] = useState<readonly Session[]>();
  const [error, setError] = useState<unknown>();
  const [status, setStatus] = useState<string>();
  const load = useCallback(async (): Promise<void> => {
    setError(undefined);
    try {
      setSessions(await api.ownSessions());
    } catch (caught: unknown) {
      setError(caught);
    }
  }, [api]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [load]);
  const revoke = async (session: Session): Promise<void> => {
    await api.mutate(`/api/v1/auth/sessions/${session.reference}/revoke`, {});
    if (session.current === true) {
      window.location.assign(`/${locale}/staff/signed-out`);
      return;
    }
    setStatus(messages.success);
    await load();
  };
  const revokeOthers = async (): Promise<void> => {
    await api.mutate('/api/v1/auth/sessions/revoke-others', {});
    setStatus(messages.success);
    await load();
  };
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-8">
      <a className="skip-link" href="#sessions-main">
        {messages.skipToContent}
      </a>
      <div className="mb-5">
        <a className="admin-link" href={`/${locale}/staff`}>
          ← {messages.overview}
        </a>
      </div>
      <Surface aria-labelledby="own-sessions-heading" id="sessions-main">
        <h1 className="text-3xl font-bold" id="own-sessions-heading">
          {messages.securitySessions}
        </h1>
        {status === undefined ? null : (
          <div className="admin-status" role="status">
            {status}
          </div>
        )}
        {sessions === undefined && error === undefined ? (
          <div className="mt-5">
            <LoadingIndicator label={messages.loading} />
          </div>
        ) : null}
        {error === undefined ? null : (
          <ErrorPanel error={error} messages={messages} onRefresh={() => void load()} />
        )}
        {sessions === undefined ? null : (
          <>
            <div className="mt-5">
              <ConfirmDialog
                description={messages.confirmAction}
                messages={messages}
                onConfirm={revokeOthers}
                title={messages.revokeOthers}
                triggerLabel={messages.revokeOthers}
              />
            </div>
            {sessions.length === 0 ? (
              <p className="mt-5">{messages.empty}</p>
            ) : (
              <ul className="admin-stack mt-5">
                {sessions.map((session) => (
                  <li className="admin-card" key={session.reference}>
                    <p>
                      <strong>
                        {session.current === true ? messages.currentSession : messages.sessions}
                      </strong>{' '}
                      · {session.authenticationStrength}
                    </p>
                    <p className="admin-meta">
                      {messages.createdAt}: {formatDate(session.createdAt, locale)} ·{' '}
                      {messages.lastSeenAt}: {formatDate(session.lastSeenAt, locale)} ·{' '}
                      {messages.expiresAt}: {formatDate(session.absoluteExpiresAt, locale)}
                    </p>
                    {session.revoked ? null : (
                      <ConfirmDialog
                        description={
                          session.current === true
                            ? messages.sessionExpired
                            : messages.confirmAction
                        }
                        messages={messages}
                        onConfirm={() => revoke(session)}
                        title={messages.sessions}
                        triggerLabel={messages.assignmentRevoke}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Surface>
    </main>
  );
};
