'use client';
import type { CaseUiMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import type { ReactElement, ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';

import { CaseAdministrationApi } from './case-api';

interface CaseContextValue {
  readonly api: CaseAdministrationApi;
  readonly locale: Locale;
  readonly messages: CaseUiMessages;
}
const CaseContext = createContext<CaseContextValue | undefined>(undefined);
export const useCaseContext = (): CaseContextValue => {
  const value = useContext(CaseContext);
  if (value === undefined) throw new Error('Case context unavailable');
  return value;
};
export const CaseShell = ({
  apiBaseUrl,
  children,
  locale,
  messages,
}: Omit<CaseContextValue, 'api'> & {
  readonly apiBaseUrl: string;
  readonly children: ReactNode;
}): ReactElement => {
  const api = useMemo(() => new CaseAdministrationApi(apiBaseUrl), [apiBaseUrl]);
  return (
    <CaseContext.Provider value={{ api, locale, messages }}>
      <div dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <a className="skip-link" href="#case-main">
          {locale === 'tr'
            ? 'Ana içeriğe geç'
            : locale === 'ar'
              ? 'الانتقال إلى المحتوى'
              : 'Skip to content'}
        </a>
        <header className="experience-header">
          <div>
            <span className="experience-mark" aria-hidden="true">
              M
            </span>
            <div>
              <p className="experience-kicker">Medar</p>
              <p className="experience-title">
                {locale === 'tr'
                  ? 'Değerlendirmeler'
                  : locale === 'ar'
                    ? 'التقييمات'
                    : 'Evaluations'}
              </p>
            </div>
          </div>
          <nav aria-label={messages.language}>
            {(['tr', 'ar', 'en'] as const).map((item) => (
              <a
                className={item === locale ? 'language-active' : ''}
                href={`/${item}/staff/cases`}
                hrefLang={item}
                key={item}
              >
                {item.toUpperCase()}
              </a>
            ))}
          </nav>
        </header>
        <div className="experience-layout">
          <aside>
            <nav aria-label={messages.cases}>
              <a href={`/${locale}/staff`}>
                {locale === 'en' ? 'Dashboard' : locale === 'tr' ? 'Ana sayfa' : 'لوحة المعلومات'}
              </a>
              <a aria-current="page" href={`/${locale}/staff/cases`}>
                {locale === 'tr'
                  ? 'Değerlendirmeler'
                  : locale === 'ar'
                    ? 'التقييمات'
                    : 'Evaluations'}
              </a>
              <a href={`/${locale}/staff/surveys`}>
                {locale === 'tr' ? 'Anketler' : locale === 'ar' ? 'الاستبيانات' : 'Surveys'}
              </a>
              <a href={`/${locale}/staff/qr-sources`}>QR</a>
            </nav>
          </aside>
          <main id="case-main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </CaseContext.Provider>
  );
};
