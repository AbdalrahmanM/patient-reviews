'use client';
import type { CaseUiMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import type { ReactElement, ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';

import { StaffAppShell } from '../staff-app-shell';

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
      <StaffAppShell active="evaluations" locale={locale} navigationLabel={messages.cases}>
        {children}
      </StaffAppShell>
    </CaseContext.Provider>
  );
};
