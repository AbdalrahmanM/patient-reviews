// @vitest-environment jsdom

import { getAdministrationMessages } from '@medar/localization';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UserList } from './user-list';

const reference = '11111111-1111-4111-8111-111111111111';
const response = (data: unknown): Response =>
  new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('bounded user list', () => {
  it('uses allowlisted filters, safe references, locale-preserving links, and cursor pagination', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        response({
          items: [
            {
              createdAt: '2026-08-03T10:00:00.000Z',
              reference,
              status: 'ACTIVE',
              updatedAt: '2026-08-03T10:00:00.000Z',
              version: 1,
            },
          ],
          nextCursor: reference,
        }),
      )
      .mockResolvedValueOnce(response({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);
    render(
      <UserList
        apiBaseUrl="https://api.example"
        locale="ar"
        messages={getAdministrationMessages('ar')}
      />,
    );
    expect(
      await screen.findByRole('link', { name: getAdministrationMessages('ar').userDetail }),
    ).toHaveAttribute('href', `/ar/staff/admin/users/${reference}`);
    expect(screen.queryByText(reference)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: getAdministrationMessages('ar').nextPage }));
    await waitFor(() => {
      expect(fetchMock.mock.calls[1]?.[0]).toBe(
        `https://api.example/api/v1/admin/users?limit=25&sort=reference&cursor=${reference}`,
      );
    });
  });
});
