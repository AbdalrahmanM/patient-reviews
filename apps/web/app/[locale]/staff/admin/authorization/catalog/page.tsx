import { parseWebPublicEnvironment } from '@medar/config';
import { getAdministrationMessages, isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { CatalogView } from './catalog-view';

const CatalogPage = async ({
  params,
}: {
  readonly params: Promise<{ readonly locale: string }>;
}): Promise<ReactElement> => {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <CatalogView
      apiBaseUrl={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}
      messages={getAdministrationMessages(locale)}
    />
  );
};
export default CatalogPage;
