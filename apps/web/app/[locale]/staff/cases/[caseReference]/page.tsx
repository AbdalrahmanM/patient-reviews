import type { ReactElement } from 'react';

import { CaseDetailView } from './case-detail';
export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly caseReference: string }>;
}): Promise<ReactElement> {
  const { caseReference } = await params;
  return <CaseDetailView caseReference={caseReference} />;
}
