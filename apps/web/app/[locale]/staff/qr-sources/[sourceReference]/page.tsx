import type { ReactElement } from 'react';

import { QrDetail } from './qr-detail';
export default async function Page({
  params,
}: {
  readonly params: Promise<{ readonly sourceReference: string }>;
}): Promise<ReactElement> {
  const { sourceReference } = await params;
  return <QrDetail sourceReference={sourceReference} />;
}
