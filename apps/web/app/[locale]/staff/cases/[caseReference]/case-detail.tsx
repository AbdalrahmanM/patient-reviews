'use client';
import type { CaseDetail, CaseStatus } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { CaseApiError } from '../case-api';
import { useCaseContext } from '../case-shell';
const transitions: Readonly<Record<CaseStatus, readonly CaseStatus[]>> = {
  NEW: ['IN_REVIEW'],
  IN_REVIEW: ['CONTACT_PENDING', 'RESOLVED'],
  CONTACT_PENDING: ['CONTACTED'],
  CONTACTED: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_REVIEW'],
  CLOSED: ['REOPENED'],
  REOPENED: ['IN_REVIEW'],
};
export const CaseDetailView = ({
  caseReference,
}: {
  readonly caseReference: string;
}): ReactElement => {
  const { api, locale, messages } = useCaseContext();
  const [item, setItem] = useState<CaseDetail>();
  const [state, setState] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const [target, setTarget] = useState<CaseStatus>();
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [lifecycleReadOnly, setLifecycleReadOnly] = useState(false);
  const [notice, setNotice] = useState('');
  const load = useCallback(async (): Promise<void> => {
    setState('loading');
    try {
      const result = await api.case(caseReference);
      setItem(result);
      setTarget(transitions[result.status][0]);
      setState('ready');
    } catch (error: unknown) {
      setState(
        error instanceof CaseApiError &&
          (error.kind === 'denied' || error.kind === 'authentication')
          ? 'denied'
          : 'error',
      );
    }
  }, [api, caseReference]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const submit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending || lifecycleReadOnly || item === undefined || target === undefined) return;
    setPending(true);
    setNotice('');
    try {
      await api.transition(item.reference, item.version, target, reason);
      setNotice(messages.success);
      await load();
    } catch (error: unknown) {
      if (error instanceof CaseApiError && error.kind === 'denied') {
        setLifecycleReadOnly(true);
      }
      if (error instanceof CaseApiError && error.kind === 'stale') {
        await load();
        setNotice(messages.transitionStale);
      } else
        setNotice(
          error instanceof CaseApiError && error.kind === 'invalid'
            ? messages.transitionInvalid
            : error instanceof CaseApiError &&
                (error.kind === 'denied' || error.kind === 'authentication')
              ? messages.transitionDenied
              : messages.error,
        );
    } finally {
      setPending(false);
    }
  };
  if (state === 'loading') return <LoadingIndicator label={messages.loading} />;
  if (state === 'denied')
    return (
      <Surface>
        <p role="alert">{messages.denied}</p>
      </Surface>
    );
  if (state === 'error' || item === undefined)
    return (
      <Surface>
        <p role="alert">{messages.error}</p>
        <Button className="mt-5" onClick={() => void load()}>
          {messages.retry}
        </Button>
      </Surface>
    );
  const options = transitions[item.status];
  const needsReason = target === 'CLOSED' || target === 'REOPENED';
  return (
    <>
      <a className="back-link" href={`/${locale}/staff/cases`}>
        ← {messages.backToCases}
      </a>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">{messages.cases}</p>
          <h1>{messages.caseDetails}</h1>
          <p className="case-reference-metadata">
            {messages.caseReference}: <code dir="ltr">{item.reference}</code>
          </p>
        </div>
        <div className="case-badges">
          <span className={`status-pill priority-${item.priority.toLowerCase()}`}>
            {messages.priorityLabels[item.priority]}
          </span>
          <span className="status-pill">{messages.statusLabels[item.status]}</span>
        </div>
      </div>
      {item.sourceSurveyRemoved ? (
        <p className="error-banner" role="status">
          {locale === 'tr'
            ? 'Kaynak anket kalıcı olarak kaldırıldı; bu açık takip vakası korunmuştur.'
            : locale === 'ar'
              ? 'تمت إزالة الاستبيان المصدر نهائياً؛ تم الاحتفاظ بحالة المتابعة المفتوحة هذه.'
              : 'The originating survey was permanently removed; this open follow-up case is preserved.'}
        </p>
      ) : null}
      <div className="detail-grid">
        <div>
          <Surface>
            <h2>{messages.evidence}</h2>
            <ul className="trigger-list">
              {item.triggerAnswers.map((answer) => (
                <li key={answer.questionCode}>
                  <bdi
                    aria-label={`${messages.lowRatingSummary}: ${String(answer.ratingValue)}`}
                    dir="ltr"
                  >
                    {answer.ratingValue} / 5
                  </bdi>
                  <code>{answer.questionCode}</code>
                </li>
              ))}
            </ul>
          </Surface>
          <Surface className="mt-5">
            <h2>{messages.responseContext}</h2>
            <p className="public-reference" dir="ltr">
              {item.responseReference}
            </p>
            <p>
              {messages.category}: {messages.categoryLabels[item.category]} ·{' '}
              {item.submittedLocale.toUpperCase()}
            </p>
          </Surface>
        </div>
        <div>
          <Surface>
            <h2>{messages.status}</h2>
            <dl className="case-detail-list">
              <div>
                <dt>{messages.createdAt}</dt>
                <dd>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: 'long',
                    timeStyle: 'short',
                  }).format(item.openedAt)}
                </dd>
              </div>
              <div>
                <dt>{messages.updatedAt}</dt>
                <dd>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: 'long',
                    timeStyle: 'short',
                  }).format(item.updatedAt)}
                </dd>
              </div>
              <div>
                <dt>{messages.scope}</dt>
                <dd>
                  {(Object.keys(item.scope) as (keyof typeof messages.scopeLabels)[])
                    .map((key) => messages.scopeLabels[key])
                    .join(', ') || messages.noScope}
                </dd>
              </div>
              <div>
                <dt>{messages.version}</dt>
                <dd>{item.version}</dd>
              </div>
            </dl>
          </Surface>
          {options.length > 0 && (
            <Surface className="mt-5">
              <h2>{messages.actions}</h2>
              <form className="case-action-form" onSubmit={(event) => void submit(event)}>
                <label>
                  {messages.transition}
                  <select
                    disabled={pending || lifecycleReadOnly}
                    value={target}
                    onChange={(event) => {
                      setTarget(event.target.value as CaseStatus);
                    }}
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {messages.statusLabels[option]}
                      </option>
                    ))}
                  </select>
                </label>
                {needsReason && (
                  <label>
                    {messages.reason}
                    <textarea
                      maxLength={1000}
                      required
                      disabled={pending || lifecycleReadOnly}
                      value={reason}
                      onChange={(event) => {
                        setReason(event.target.value);
                      }}
                    />
                  </label>
                )}
                <Button disabled={pending || lifecycleReadOnly} type="submit">
                  {messages.transition}
                </Button>
              </form>
            </Surface>
          )}
        </div>
      </div>
      <p aria-live="polite" className="case-notice" role="status">
        {notice}
      </p>
    </>
  );
};
