import { parseWebPublicEnvironment } from '@medar/config';
import { getAdministrationMessages, isLocale } from '@medar/localization';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

import { UserDetail } from './user-detail';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const UserDetailPage = async ({
  params,
}: {
  readonly params: Promise<{ readonly locale: string; readonly userReference: string }>;
}): Promise<ReactElement> => {
  const { locale, userReference } = await params;
  if (!isLocale(locale) || !uuid.test(userReference)) notFound();
  return (
    <UserDetail
      apiBaseUrl={parseWebPublicEnvironment(process.env).NEXT_PUBLIC_API_BASE_URL}
      locale={locale}
      messages={getAdministrationMessages(locale)}
      userReference={userReference}
    />
  );
};
export default UserDetailPage;
