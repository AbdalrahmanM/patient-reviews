import type { ReactElement } from 'react';

import { VersionView } from './version-view';
export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly surveyReference: string; readonly versionReference: string }>;
}): Promise<ReactElement> {
  const values = await params;
  return <VersionView {...values} />;
}
