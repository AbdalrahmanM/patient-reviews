'use client';

import type {
  GovernedDistributionContextContract,
  QrSourceSummaryContract,
  SurveySummaryContract,
} from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import type { SurveyAdministrationApi } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';

interface ReferencePage<T extends { readonly reference: string }> {
  readonly items: readonly T[];
  readonly nextCursor?: string;
}

const loadPages = async <T extends { readonly reference: string }>(
  loadPage: (cursor?: string) => Promise<ReferencePage<T>>,
): Promise<readonly T[]> => {
  const items = new Map<string, T>();
  const cursors = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await loadPage(cursor);
    page.items.forEach((item) => items.set(item.reference, item));
    cursor = page.nextCursor;
    if (cursor !== undefined && cursors.has(cursor)) {
      throw new Error('Pagination cursor repeated');
    }
    if (cursor !== undefined) cursors.add(cursor);
  } while (cursor !== undefined);
  return [...items.values()];
};

const loadQrSources = async (
  api: Pick<SurveyAdministrationApi, 'qrSources'>,
): Promise<readonly QrSourceSummaryContract[]> =>
  loadPages((cursor) =>
    api.qrSources(
      `?limit=50${cursor === undefined ? '' : `&cursor=${encodeURIComponent(cursor)}`}`,
    ),
  );

const loadSurveys = async (
  api: Pick<SurveyAdministrationApi, 'surveys'>,
): Promise<readonly SurveySummaryContract[]> =>
  loadPages((cursor) =>
    api.surveys(
      `?status=ACTIVE&limit=50${cursor === undefined ? '' : `&cursor=${encodeURIComponent(cursor)}`}`,
    ),
  );

export const RoomSurveyList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [surveys, setSurveys] = useState<readonly SurveySummaryContract[]>([]);
  const [sources, setSources] = useState<readonly QrSourceSummaryContract[]>([]);
  const [contexts, setContexts] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void Promise.all([loadSurveys(api), loadQrSources(api), api.governedContexts(locale)])
      .then(([surveyPage, sourcePage, contextPage]) => {
        setSurveys(
          surveyPage.filter((survey) => survey.machineCode.startsWith('room_experience_')),
        );
        setSources(sourcePage);
        setContexts(contextPage);
        setLoading(false);
      })
      .catch(() => {
        setFailed(true);
        setLoading(false);
      });
  }, [api, locale]);
  const roomName = (source: QrSourceSummaryContract): string => {
    const reference =
      source.currentPlacement?.contextType === 'ROOM'
        ? source.currentPlacement.contextReference
        : undefined;
    const room = contexts.find((context) => context.reference === reference);
    return room?.displayCode ?? room?.label ?? source.machineCode;
  };
  if (loading) return <LoadingIndicator label={messages.loading} />;
  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / {messages.surveys}</p>
          <h1>
            {locale === 'tr'
              ? 'Oda değerlendirme anketleri'
              : locale === 'ar'
                ? 'استبيانات تقييم الغرف'
                : 'Room experience surveys'}
          </h1>
          <p>
            {locale === 'tr'
              ? 'Tek bir yayımlanmış anket sürümünü birden çok sabit Oda QR koduna dağıtın.'
              : locale === 'ar'
                ? 'وزّع إصدار استبيان منشور واحد على عدة رموز QR ثابتة للغرف.'
                : 'Distribute one published survey version to many stable Room QR codes.'}
          </p>
        </div>
        <a className="primary-link" href={`/${locale}/staff/surveys/new?roomExperience=1`}>
          {locale === 'tr'
            ? 'Yeni oda değerlendirme anketi oluştur'
            : locale === 'ar'
              ? 'إنشاء استبيان تقييم غرف جديد'
              : 'Create room experience survey'}
        </a>
      </div>
      {failed ? (
        <Surface>
          <p role="alert">{messages.error}</p>
        </Surface>
      ) : surveys.length === 0 ? (
        <Surface>
          <p>
            {locale === 'tr'
              ? 'Oda değerlendirme anketi bulunamadı.'
              : locale === 'ar'
                ? 'لا يوجد استبيان تقييم غرف.'
                : 'No Room experience survey found.'}
          </p>
        </Surface>
      ) : (
        <ul className="entity-grid">
          {surveys.map((survey) => {
            const distributions = sources.filter(
              (source) =>
                source.currentPlacement?.contextType === 'ROOM' &&
                source.currentBinding?.surveyVersionReference ===
                  survey.latestPublishedVersionReference,
            );
            return (
              <li key={survey.reference}>
                <Surface>
                  <span className={`status-pill status-${survey.status.toLowerCase()}`}>
                    {survey.status}
                  </span>
                  <h2>{survey.machineCode}</h2>
                  <dl>
                    <div>
                      <dt>{messages.published}</dt>
                      <dd>{survey.latestPublishedVersionReference?.slice(0, 8) ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>{messages.draft}</dt>
                      <dd>
                        {survey.draftVersionReference === undefined
                          ? '—'
                          : locale === 'tr'
                            ? 'Var'
                            : locale === 'ar'
                              ? 'موجودة'
                              : 'Exists'}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {locale === 'tr'
                          ? 'Oda dağıtımları'
                          : locale === 'ar'
                            ? 'توزيعات الغرف'
                            : 'Room distributions'}
                      </dt>
                      <dd>{distributions.length}</dd>
                    </div>
                  </dl>
                  {distributions.length === 0 ? null : (
                    <p>{distributions.map(roomName).join(' · ')}</p>
                  )}
                  <div className="button-row">
                    <a
                      className="primary-link"
                      href={`/${locale}/staff/surveys/${survey.reference}?roomExperience=1`}
                    >
                      {locale === 'tr'
                        ? 'Soruları düzenle'
                        : locale === 'ar'
                          ? 'تعديل الأسئلة'
                          : 'Edit questions'}
                    </a>
                    <a
                      className="secondary-link"
                      href={`/${locale}/staff/qr-sources/organization?surveyVersionReference=${encodeURIComponent(survey.latestPublishedVersionReference ?? '')}`}
                    >
                      {locale === 'tr'
                        ? 'Oda dağıtımını yönet'
                        : locale === 'ar'
                          ? 'إدارة توزيع الغرف'
                          : 'Manage room distribution'}
                    </a>
                  </div>
                </Surface>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
