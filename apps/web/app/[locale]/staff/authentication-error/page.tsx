import { getStaffAuthenticationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

interface AuthenticationErrorPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

const AuthenticationErrorPage = async ({
  params,
}: AuthenticationErrorPageProps): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getStaffAuthenticationMessages(locale);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12 sm:px-8">
      <Surface aria-labelledby="authentication-error-heading" className="w-full">
        <h1 className="text-3xl font-bold" id="authentication-error-heading">
          {messages.authenticationErrorHeading}
        </h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">
          {messages.authenticationErrorBody}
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
};

export default AuthenticationErrorPage;
