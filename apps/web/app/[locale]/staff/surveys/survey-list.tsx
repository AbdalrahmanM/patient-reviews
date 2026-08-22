'use client';

import type { SurveyCategory, SurveySummaryContract } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { isStepUpError, ProtectedMutationStepUpPanel } from '../admin/admin-ui';
import { SurveyApiError } from '../survey-api';
import { useSurveyContext } from '../survey-shell';

const categories = ['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'] as const;

export const SurveyList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly SurveySummaryContract[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'denied'>('loading');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SurveyCategory | ''>('');
  const [notice, setNotice] = useState('');
  const [mutationError, setMutationError] = useState<unknown>();
  const loadRevision = useRef(0);
  const load = useCallback(async (): Promise<void> => {
    const revision = loadRevision.current + 1;
    loadRevision.current = revision;
    setState('loading');
    const query = new URLSearchParams({ limit: '25' });
    if (category !== '') query.set('category', category);
    try {
      const page = await api.surveys(`?${query.toString()}`);
      if (revision !== loadRevision.current) return;
      setItems(page.items);
      setState('ready');
    } catch (error: unknown) {
      if (revision !== loadRevision.current) return;
      setState(error instanceof SurveyApiError && error.kind === 'denied' ? 'denied' : 'error');
    }
  }, [api, category]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const visible = useMemo(
    () =>
      items.filter((item) =>
        item.machineCode.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale)),
      ),
    [items, locale, search],
  );
  const active = visible.filter((item) => item.status === 'ACTIVE');
  const archived = visible.filter((item) => item.status === 'ARCHIVED');
  const surveyCards = (
    surveys: readonly SurveySummaryContract[],
    archivedArea: boolean,
  ): ReactElement => (
    <ul className={`entity-grid${archivedArea ? ' archived-survey-grid' : ''}`}>
      {surveys.map((survey) => (
        <li key={survey.reference}>
          <a className="entity-card" href={`/${locale}/staff/surveys/${survey.reference}`}>
            <span className={`status-pill status-${survey.status.toLowerCase()}`}>
              {survey.status}
            </span>
            <h3>{survey.machineCode}</h3>
            <p>
              {messages.category}: {survey.category}
            </p>
            <dl>
              <div>
                <dt>{messages.draft}</dt>
                <dd>{survey.draftVersionReference?.slice(0, 8) ?? '—'}</dd>
              </div>
              <div>
                <dt>{messages.published}</dt>
                <dd>{survey.latestPublishedVersionReference?.slice(0, 8) ?? '—'}</dd>
              </div>
            </dl>
          </a>
          {archivedArea ? (
            <div className="archived-survey-actions">
              <Button
                className="admin-button-danger"
                onClick={() => {
                  if (!window.confirm(messages.removalConfirm)) return;
                  setMutationError(undefined);
                  void api
                    .removeSurvey(survey.reference, survey.version)
                    .then(async () => {
                      setNotice(messages.removalSuccess);
                      await load();
                    })
                    .catch((caught: unknown) => {
                      setMutationError(caught);
                    });
                }}
              >
                {messages.deletePermanently}
              </Button>
              <p>{messages.removalConfirm}</p>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / {messages.surveys}</p>
          <h1>{messages.surveys}</h1>
          <p>
            {locale === 'ar'
              ? 'إدارة المسودات والإصدارات المنشورة.'
              : locale === 'tr'
                ? 'Taslakları ve yayımlanmış sürümleri yönetin.'
                : 'Manage drafts and immutable published versions.'}
          </p>
        </div>
        <div className="button-row">
          <a className="primary-link" href={`/${locale}/staff/surveys/new`}>
            {messages.createSurvey}
          </a>
          <a className="secondary-link" href={`/${locale}/staff/surveys/rooms`}>
            {locale === 'tr'
              ? 'Oda değerlendirme anketleri'
              : locale === 'ar'
                ? 'استبيانات تقييم الغرف'
                : 'Room experience surveys'}
          </a>
        </div>
      </div>
      <Surface className="filter-surface">
        <form
          aria-label={messages.search}
          className="filter-grid"
          onSubmit={(event: SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();
          }}
        >
          <label>
            {messages.search}
            <input
              onChange={(event) => {
                setSearch(event.target.value);
              }}
              type="search"
              value={search}
            />
          </label>
          <label>
            {messages.category}
            <select
              onChange={(event) => {
                setCategory(event.target.value as SurveyCategory | '');
              }}
              value={category}
            >
              <option value="">—</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </form>
      </Surface>
      <div aria-live="polite" className="mt-5">
        {notice === '' ? null : (
          <p className="success-banner" role="status">
            {notice}
          </p>
        )}
        {mutationError === undefined ? null : isStepUpError(mutationError) ? (
          <ProtectedMutationStepUpPanel
            errorLabel={messages.error}
            locale={locale}
            returnPath={`/${locale}/staff/surveys`}
          />
        ) : (
          <p className="error-banner" role="alert">
            {messages.error}
          </p>
        )}
        {state === 'loading' ? (
          <LoadingIndicator label={messages.loading} />
        ) : state === 'error' || state === 'denied' ? (
          <Surface>
            <p role="alert">{messages.error}</p>
            <Button className="mt-3" onClick={() => void load()}>
              {messages.retry}
            </Button>
          </Surface>
        ) : (
          <div className="survey-status-sections">
            <section aria-labelledby="active-surveys-heading">
              <h2 id="active-surveys-heading">{messages.activeSurveys}</h2>
              {active.length === 0 ? (
                <Surface>
                  <p>{messages.noActiveSurveys}</p>
                </Surface>
              ) : (
                surveyCards(active, false)
              )}
            </section>
            <section aria-labelledby="archived-surveys-heading" className="archived-survey-section">
              <h2 id="archived-surveys-heading">{messages.archivedSurveys}</h2>
              {archived.length === 0 ? (
                <Surface>
                  <p>{messages.noArchivedSurveys}</p>
                </Surface>
              ) : (
                surveyCards(archived, true)
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
