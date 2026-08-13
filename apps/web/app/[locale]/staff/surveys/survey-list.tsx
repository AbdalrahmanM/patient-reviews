'use client';

import type { SurveyCategory, SurveySummaryContract } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { SurveyApiError } from '../survey-api';
import { useSurveyContext } from '../survey-shell';

const categories = ['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'] as const;

export const SurveyList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly SurveySummaryContract[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'denied'>('loading');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SurveyCategory | ''>('');
  const [status, setStatus] = useState<'' | 'ACTIVE' | 'ARCHIVED'>('');
  const load = useCallback((): void => {
    setState('loading');
    const query = new URLSearchParams({ limit: '25' });
    if (category !== '') query.set('category', category);
    if (status !== '') query.set('status', status);
    void api
      .surveys(`?${query.toString()}`)
      .then((page) => {
        setItems(page.items);
        setState('ready');
      })
      .catch((error: unknown) => {
        setState(error instanceof SurveyApiError && error.kind === 'denied' ? 'denied' : 'error');
      });
  }, [api, category, status]);
  useEffect(() => {
    queueMicrotask(load);
  }, [load]);
  const visible = useMemo(
    () =>
      items.filter((item) =>
        item.machineCode.toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale)),
      ),
    [items, locale, search],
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
        <a className="primary-link" href={`/${locale}/staff/surveys/new`}>
          {messages.createSurvey}
        </a>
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
          <label>
            {messages.status}
            <select
              onChange={(event) => {
                setStatus(event.target.value as '' | 'ACTIVE' | 'ARCHIVED');
              }}
              value={status}
            >
              <option value="">—</option>
              <option>ACTIVE</option>
              <option>ARCHIVED</option>
            </select>
          </label>
        </form>
      </Surface>
      <div aria-live="polite" className="mt-5">
        {state === 'loading' ? (
          <LoadingIndicator label={messages.loading} />
        ) : state === 'error' || state === 'denied' ? (
          <Surface>
            <p role="alert">{messages.error}</p>
            <Button className="mt-3" onClick={load}>
              {locale === 'tr' ? 'Yeniden dene' : locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
            </Button>
          </Surface>
        ) : visible.length === 0 ? (
          <Surface>
            <p>{messages.emptySurveys}</p>
          </Surface>
        ) : (
          <ul className="entity-grid">
            {visible.map((survey) => (
              <li key={survey.reference}>
                <a className="entity-card" href={`/${locale}/staff/surveys/${survey.reference}`}>
                  <span className={`status-pill status-${survey.status.toLowerCase()}`}>
                    {survey.status}
                  </span>
                  <h2>{survey.machineCode}</h2>
                  <p>
                    {messages.category}: {survey.category}
                  </p>
                  <dl>
                    <div>
                      <dt>{locale === 'en' ? 'Draft' : 'DRAFT'}</dt>
                      <dd>
                        {survey.draftVersionReference === undefined
                          ? '—'
                          : survey.draftVersionReference.slice(0, 8)}
                      </dd>
                    </div>
                    <div>
                      <dt>{locale === 'en' ? 'Published' : 'PUBLISHED'}</dt>
                      <dd>
                        {survey.latestPublishedVersionReference === undefined
                          ? '—'
                          : survey.latestPublishedVersionReference.slice(0, 8)}
                      </dd>
                    </div>
                  </dl>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
