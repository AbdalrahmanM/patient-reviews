import { defaultLocale, getFoundationMessage } from '@medar/localization';
import { LoadingIndicator } from '@medar/ui';
import type { ReactElement } from 'react';

const Loading = (): ReactElement => (
  <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center p-6">
    <LoadingIndicator label={getFoundationMessage(defaultLocale, 'loading')} />
  </main>
);

export default Loading;
