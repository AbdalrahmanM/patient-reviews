'use client';

import type {
  GovernedDistributionContextContract,
  QrSourceSummaryContract,
  SurveySummaryContract,
} from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { useSurveyContext } from '../../survey-shell';

export const RoomSurveyList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [surveys, setSurveys] = useState<readonly SurveySummaryContract[]>([]);
  const [sources, setSources] = useState<readonly QrSourceSummaryContract[]>([]);
  const [contexts, setContexts] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void Promise.all([
      api.surveys('?status=ACTIVE&limit=100'),
      api.qrSources('?limit=100'),
      api.governedContexts(locale),
    ])
      .then(([surveyPage, sourcePage, contextPage]) => {
        setSurveys(
          surveyPage.items.filter((survey) => survey.machineCode.startsWith('room_experience_')),
        );
        setSources(sourcePage.items);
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
