import type { ApiSuccess, ServiceHealthStatus } from '@medar/types';

interface WebHealth {
  readonly status: ServiceHealthStatus;
}

export const GET = (): Response =>
  Response.json({ data: { status: 'ok' } } satisfies ApiSuccess<WebHealth>, {
    headers: { 'Cache-Control': 'no-store' },
    status: 200,
  });
