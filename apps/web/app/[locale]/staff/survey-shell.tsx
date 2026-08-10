'use client';

import { getCaseUiMessages, type SurveyUiMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { AdministrationApi } from './admin/administration-api';
import { SurveyAdministrationApi } from './survey-api';

interface SurveyContextValue {
  readonly api: SurveyAdministrationApi;
  readonly locale: Locale;
  readonly messages: SurveyUiMessages;
}
const SurveyContext = createContext<SurveyContextValue | undefined>(undefined);
export const useSurveyContext = (): SurveyContextValue => {
  const value = useContext(SurveyContext);
  if (value === undefined) throw new Error('Survey context unavailable');
  return value;
};

export const SurveyShell = ({
  apiBaseUrl,
  children,
  locale,
  messages,
}: Omit<SurveyContextValue, 'api'> & {
  readonly apiBaseUrl: string;
  readonly children: ReactNode;
}): ReactElement => {
  const api = useMemo(() => new SurveyAdministrationApi(apiBaseUrl), [apiBaseUrl]);
  const [state, setState] = useState<'loading' | 'ready' | 'denied'>('loading');
  useEffect(() => {
    document.documentElement.dataset['apiBaseUrl'] = apiBaseUrl;
    const controller = new AbortController();
    void new AdministrationApi(apiBaseUrl)
      .session(controller.signal)
      .then((session) => {
        setState(
          session.authenticated && session.accessStatus === 'AUTHORIZED' ? 'ready' : 'denied',
        );
      })
      .catch(() => {
        setState('denied');
      });
    return () => {
      controller.abort();
      delete document.documentElement.dataset['apiBaseUrl'];
    };
  }, [apiBaseUrl]);
  return (
    <SurveyContext.Provider value={{ api, locale, messages }}>
      <a className="skip-link" href="#survey-main">
        {locale === 'ar'
          ? 'الانتقال إلى المحتوى'
          : locale === 'tr'
            ? 'Ana içeriğe geç'
            : 'Skip to content'}
      </a>
      <header className="experience-header">
        <div>
          <span className="experience-mark" aria-hidden="true">
            M
          </span>
          <div>
            <p className="experience-kicker">Medar</p>
            <p className="experience-title">{messages.surveyAdministration}</p>
          </div>
        </div>
        <nav aria-label={messages.language}>
          {(['tr', 'ar', 'en'] as const).map((item) => (
            <a
              className={item === locale ? 'language-active' : ''}
              href={`/${item}/staff/surveys`}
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
          <nav aria-label={messages.surveyAdministration}>
            <a href={`/${locale}/staff`}>
              {locale === 'en' ? 'Dashboard' : locale === 'tr' ? 'Ana sayfa' : 'لوحة المعلومات'}
            </a>
            <a href={`/${locale}/staff/cases`}>{getCaseUiMessages(locale).cases}</a>
            <a href={`/${locale}/staff/surveys`}>{messages.surveys}</a>
            <a href={`/${locale}/staff/qr-sources`}>{messages.qrSources}</a>
            <a href={`/${locale}/staff/admin`}>
              {locale === 'ar'
                ? 'إدارة الهوية'
                : locale === 'tr'
                  ? 'Kimlik yönetimi'
                  : 'Identity administration'}
            </a>
          </nav>
        </aside>
        <main id="survey-main" tabIndex={-1}>
          {state === 'loading' ? (
            <LoadingIndicator label={messages.loading} />
          ) : state === 'denied' ? (
            <Surface>
              <h1>{messages.error}</h1>
            </Surface>
          ) : (
            children
          )}
        </main>
      </div>
    </SurveyContext.Provider>
  );
};
