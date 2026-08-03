import { getStaffAuthenticationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

type State = 'reauthentication' | 'step-up-complete' | 'step-up-failed' | 'step-up-required';

export const SecurityStatePage = async ({
  params,
  state,
}: {
  readonly params: Promise<{ readonly locale: string }>;
  readonly state: State;
}): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getStaffAuthenticationMessages(locale);
  const content = {
    reauthentication: [
      messages.reauthenticationRequiredHeading,
      messages.reauthenticationRequiredBody,
    ],
    'step-up-complete': [messages.stepUpCompleteHeading, messages.stepUpCompleteBody],
    'step-up-failed': [messages.stepUpFailedHeading, messages.stepUpFailedBody],
    'step-up-required': [messages.stepUpRequiredHeading, messages.stepUpRequiredBody],
  }[state];
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12 sm:px-8">
      <Surface aria-labelledby="security-state-heading" className="w-full">
        <h1 className="text-3xl font-bold" id="security-state-heading" tabIndex={-1}>
          {content[0]}
        </h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">{content[1]}</p>
        <a
          className="mt-6 inline-flex min-h-11 items-center font-semibold underline"
          href={`/${locale}/staff`}
        >
          {state === 'reauthentication' ? messages.signInButton : messages.authenticatedHeading}
        </a>
      </Surface>
    </main>
  );
};
