'use client';

import type { SurveyUiMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import { usePathname } from 'next/navigation';
import type { ReactElement, ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { AdministrationApi } from './admin/administration-api';
import { StaffAppShell } from './staff-app-shell';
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
  const pathname = usePathname();
  const active = pathname.includes('/qr-sources') ? 'qr' : 'surveys';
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
      <StaffAppShell
        active={active}
        locale={locale}
        navigationLabel={messages.surveyAdministration}
      >
        {state === 'loading' ? (
          <LoadingIndicator label={messages.loading} />
        ) : state === 'denied' ? (
          <Surface>
            <h1>{messages.error}</h1>
          </Surface>
        ) : (
          children
        )}
      </StaffAppShell>
    </SurveyContext.Provider>
  );
};
