import type { ReactElement } from 'react';

import { SurveyEditor } from './survey-editor';
export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly surveyReference: string }>;
}): Promise<ReactElement> {
  const { surveyReference } = await params;
  return <SurveyEditor surveyReference={surveyReference} />;
}
