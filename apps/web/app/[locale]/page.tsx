import { getFoundationMessages, isLocale } from '@medar/localization';
import { Surface } from '@medar/ui';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

interface FoundationPageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

const FoundationPage = async ({ params }: FoundationPageProps): Promise<ReactElement> => {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const messages = getFoundationMessages(locale);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-12 sm:px-8">
      <Surface aria-labelledby="foundation-heading" className="w-full">
        <p className="text-sm font-semibold text-[var(--color-text-secondary)]">
          {messages.foundationEyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" id="foundation-heading">
          {messages.foundationHeading}
        </h1>
        <p className="mt-5 text-lg leading-8">{messages.foundationStatus}</p>
        <p className="mt-3 leading-7 text-[var(--color-text-secondary)]">
          {messages.foundationSummary}
        </p>
      </Surface>
    </main>
  );
};

export default FoundationPage;
