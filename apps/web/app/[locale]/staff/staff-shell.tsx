'use client';

import type { StaffAuthenticationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

interface SessionData {
  readonly accessStatus?: 'AUTHORIZED' | 'NO_ASSIGNMENT';
  readonly authenticated: boolean;
}

interface StaffShellProps {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
  readonly messages: StaffAuthenticationMessages;
}

export const StaffShell = ({ apiBaseUrl, locale, messages }: StaffShellProps): ReactElement => {
  const [session, setSession] = useState<SessionData | undefined>();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${apiBaseUrl}/api/v1/auth/session`, {
      cache: 'no-store',
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (response) => (await response.json()) as { readonly data: SessionData })
      .then(({ data }) => {
        setSession(data);
      })
      .catch(() => {
        setSession({ authenticated: false });
      });
    return () => {
      controller.abort();
    };
  }, [apiBaseUrl]);

  const signOut = async (): Promise<void> => {
    setSigningOut(true);
    try {
      const csrfResponse = await fetch(`${apiBaseUrl}/api/v1/auth/csrf`, {
        cache: 'no-store',
        credentials: 'include',
      });
      const csrfBody = (await csrfResponse.json()) as {
        readonly data?: { readonly csrfToken?: string };
      };
      const csrfToken = csrfBody.data?.csrfToken;
      if (csrfToken === undefined) {
        throw new Error('CSRF token unavailable');
      }
      const logoutResponse = await fetch(`${apiBaseUrl}/api/v1/auth/logout`, {
        credentials: 'include',
        headers: { 'x-csrf-token': csrfToken },
        method: 'POST',
      });
      if (!logoutResponse.ok) {
        throw new Error('Logout failed');
      }
      window.location.assign(`/${locale}/staff/signed-out`);
    } catch (_error: unknown) {
      setSession({ authenticated: false });
      setSigningOut(false);
    }
  };

  if (session === undefined) {
    return <LoadingIndicator label={messages.loadingSession} />;
  }

  if (!session.authenticated) {
    return (
      <Surface aria-labelledby="session-expired-heading" className="w-full">
        <h1 className="text-3xl font-bold" id="session-expired-heading">
          {messages.authenticationErrorHeading}
        </h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">
          {messages.sessionExpiredBody}
        </p>
        <a
          className="mt-6 inline-flex min-h-11 items-center font-semibold underline"
          href={`/${locale}/staff/sign-in`}
        >
          {messages.signInButton}
        </a>
      </Surface>
    );
  }

  const hasAccess = session.accessStatus === 'AUTHORIZED';
  return (
    <Surface aria-labelledby="staff-status-heading" className="w-full">
      <h1 className="text-3xl font-bold" id="staff-status-heading">
        {hasAccess ? messages.authenticatedHeading : messages.accessPendingHeading}
      </h1>
      <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">
        {hasAccess ? messages.authenticatedBody : messages.accessPendingBody}
      </p>
      <Button className="mt-6" disabled={signingOut} onClick={() => void signOut()}>
        {messages.signOutButton}
      </Button>
    </Surface>
  );
};
