'use client';
import type { EvaluationDetail } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { useCaseContext } from '../../case-shell';
export const EvaluationDetailView = ({
  historical = false,
  responseReference,
}: {
  readonly historical?: boolean;
  readonly responseReference: string;
}): ReactElement => {
  const { api, locale, messages } = useCaseContext();
  const [item, setItem] = useState<EvaluationDetail>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void api
      .evaluation(responseReference, locale, historical)
      .then(setItem)
      .catch(() => {
        setFailed(true);
      });
  }, [api, historical, locale, responseReference]);
  if (failed)
    return (
      <Surface>
        <p role="alert">{messages.error}</p>
      </Surface>
    );
  if (!item) return <LoadingIndicator label={messages.loading} />;
  const noFollow =
    locale === 'tr'
      ? 'Takip gerekmiyor'
      : locale === 'ar'
        ? 'لا تتطلب متابعة'
        : 'No follow-up required';
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar</p>
          <h1>{item.surveyTitle}</h1>
          <p>
            {new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(
              item.receivedAt,
            )}{' '}
            · v{item.surveyVersion}
          </p>
        </div>
      </div>
      <Surface>
        <div className="case-badges">
          {item.followUpCase ? (
            <>
              <span className={`status-pill priority-${item.followUpCase.priority.toLowerCase()}`}>
                {messages.priorityLabels[item.followUpCase.priority]}
              </span>
              <span className="status-pill">{messages.statusLabels[item.followUpCase.status]}</span>
              <a href={`/${locale}/staff/cases/${item.followUpCase.reference}`}>
                {locale === 'tr'
                  ? 'Takip vakasını aç'
                  : locale === 'ar'
                    ? 'فتح حالة المتابعة'
                    : 'Open follow-up case'}
              </a>
            </>
          ) : (
            <span className="status-pill">{noFollow}</span>
          )}
        </div>
      </Surface>
      {item.physicalContext === undefined ? null : (
        <Surface className="mt-5">
          <h2>
            {locale === 'tr'
              ? 'Fiziksel bağlam'
              : locale === 'ar'
                ? 'السياق الفعلي'
                : 'Physical context'}
          </h2>
          <dl>
            {(['hospital', 'building', 'floor', 'room'] as const).map((role) => {
              const node = item.physicalContext?.[role];
              if (node === undefined) return null;
              const labels =
                locale === 'tr'
                  ? { hospital: 'Hastane', building: 'Bina', floor: 'Kat', room: 'Oda' }
                  : locale === 'ar'
                    ? { hospital: 'المستشفى', building: 'المبنى', floor: 'الطابق', room: 'الغرفة' }
                    : { hospital: 'Hospital', building: 'Building', floor: 'Floor', room: 'Room' };
              return (
                <div key={role}>
                  <dt>{labels[role]}</dt>
                  <dd>{node.displayCode ?? node.label}</dd>
                </div>
              );
            })}
          </dl>
        </Surface>
      )}
      <ul className="entity-grid mt-5">
        {item.answers.map((answer) => (
          <li key={answer.questionCode}>
            <Surface>
              <h2>{answer.questionLabel}</h2>
              <p>
                {answer.ratingValue ??
                  answer.optionLabel ??
                  answer.optionCode ??
                  answer.textValue ??
                  '—'}
              </p>
            </Surface>
          </li>
        ))}
      </ul>
    </>
  );
};
