// @vitest-environment jsdom

import { getAdministrationMessages } from '@medar/localization';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConfirmDialog, ErrorPanel } from './admin-ui';
import { AdministrationApiError } from './administration-api';

afterEach(cleanup);

describe('administration interaction primitives', () => {
  const messages = getAdministrationMessages('en');

  it('requires confirmation, names the dialog, handles Escape, and restores focus', async () => {
    const confirm = vi.fn(() => Promise.resolve());
    render(
      <ConfirmDialog
        description="Security effect"
        messages={messages}
        onConfirm={confirm}
        title="Disable user"
        triggerLabel="Open action"
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Open action' });
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Disable user' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages.cancel })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(confirm).not.toHaveBeenCalled();
  });

  it('announces step-up and last-administrator conflicts without offering a bypass', () => {
    const { rerender } = render(
      <ErrorPanel error={new AdministrationApiError('step-up', 403)} messages={messages} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(messages.stepUpRequired);
    rerender(
      <ErrorPanel
        error={new AdministrationApiError('last-super-admin', 409)}
        messages={messages}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(messages.lastSuperAdmin);
    expect(screen.queryByRole('button', { name: /bypass/iu })).not.toBeInTheDocument();
  });
});
