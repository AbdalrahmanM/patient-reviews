import type { ReactElement } from 'react';

import { EvaluationDetailView } from '../../../evaluations/[responseReference]/evaluation-detail';

export default async function HistoricalEvaluationPage({
  params,
}: {
  readonly params: Promise<{ readonly responseReference: string }>;
}): Promise<ReactElement> {
  const { responseReference } = await params;
  return <EvaluationDetailView historical responseReference={responseReference} />;
}
