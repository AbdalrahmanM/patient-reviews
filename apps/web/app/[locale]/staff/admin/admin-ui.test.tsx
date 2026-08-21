// @vitest-environment jsdom

import { getAdministrationMessages } from '@medar/localization';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ConfirmDialog,
  ErrorPanel,
  isStepUpError,
  ProtectedMutationStepUpPanel,
  StepUpButton,
} from './admin-ui';
import { AdministrationApi, AdministrationApiError } from './administration-api';

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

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

  it('sends the current path without a query or fragment when starting step-up', async () => {
    window.history.replaceState({}, '', '/en/staff/surveys/synthetic?existing=query#fragment');
    document.documentElement.dataset['apiBaseUrl'] = 'https://api.example';
    const startStepUp = vi
      .spyOn(AdministrationApi.prototype, 'startStepUp')
      .mockReturnValue(new Promise<string>(() => undefined));

    render(<StepUpButton messages={messages} />);
    fireEvent.click(screen.getByRole('button', { name: messages.stepUpAction }));

    await waitFor(() => {
      expect(startStepUp).toHaveBeenCalledWith(
        'SECURITY_ADMINISTRATION',
        '/en/staff/surveys/synthetic',
      );
    });
    const returnPath = startStepUp.mock.calls[0]?.[1];
    expect(returnPath).not.toContain('?');
    expect(returnPath).not.toContain('#');
  });

  it('recognizes only the typed step-up error and renders exact localized protected-mutation copy', () => {
    expect(isStepUpError({ kind: 'step-up' })).toBe(true);
    expect(isStepUpError({ kind: 'denied', status: 403 })).toBe(false);

    const { rerender } = render(
      <ProtectedMutationStepUpPanel
        errorLabel="Request failed"
        locale="en"
        returnPath="/en/staff/surveys/synthetic"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Additional authentication is required for this action.',
    );
    expect(screen.getByRole('button', { name: 'Verify with Microsoft' })).toBeInTheDocument();

    rerender(
      <ProtectedMutationStepUpPanel
        errorLabel="İstek başarısız"
        locale="tr"
        returnPath="/tr/staff/surveys/synthetic"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Bu işlem için ek kimlik doğrulaması gerekiyor.',
    );
    expect(screen.getByRole('button', { name: 'Microsoft ile doğrula' })).toBeInTheDocument();

    rerender(
      <ProtectedMutationStepUpPanel
        errorLabel="تعذر الطلب"
        locale="ar"
        returnPath="/ar/staff/surveys/synthetic"
      />,
    );
    expect(screen.getByRole('alert')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'تتطلب هذه العملية تحققًا إضافيًا من الهوية.',
    );
    expect(screen.getByRole('button', { name: 'التحقق عبر Microsoft' })).toBeInTheDocument();
  });

  it('uses the approved sensitive-action handoff and explicit safe return path', async () => {
    document.documentElement.dataset['apiBaseUrl'] = 'https://api.example';
    const startStepUp = vi
      .spyOn(AdministrationApi.prototype, 'startStepUp')
      .mockReturnValue(new Promise<string>(() => undefined));
    render(
      <ProtectedMutationStepUpPanel
        errorLabel="Request failed"
        locale="en"
        returnPath="/en/staff/qr-sources/source-reference"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Verify with Microsoft' }));
    await waitFor(() => {
      expect(startStepUp).toHaveBeenCalledWith(
        'OTHER_APPROVED_SENSITIVE_ACTION',
        '/en/staff/qr-sources/source-reference',
      );
    });
  });
});
