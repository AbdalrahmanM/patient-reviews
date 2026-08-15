'use client';
import type {
  CasePriority,
  CaseStatus,
  EvaluationClassification,
  EvaluationPage,
} from '@medar/types';
import { caseStatuses } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { CaseApiError } from './case-api';
import { useCaseContext } from './case-shell';

const priorities = ['MEDIUM', 'HIGH', 'CRITICAL'] as const;
const copy = {
  en: {
    title: 'Evaluations',
    normal: 'Normal / positive',
    low: 'Low score',
    follow: 'Follow-up required',
    none: 'No follow-up required',
    rating: 'Lowest rating',
    survey: 'Survey',
    submitted: 'Submitted',
    classification: 'Classification',
    summary: 'Review every evaluation with clear priority, status, and follow-up context.',
  },
  tr: {
    title: 'Değerlendirmeler',
    normal: 'Normal / olumlu',
    low: 'Düşük puan',
    follow: 'Takip gerekli',
    none: 'Takip gerekmiyor',
    rating: 'En düşük puan',
    survey: 'Anket',
    submitted: 'Gönderim',
    classification: 'Sınıflandırma',
    summary: 'Her değerlendirmeyi öncelik, durum ve takip bağlamıyla inceleyin.',
  },
  ar: {
    title: 'التقييمات',
    normal: 'عادي / إيجابي',
    low: 'تقييم منخفض',
    follow: 'تتطلب متابعة',
    none: 'لا تتطلب متابعة',
    rating: 'أدنى تقييم',
    survey: 'الاستبيان',
    submitted: 'وقت الإرسال',
    classification: 'التصنيف',
    summary: 'راجع كل تقييم مع عرض واضح للأولوية والحالة وسياق المتابعة.',
  },
} as const;

export const CaseList = ({
  historical = false,
}: {
  readonly historical?: boolean;
}): ReactElement => {
  const { api, locale, messages } = useCaseContext();
  const t = copy[locale];
  const [page, setPage] = useState<EvaluationPage>({ items: [] });
  const [classification, setClassification] = useState<EvaluationClassification | ''>('');
  const [priority, setPriority] = useState<CasePriority | ''>('');
  const [status, setStatus] = useState<CaseStatus | ''>('');
  const [state, setState] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const load = useCallback(
    (cursor?: string) => {
      setState('loading');
      const query = new URLSearchParams({
        limit: '25',
        locale,
        ...(classification ? { classification } : {}),
        ...(priority ? { priority } : {}),
        ...(status ? { status } : {}),
        ...(cursor ? { cursor } : {}),
      });
      void (historical ? api.historicalEvaluations(`?${query}`) : api.evaluations(`?${query}`))
        .then((result) => {
          setPage((current) =>
            cursor
              ? {
                  items: [...current.items, ...result.items],
                  ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
                }
              : result,
          );
          setState('ready');
        })
        .catch((error: unknown) => {
          setState(
            error instanceof CaseApiError && ['denied', 'authentication'].includes(error.kind)
              ? 'denied'
              : 'error',
          );
        });
    },
    [api, classification, historical, locale, priority, status],
  );
  useEffect(() => {
    queueMicrotask(() => {
      load();
    });
  }, [load]);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / {t.title}</p>
          <h1>
            {historical
              ? locale === 'tr'
                ? 'Geçmiş değerlendirmeler'
                : locale === 'ar'
                  ? 'التقييمات التاريخية'
                  : 'Historical Evaluations'
              : t.title}
          </h1>
          <p>
            {historical
              ? locale === 'tr'
                ? 'Kalıcı olarak kaldırılmış anketlerin salt okunur yanıtları.'
                : locale === 'ar'
                  ? 'ردود للقراءة فقط للاستبيانات التي تمت إزالتها نهائياً.'
                  : 'Read-only responses from permanently removed surveys.'
              : t.summary}
          </p>
        </div>
        <a
          className="secondary-link"
          href={`/${locale}/staff/cases/${historical ? '' : 'historical'}`}
        >
          {historical
            ? t.title
            : locale === 'tr'
              ? 'Geçmiş değerlendirmeler'
              : locale === 'ar'
                ? 'التقييمات التاريخية'
                : 'Historical Evaluations'}
        </a>
      </div>
      <Surface className="filter-surface">
        <form
          className="filter-grid"
          onSubmit={(event) => {
            event.preventDefault();
            load();
          }}
        >
          <label>
            {t.classification}
            <select
              value={classification}
              onChange={(e) => {
                setClassification(e.target.value as EvaluationClassification | '');
              }}
            >
              <option value="">{messages.all}</option>
              <option value="NORMAL">{t.normal}</option>
              <option value="LOW_SCORE">{t.low}</option>
            </select>
          </label>
          <label>
            {messages.priority}
            <select
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value as CasePriority | '');
              }}
            >
              <option value="">{messages.all}</option>
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {messages.priorityLabels[p]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {messages.status}
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as CaseStatus | '');
              }}
            >
              <option value="">{messages.all}</option>
              {caseStatuses.map((s) => (
                <option key={s} value={s}>
                  {messages.statusLabels[s]}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">{messages.applyFilters}</Button>
        </form>
      </Surface>
      {state === 'loading' ? (
        <LoadingIndicator label={messages.loading} />
      ) : state === 'denied' ? (
        <Surface>
          <p role="alert">{messages.denied}</p>
        </Surface>
      ) : state === 'error' ? (
        <Surface>
          <p role="alert">{messages.error}</p>
        </Surface>
      ) : page.items.length === 0 ? (
        <Surface>
          <p>{messages.empty}</p>
        </Surface>
      ) : (
        <>
          <ul className="entity-grid case-grid mt-5">
            {page.items.map((item) => (
              <li key={item.reference}>
                <a
                  className="entity-card"
                  href={`/${locale}/staff/cases/${historical ? 'historical/' : ''}evaluations/${item.reference}`}
                >
                  <div className="case-badges">
                    <span className="status-pill">
                      {item.classification === 'NORMAL' ? t.normal : t.low}
                    </span>
                    {item.followUpCase && (
                      <>
                        <span
                          className={`status-pill priority-${item.followUpCase.priority.toLowerCase()}`}
                        >
                          {messages.priorityLabels[item.followUpCase.priority]}
                        </span>
                        <span className="status-pill">
                          {messages.statusLabels[item.followUpCase.status]}
                        </span>
                      </>
                    )}
                  </div>
                  <h2>{item.surveyTitle}</h2>
                  <dl>
                    <div>
                      <dt>{t.survey}</dt>
                      <dd>
                        {item.surveyMachineCode} · v{item.surveyVersion}
                      </dd>
                    </div>
                    <div>
                      <dt>{t.submitted}</dt>
                      <dd>
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(item.receivedAt)}
                      </dd>
                    </div>
                    <div>
                      <dt>{t.rating}</dt>
                      <dd>{item.lowestRating ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>{t.classification}</dt>
                      <dd>{item.followUpCase ? t.follow : t.none}</dd>
                    </div>
                  </dl>
                </a>
              </li>
            ))}
          </ul>
          {page.nextCursor && (
            <Button
              onClick={() => {
                load(page.nextCursor);
              }}
            >
              {messages.loadMore}
            </Button>
          )}
        </>
      )}
    </>
  );
};
