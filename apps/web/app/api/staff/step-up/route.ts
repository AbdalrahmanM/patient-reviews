import { parseWebPublicEnvironment, parseWebServerEnvironment } from '@medar/config';
import { NextResponse } from 'next/server';

const allowedPurposes = [
  'SECURITY_ADMINISTRATION',
  'SESSION_REVOCATION',
  'OTHER_APPROVED_SENSITIVE_ACTION',
] as const;
const localPath = /^\/(?:tr|ar|en)\/staff(?:\/[^?#\\]*)?(?:\?stepUp=complete)?$/u;

export const POST = async (request: Request): Promise<Response> => {
  const form = await request.formData();
  const csrfToken = form.get('csrfToken');
  const purpose = form.get('purpose');
  const returnPath = form.get('returnPath');
  if (
    typeof csrfToken !== 'string' ||
    csrfToken.length < 16 ||
    typeof purpose !== 'string' ||
    !allowedPurposes.some((value) => value === purpose) ||
    typeof returnPath !== 'string' ||
    !localPath.test(returnPath)
  ) {
    return NextResponse.json(
      { error: { code: 'INVALID_REQUEST', message: 'The request could not be validated.' } },
      { status: 400 },
    );
  }
  const environment = parseWebPublicEnvironment(process.env);
  const serverEnvironment = parseWebServerEnvironment(process.env);
  const response = await fetch(`${environment.NEXT_PUBLIC_API_BASE_URL}/api/v1/auth/step-up`, {
    body: JSON.stringify({ purpose, returnPath }),
    headers: {
      'content-type': 'application/json',
      cookie: request.headers.get('cookie') ?? '',
      'x-csrf-token': csrfToken,
    },
    method: 'POST',
    redirect: 'manual',
  });
  const location = response.headers.get('location');
  if (response.status !== 303 || location === null)
    return NextResponse.redirect(
      new URL(
        `/${returnPath.split('/')[1] ?? 'tr'}/staff/step-up-failed`,
        serverEnvironment.STAFF_WEB_ORIGIN,
      ),
      303,
    );
  const destination = new URL(location);
  if (destination.protocol !== 'https:' && destination.protocol !== 'http:')
    return NextResponse.json(
      { error: { code: 'INVALID_RESPONSE', message: 'The request could not be completed.' } },
      { status: 502 },
    );
  return NextResponse.redirect(destination, 303);
};
