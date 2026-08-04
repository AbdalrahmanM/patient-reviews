'use client';

import type { AdministrationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';

import { AdministrationApi, AdministrationApiError } from './administration-api';

export interface AdminContextValue {
  readonly api: AdministrationApi;
  readonly locale: Locale;
  readonly messages: AdministrationMessages;
}

export const AdminShell = ({
  apiBaseUrl,
  children,
  locale,
  messages,
}: Omit<AdminContextValue, 'api'> & {
  readonly apiBaseUrl: string;
  readonly children: ReactNode;
}): ReactElement => {
  const api = useMemo(() => new AdministrationApi(apiBaseUrl), [apiBaseUrl]);
  const [state, setState] = useState<'loading' | 'ready' | 'signed-out' | 'no-access' | 'error'>(
    'loading',
  );

  useEffect(() => {
    document.documentElement.dataset['apiBaseUrl'] = apiBaseUrl;
    const controller = new AbortController();
    void api
      .session(controller.signal)
      .then((session) => {
        setState(
          !session.authenticated
            ? 'signed-out'
            : session.accessStatus === 'AUTHORIZED'
              ? 'ready'
              : 'no-access',
        );
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError'))
          setState(
            error instanceof AdministrationApiError && error.kind === 'authentication'
              ? 'signed-out'
              : 'error',
          );
      });
    return () => {
      controller.abort();
      delete document.documentElement.dataset['apiBaseUrl'];
    };
  }, [api, apiBaseUrl]);

  const links = [
    [`/${locale}/staff/admin`, messages.overview],
    [`/${locale}/staff/admin/users`, messages.users],
    [`/${locale}/staff/admin/authorization/catalog`, messages.catalog],
    [`/${locale}/staff/admin/sessions`, messages.allSessions],
    [`/${locale}/staff/security/sessions`, messages.securitySessions],
  ] as const;

  return (
    <>
      <a className="skip-link" href="#admin-main">
        {messages.skipToContent}
      </a>
      <header className="border-b border-[var(--color-border-default)] bg-[var(--color-surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-8">
          <p className="text-xl font-bold">{messages.administration}</p>
        </div>
      </header>
      <div className="mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl gap-6 px-4 py-6 md:grid-cols-[15rem_1fr] sm:px-8">
        <nav
          aria-label={messages.navigation}
          className="self-start rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] p-3"
        >
          <ul className="grid gap-1 sm:grid-cols-2 md:grid-cols-1">
            {links.map(([href, label]) => (
              <li key={href}>
                <a
                  className="block min-h-11 rounded-lg px-3 py-2 font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-focus-ring)]"
                  href={href}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <main id="admin-main" tabIndex={-1}>
          {state === 'loading' ? <LoadingIndicator label={messages.loading} /> : null}
          {state === 'signed-out' ? (
            <ShellState
              heading={messages.sessionExpired}
              href={`/${locale}/staff/sign-in`}
              link={messages.reauthenticate}
            />
          ) : null}
          {state === 'no-access' ? (
            <ShellState heading={messages.noAccess} body={messages.accessDenied} />
          ) : null}
          {state === 'error' ? (
            <ShellState heading={messages.networkError} href="" link={messages.refresh} />
          ) : null}
          {state === 'ready' ? children : null}
        </main>
      </div>
    </>
  );
};

const ShellState = ({
  body,
  heading,
  href,
  link,
}: {
  readonly body?: string;
  readonly heading: string;
  readonly href?: string;
  readonly link?: string;
}): ReactElement => (
  <Surface aria-live="polite">
    <h1 className="text-2xl font-bold">{heading}</h1>
    {body === undefined ? null : <p className="mt-3">{body}</p>}
    {href === undefined || link === undefined ? null : (
      <a className="mt-5 inline-flex min-h-11 items-center font-semibold underline" href={href}>
        {link}
      </a>
    )}
  </Surface>
);
