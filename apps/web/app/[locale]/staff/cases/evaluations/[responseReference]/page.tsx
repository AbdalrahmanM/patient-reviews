import type { ReactElement } from 'react';

import { EvaluationDetailView } from './evaluation-detail';
export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly responseReference: string }>;
}): Promise<ReactElement> {
  const { responseReference } = await params;
  return <EvaluationDetailView responseReference={responseReference} />;
}
