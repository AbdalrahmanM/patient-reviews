'use client';

import { getStaffUiMessages, type StaffAuthenticationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { StaffAppShell, StaffIcon, type StaffSection } from './staff-app-shell';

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
    return (
      <main className="staff-auth-page">
        <LoadingIndicator label={messages.loadingSession} />
      </main>
    );
  }

  if (!session.authenticated) {
    return (
      <main className="staff-auth-page">
        <Surface aria-labelledby="session-expired-heading" className="w-full max-w-2xl">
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
      </main>
    );
  }

  const hasAccess = session.accessStatus === 'AUTHORIZED';
  if (hasAccess) {
    const ui = getStaffUiMessages(locale);
    const actions: readonly {
      description: string;
      href: string;
      label: string;
      section: StaffSection;
    }[] = [
      {
        description: ui.evaluationsDescription,
        href: `/${locale}/staff/cases`,
        label: ui.evaluations,
        section: 'evaluations',
      },
      {
        description: ui.surveysDescription,
        href: `/${locale}/staff/surveys`,
        label: ui.surveys,
        section: 'surveys',
      },
      {
        description: ui.qrSourcesDescription,
        href: `/${locale}/staff/qr-sources`,
        label: ui.qrSources,
        section: 'qr',
      },
      {
        description: ui.identityDescription,
        href: `/${locale}/staff/admin`,
        label: ui.identity,
        section: 'admin',
      },
    ];
    return (
      <StaffAppShell
        active="dashboard"
        headerAction={
          <Button className="staff-signout" disabled={signingOut} onClick={() => void signOut()}>
            {messages.signOutButton}
          </Button>
        }
        locale={locale}
      >
        <section className="dashboard-hero" aria-labelledby="dashboard-heading">
          <div className="dashboard-hero-copy">
            <div className="secure-badge">
              <span aria-hidden="true">✓</span>
              {ui.secureSession}
            </div>
            <p className="experience-kicker">{ui.staffWorkspace}</p>
            <h1 id="dashboard-heading">{ui.welcomeBack}</h1>
            <p>{ui.dashboardDescription}</p>
          </div>
          <div className="dashboard-hero-mark" aria-hidden="true">
            <StaffIcon name="dashboard" />
          </div>
        </section>
        <div className="dashboard-section-heading">
          <div>
            <p className="experience-kicker">{ui.platformName}</p>
            <h2>{ui.dashboard}</h2>
          </div>
        </div>
        <div className="dashboard-grid">
          {actions.map((action) => (
            <a className="dashboard-card" href={action.href} key={action.section}>
              <span className="dashboard-card-icon">
                <StaffIcon name={action.section} />
              </span>
              <span className="dashboard-card-arrow" aria-hidden="true">
                →
              </span>
              <h3>{action.label}</h3>
              <p>{action.description}</p>
            </a>
          ))}
        </div>
      </StaffAppShell>
    );
  }
  return (
    <main className="staff-auth-page">
      <Surface aria-labelledby="staff-status-heading" className="w-full max-w-2xl">
        <h1 className="text-3xl font-bold" id="staff-status-heading">
          {messages.accessPendingHeading}
        </h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">
          {messages.accessPendingBody}
        </p>
        <Button className="mt-6" disabled={signingOut} onClick={() => void signOut()}>
          {messages.signOutButton}
        </Button>
      </Surface>
    </main>
  );
};
