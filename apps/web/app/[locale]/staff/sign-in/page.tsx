import { parseWebPublicEnvironment } from '@medar/config';
import { getStaffAuthenticationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

interface SignInPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

const SignInPage = async ({ params }: SignInPageProps): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const messages = getStaffAuthenticationMessages(locale);
  const environment = parseWebPublicEnvironment(process.env);
  const loginUrl = new URL('/api/v1/auth/login', environment.NEXT_PUBLIC_API_BASE_URL);
  loginUrl.searchParams.set('locale', locale);
  loginUrl.searchParams.set('returnPath', `/${locale}/staff`);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12 sm:px-8">
      <Surface aria-labelledby="sign-in-heading" className="w-full">
        <h1 className="text-3xl font-bold" id="sign-in-heading">
          {messages.signInHeading}
        </h1>
        <p className="mt-4 leading-7 text-[var(--color-text-secondary)]">{messages.signInBody}</p>
        <a
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-action-primary)] px-5 py-2.5 font-semibold text-[var(--color-text-on-action)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-focus-ring)]"
          href={loginUrl.toString()}
        >
          {messages.signInButton}
        </a>
      </Surface>
    </main>
  );
};

export default SignInPage;
