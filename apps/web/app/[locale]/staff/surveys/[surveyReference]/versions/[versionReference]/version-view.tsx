'use client';
import type { SurveyDetailContract, SurveyVersionContract } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import {
  ConfirmDialog,
  isStepUpError,
  ProtectedMutationStepUpPanel,
} from '../../../../admin/admin-ui';
import { useSurveyContext } from '../../../../survey-shell';
export const VersionView = ({
  surveyReference,
  versionReference,
}: {
  readonly surveyReference: string;
  readonly versionReference: string;
}): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [survey, setSurvey] = useState<SurveyDetailContract>();
  const [version, setVersion] = useState<SurveyVersionContract>();
  const [actionError, setActionError] = useState<unknown>();
  const [withdrawn, setWithdrawn] = useState(false);
  useEffect(() => {
    void Promise.all([api.survey(surveyReference), api.version(versionReference)]).then(
      ([detail, selected]) => {
        setSurvey(detail);
        setVersion(selected);
      },
    );
  }, [api, surveyReference, versionReference]);
  if (survey === undefined || version === undefined)
    return <LoadingIndicator label={messages.loading} />;
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">
            {survey.machineCode} / {messages.history}
          </p>
          <h1>
            {messages.version} {version.versionNumber}
          </h1>
          <p>
            <span className="status-pill">{version.status}</span>{' '}
            {version.status !== 'DRAFT'
              ? locale === 'en'
                ? 'Immutable read-only content'
                : 'READ ONLY'
              : ''}
          </p>
        </div>
        <a className="secondary-link" href={`/${locale}/staff/surveys/${surveyReference}`}>
          {messages.surveys}
        </a>
      </div>
      <Surface>
        <h2>{messages.history}</h2>
        <dl className="version-metadata">
          <div>
            <dt>Status</dt>
            <dd>{version.status}</dd>
          </div>
          <div>
            <dt>Revision</dt>
            <dd>{version.version}</dd>
          </div>
          <div>
            <dt>Questions</dt>
            <dd>{version.questions.length}</dd>
          </div>
          <div>
            <dt>Locales</dt>
            <dd>{version.translations.map((item) => item.locale.toUpperCase()).join(' / ')}</dd>
          </div>
        </dl>
        <ol className="timeline">
          {survey.versions.map((item) => (
            <li key={item.reference}>
              <a
                aria-current={item.reference === versionReference ? 'page' : undefined}
                href={`/${locale}/staff/surveys/${surveyReference}/versions/${item.reference}`}
              >
                v{item.versionNumber} · {item.status}
              </a>
            </li>
          ))}
        </ol>
        {version.status === 'PUBLISHED' && !withdrawn ? (
          <div className="mt-4">
            <ConfirmDialog
              description={
                locale === 'en'
                  ? 'Withdrawal makes this version unavailable to public QR sources and cannot be undone.'
                  : locale === 'tr'
                    ? 'Geri çekme, bu sürümü herkese açık QR kaynaklarında kullanılamaz kılar ve geri alınamaz.'
                    : 'السحب يجعل هذا الإصدار غير متاح لمصادر QR العامة ولا يمكن التراجع عنه.'
              }
              messages={{ cancel: 'Cancel', confirm: 'Withdraw' } as never}
              onConfirm={async () => {
                try {
                  setActionError(undefined);
                  await api.withdraw(version.reference, version.version);
                  setWithdrawn(true);
                } catch (caught: unknown) {
                  setActionError(caught);
                }
              }}
              stepUp={{
                errorLabel: messages.error,
                locale,
                returnPath: `/${locale}/staff/surveys/${surveyReference}/versions/${versionReference}`,
              }}
              title={locale === 'en' ? 'Withdraw published version' : 'WITHDRAW'}
              triggerLabel={locale === 'en' ? 'Withdraw version' : 'WITHDRAW'}
            />
          </div>
        ) : null}
        {withdrawn ? (
          <p className="success-banner" role="status">
            {locale === 'en' ? 'Version withdrawn.' : 'WITHDRAWN'}
          </p>
        ) : null}
        {actionError === undefined ? null : isStepUpError(actionError) ? (
          <ProtectedMutationStepUpPanel
            errorLabel={messages.error}
            locale={locale}
            returnPath={`/${locale}/staff/surveys/${surveyReference}/versions/${versionReference}`}
          />
        ) : (
          <p className="error-banner" role="alert">
            {messages.error}
          </p>
        )}
      </Surface>
      <Surface className="mt-5">
        <h2>{messages.translations}</h2>
        <div className="preview-grid">
          {version.translations.map((translation) => (
            <article dir={translation.locale === 'ar' ? 'rtl' : 'ltr'} key={translation.locale}>
              <h3>
                {translation.locale.toUpperCase()} — {translation.title}
              </h3>
              <p>{translation.description}</p>
            </article>
          ))}
        </div>
      </Surface>
      <Surface className="mt-5">
        <h2>{messages.questions}</h2>
        <p className="section-summary">
          {version.questions.length} questions ·{' '}
          {version.questions.filter((question) => question.type === 'RATING').length} ratings ·{' '}
          {version.questions.filter((question) => question.type === 'SINGLE_CHOICE').length}{' '}
          structured choice ·{' '}
          {version.questions.filter((question) => question.type === 'FREE_TEXT').length} free text
        </p>
        <ol className="read-only-questions">
          {version.questions.map((question) => (
            <li key={question.reference}>
              <strong>{question.code}</strong> · {question.type}
            </li>
          ))}
        </ol>
      </Surface>
    </>
  );
};
