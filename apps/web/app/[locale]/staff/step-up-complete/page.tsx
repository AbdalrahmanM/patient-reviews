import type { ReactElement } from 'react';

import { SecurityStatePage } from '../security-state-page';

export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> {
  return SecurityStatePage({ params, state: 'step-up-complete' });
}
