'use client';

import { getStaffUiMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import Image from 'next/image';
import type { ReactElement, ReactNode } from 'react';
import { useState } from 'react';

export type StaffSection = 'admin' | 'dashboard' | 'evaluations' | 'facilities' | 'qr' | 'surveys';

export const StaffIcon = ({ name }: { readonly name: StaffSection }): ReactElement => {
  const paths: Readonly<Record<StaffSection, ReactNode>> = {
    admin: (
      <>
        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
        <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
      </>
    ),
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    evaluations: (
      <>
        <path d="M9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </>
    ),
    facilities: (
      <>
        <path d="M4 21h16M6 21V8l6-5 6 5v13" />
        <path d="M9 12h6M9 16h6" />
      </>
    ),
    qr: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3h-3zM19 14h2M19 19h2v2h-4v-2M14 19v2" />
      </>
    ),
    surveys: (
      <>
        <path d="M9 5h10M9 12h10M9 19h10" />
        <path d="m3 5 1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      className="staff-nav-icon"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      {paths[name]}
    </svg>
  );
};

export const StaffAppShell = ({
  active,
  children,
  headerAction,
  locale,
  navigationLabel,
}: {
  readonly active: StaffSection;
  readonly children: ReactNode;
  readonly headerAction?: ReactNode;
  readonly locale: Locale;
  readonly navigationLabel?: string;
}): ReactElement => {
  const messages = getStaffUiMessages(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    { href: `/${locale}/staff`, label: messages.dashboard, section: 'dashboard' as const },
    {
      href: `/${locale}/staff/cases`,
      label: messages.evaluations,
      section: 'evaluations' as const,
    },
    {
      href: `/${locale}/staff/facility-issues`,
      label: messages.facilityIssues,
      section: 'facilities' as const,
    },
    { href: `/${locale}/staff/surveys`, label: messages.surveys, section: 'surveys' as const },
    { href: `/${locale}/staff/qr-sources`, label: messages.qrSources, section: 'qr' as const },
  ];
  return (
    <div className="staff-app" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <a className="skip-link" href="#staff-main">
        {messages.mainNavigation}
      </a>
      <header className="staff-topbar">
        <a className="staff-brand" href={`/${locale}/staff`} aria-label={messages.dashboard}>
          <Image
            alt="Medar Hastanesi"
            className="staff-logo"
            height={124}
            priority
            src="/brand/medar-logo.png"
            width={500}
          />
          <span>
            <b>{messages.platformName}</b>
            <small>{messages.staffWorkspace}</small>
          </span>
        </a>
        <div className="staff-topbar-actions">
          <nav aria-label={messages.language} className="staff-language">
            {(['tr', 'ar', 'en'] as const).map((item) => (
              <a
                aria-current={item === locale ? 'page' : undefined}
                href={`/${item}/staff/${active === 'dashboard' ? '' : active === 'evaluations' ? 'cases' : active === 'facilities' ? 'facility-issues' : active === 'qr' ? 'qr-sources' : active}`}
                hrefLang={item}
                key={item}
              >
                {item.toUpperCase()}
              </a>
            ))}
          </nav>
          {headerAction}
          <button
            aria-expanded={menuOpen}
            className="staff-menu-button"
            onClick={() => {
              setMenuOpen((value) => !value);
            }}
            type="button"
          >
            <span aria-hidden="true">☰</span>
            {messages.menu}
          </button>
        </div>
      </header>
      <div className="staff-layout">
        <aside className={menuOpen ? 'staff-sidebar is-open' : 'staff-sidebar'}>
          <nav aria-label={navigationLabel ?? messages.mainNavigation}>
            <ul>
              {links.map((link) => (
                <li key={link.section}>
                  <a aria-current={active === link.section ? 'page' : undefined} href={link.href}>
                    <StaffIcon name={link.section} />
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="staff-nav-group">{messages.administrationGroup}</p>
            <ul>
              <li>
                <a
                  aria-current={active === 'admin' ? 'page' : undefined}
                  href={`/${locale}/staff/admin`}
                >
                  <StaffIcon name="admin" />
                  <span>{messages.identity}</span>
                </a>
              </li>
            </ul>
          </nav>
          <div className="staff-secure-status">
            <span aria-hidden="true">✓</span>
            {messages.secureSession}
          </div>
        </aside>
        <main id="staff-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
};
