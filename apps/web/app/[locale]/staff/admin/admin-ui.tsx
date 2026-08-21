'use client';

import type { AdministrationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { Button, Surface } from '@medar/ui';
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { AdministrationApi, AdministrationApiError } from './administration-api';

const stepUpCompleteStorageKey = 'medar-step-up-complete';

export const consumeStepUpCompleteMarker = (): boolean => {
  if (typeof window === 'undefined') return false;
  const complete = window.sessionStorage.getItem(stepUpCompleteStorageKey) === 'true';
  if (complete) window.sessionStorage.removeItem(stepUpCompleteStorageKey);
  return complete;
};

export const isStepUpError = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'kind' in error &&
  (error as { readonly kind?: unknown }).kind === 'step-up';

const protectedMutationStepUpCopy = {
  en: {
    action: 'Verify with Microsoft',
    required: 'Additional authentication is required for this action.',
  },
  tr: {
    action: 'Microsoft ile doğrula',
    required: 'Bu işlem için ek kimlik doğrulaması gerekiyor.',
  },
  ar: {
    action: 'التحقق عبر Microsoft',
    required: 'تتطلب هذه العملية تحققًا إضافيًا من الهوية.',
  },
} as const;

export const ProtectedMutationStepUpPanel = ({
  errorLabel,
  locale,
  returnPath,
}: {
  readonly errorLabel: string;
  readonly locale: Locale;
  readonly returnPath?: string;
}): ReactElement => {
  const copy = protectedMutationStepUpCopy[locale];
  return (
    <div className="error-banner" dir={locale === 'ar' ? 'rtl' : 'ltr'} role="alert">
      <p>{copy.required}</p>
      <StepUpButton
        actionLabel={copy.action}
        errorLabel={errorLabel}
        messages={{ networkError: errorLabel, stepUpAction: copy.action }}
        purpose="OTHER_APPROVED_SENSITIVE_ACTION"
        {...(returnPath === undefined ? {} : { returnPath })}
      />
    </div>
  );
};

export const formatDate = (value: string | undefined, locale: Locale): string =>
  value === undefined
    ? '—'
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(value),
      );

export const ErrorPanel = ({
  error,
  messages,
  onRefresh,
}: {
  readonly error: unknown;
  readonly messages: AdministrationMessages;
  readonly onRefresh?: () => void;
}): ReactElement => {
  const kind = error instanceof AdministrationApiError ? error.kind : 'server';
  const message =
    kind === 'authentication'
      ? messages.sessionExpired
      : kind === 'denied'
        ? messages.accessDenied
        : kind === 'not-found'
          ? messages.notFound
          : kind === 'step-up'
            ? messages.stepUpRequired
            : kind === 'last-super-admin'
              ? messages.lastSuperAdmin
              : kind === 'stale' || kind === 'duplicate'
                ? messages.actionConflict
                : kind === 'network'
                  ? messages.networkError
                  : messages.networkError;
  return (
    <div aria-live="assertive" className="admin-alert" role="alert">
      <p>{message}</p>
      {kind === 'step-up' ? <StepUpButton messages={messages} /> : null}
      {onRefresh === undefined ? null : (
        <Button className="mt-3" onClick={onRefresh}>
          {messages.refresh}
        </Button>
      )}
    </div>
  );
};

export const StepUpButton = ({
  actionLabel,
  errorLabel,
  messages,
  purpose = 'SECURITY_ADMINISTRATION',
  returnPath,
}: {
  readonly actionLabel?: string;
  readonly errorLabel?: string;
  readonly messages: Pick<AdministrationMessages, 'networkError' | 'stepUpAction'>;
  readonly purpose?:
    'SECURITY_ADMINISTRATION' | 'SESSION_REVOCATION' | 'OTHER_APPROVED_SENSITIVE_ACTION';
  readonly returnPath?: string;
}): ReactElement => {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const start = async (): Promise<void> => {
    setBusy(true);
    setFailed(false);
    try {
      const baseUrl = document.documentElement.dataset['apiBaseUrl'];
      if (baseUrl === undefined) throw new Error('API unavailable');
      const authorizationUrl = await new AdministrationApi(baseUrl).startStepUp(
        purpose,
        returnPath ?? window.location.pathname,
      );
      window.sessionStorage.setItem(stepUpCompleteStorageKey, 'true');
      window.location.assign(authorizationUrl);
    } catch (_error: unknown) {
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <div className="mt-3">
      <Button disabled={busy} onClick={() => void start()}>
        {actionLabel ?? messages.stepUpAction}
      </Button>
      {failed ? (
        <p className="mt-2" role="alert">
          {errorLabel ?? messages.networkError}
        </p>
      ) : null}
    </div>
  );
};

export const StepUpCompleteNotice = ({
  messages,
}: {
  readonly messages: AdministrationMessages;
}): ReactElement | null => {
  const [complete] = useState(consumeStepUpCompleteMarker);
  return complete ? (
    <div className="admin-status" role="status">
      {messages.retryAfterStepUp}
    </div>
  ) : null;
};

export const ConfirmDialog = ({
  children,
  description,
  messages,
  onConfirm,
  title,
  triggerLabel,
  stepUp,
}: {
  readonly children?: ReactNode;
  readonly description: string;
  readonly messages: AdministrationMessages;
  readonly onConfirm: () => Promise<void>;
  readonly title: string;
  readonly triggerLabel: string;
  readonly stepUp?: {
    readonly errorLabel: string;
    readonly locale: Locale;
    readonly returnPath: string;
  };
}): ReactElement => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) cancel.current?.focus();
  }, [open]);
  const close = (): void => {
    if (busy) return;
    setOpen(false);
    setError(undefined);
    queueMicrotask(() => trigger.current?.focus());
  };
  const keyboard = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
    if (event.key !== 'Tab') return;
    const controls = dialog.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled),input:not(:disabled),select:not(:disabled)',
    );
    if (controls === undefined || controls.length === 0) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    }
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };
  const confirm = async (): Promise<void> => {
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      setBusy(false);
      setOpen(false);
      queueMicrotask(() => trigger.current?.focus());
    } catch (caught: unknown) {
      setError(caught);
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        ref={trigger}
        onClick={() => {
          setOpen(true);
        }}
      >
        {triggerLabel}
      </Button>
      {open ? (
        <div className="admin-dialog-backdrop">
          <div
            aria-describedby="confirm-description"
            aria-labelledby="confirm-title"
            aria-modal="true"
            className="admin-dialog"
            onKeyDown={keyboard}
            ref={dialog}
            role="dialog"
          >
            <h2 className="text-xl font-bold" id="confirm-title">
              {title}
            </h2>
            <p className="mt-3" id="confirm-description">
              {description}
            </p>
            {children}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                className="admin-button-secondary"
                disabled={busy}
                onClick={close}
                ref={cancel}
              >
                {messages.cancel}
              </Button>
              <Button
                className="admin-button-danger"
                disabled={busy}
                onClick={() => void confirm()}
              >
                {messages.confirm}
              </Button>
            </div>
            {error === undefined ? null : stepUp !== undefined && isStepUpError(error) ? (
              <ProtectedMutationStepUpPanel {...stepUp} />
            ) : (
              <ErrorPanel error={error} messages={messages} />
            )}
          </div>
        </div>
      ) : null}
    </>
  );
};

export const Section = ({
  children,
  heading,
  summary,
}: {
  readonly children: ReactNode;
  readonly heading: string;
  readonly summary?: string;
}): ReactElement => (
  <Surface
    aria-labelledby={`section-${heading.replaceAll(' ', '-').toLowerCase()}`}
    className="mt-5"
  >
    <h2 className="text-xl font-bold" id={`section-${heading.replaceAll(' ', '-').toLowerCase()}`}>
      {heading}
    </h2>
    {summary === undefined ? null : (
      <p className="mt-2 text-[var(--color-text-secondary)]">{summary}</p>
    )}
    <div className="mt-4">{children}</div>
  </Surface>
);
