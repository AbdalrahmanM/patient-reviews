'use client';
import type {
  GovernedDistributionContextContract,
  QrDistributionContext,
  QrSourceBindingContract,
  SurveyDetailContract,
  SurveyVersionContract,
} from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import Image from 'next/image';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  consumeStepUpCompleteMarker,
  isStepUpError,
  ProtectedMutationStepUpPanel,
} from '../../admin/admin-ui';
import { type CanonicalQrSourceDetail, SurveyApiError } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';

interface VersionPresentation {
  readonly machineCode: string;
  readonly survey: SurveyDetailContract;
  readonly title: string;
  readonly version: SurveyVersionContract;
}

const copy = {
  en: {
    bindingStatus: 'Current binding status',
    bind: 'Bind published version and context',
    context: 'Distribution context',
    current: 'Current',
    effective: 'Effective date',
    location: 'Configured location',
    previewError: 'The protected QR image could not be loaded.',
    published: 'Published survey version',
    publicAvailability: 'Public resolution availability',
    qrRevision: 'QR source revision',
    rebind: 'Rebind to published version',
    rebindConfirm: 'Rebind this QR source while retaining its current context?',
    resolvable: 'Available',
    select: 'Select a published version',
    selectContext: 'Select a governed distribution context',
    unavailable: 'Unavailable',
    warning:
      'This QR source is active, but its bound survey version is unavailable. Rebind it to a published version.',
    roomLanding: 'Room landing',
    surveyCapability: 'Survey',
    facilityIssueCapability: 'Facility Issue',
    notBound: 'Not bound',
  },
  tr: {
    bindingStatus: 'Geçerli bağlama durumu',
    bind: 'Yayımlanmış sürümü ve bağlamı bağla',
    context: 'Dağıtım bağlamı',
    current: 'Geçerli',
    effective: 'Geçerlilik tarihi',
    location: 'Yapılandırılmış konum',
    previewError: 'Korunan QR görüntüsü yüklenemedi.',
    published: 'Yayımlanmış anket sürümü',
    publicAvailability: 'Genel erişim kullanılabilirliği',
    qrRevision: 'QR kaynağı revizyonu',
    rebind: 'Yayımlanmış sürüme yeniden bağla',
    rebindConfirm: 'Geçerli bağlam korunarak bu QR kaynağı yeniden bağlansın mı?',
    resolvable: 'Kullanılabilir',
    select: 'Yayımlanmış bir sürüm seçin',
    selectContext: 'Yönetilen bir dağıtım bağlamı seçin',
    unavailable: 'Kullanılamıyor',
    warning:
      'Bu QR kaynağı etkin, ancak bağlı anket sürümü kullanılamıyor. Yayımlanmış bir sürüme yeniden bağlayın.',
    roomLanding: 'Oda sayfası',
    surveyCapability: 'Anket',
    facilityIssueCapability: 'Tesis sorunu',
    notBound: 'Bağlı değil',
  },
  ar: {
    bindingStatus: 'حالة الربط الحالي',
    bind: 'ربط الإصدار المنشور وسياق التوزيع',
    context: 'سياق التوزيع',
    current: 'حالي',
    effective: 'تاريخ السريان',
    location: 'الموقع المهيأ',
    previewError: 'تعذر تحميل صورة QR المحمية.',
    published: 'إصدار الاستبيان المنشور',
    publicAvailability: 'توفر الوصول العام',
    qrRevision: 'مراجعة مصدر QR',
    rebind: 'إعادة الربط بإصدار منشور',
    rebindConfirm: 'هل تريد إعادة ربط مصدر QR مع الاحتفاظ بالسياق الحالي؟',
    resolvable: 'متاح',
    select: 'اختر إصدارًا منشورًا',
    selectContext: 'اختر سياق توزيع مُدارًا',
    unavailable: 'غير متاح',
    warning: 'مصدر QR هذا نشط، لكن إصدار الاستبيان المرتبط به غير متاح. أعد ربطه بإصدار منشور.',
    roomLanding: 'صفحة الغرفة',
    surveyCapability: 'الاستبيان',
    facilityIssueCapability: 'مشكلة المرفق',
    notBound: 'غير مرتبط',
  },
} as const;

const contextType = (context: QrDistributionContext): keyof QrDistributionContext | undefined =>
  (
    [
      'contextReference',
      'locationReference',
      'departmentReference',
      'unitReference',
      'floorReference',
    ] as const
  ).find((key) => context[key] !== undefined);

export const QrDetail = ({
  sourceReference,
}: {
  readonly sourceReference: string;
}): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const labels = copy[locale];
  const [source, setSource] = useState<CanonicalQrSourceDetail>();
  const [history, setHistory] = useState<readonly QrSourceBindingContract[]>([]);
  const [presentations, setPresentations] = useState<ReadonlyMap<string, VersionPresentation>>(
    new Map(),
  );
  const [eligible, setEligible] = useState<readonly VersionPresentation[]>([]);
  const [contexts, setContexts] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [selectedReference, setSelectedReference] = useState('');
  const [selectedContextReference, setSelectedContextReference] = useState('');
  const [artifactUrl, setArtifactUrl] = useState<string>();
  const [artifactError, setArtifactError] = useState(false);
  const [error, setError] = useState<unknown>();
  const loadRevision = useRef(0);
  const [stepUpComplete] = useState(consumeStepUpCompleteMarker);
  const load = useCallback(async (): Promise<void> => {
    const revision = loadRevision.current + 1;
    loadRevision.current = revision;
    try {
      const [detail, bindings, surveyPage, governedContexts] = await Promise.all([
        api.qrSource(sourceReference),
        api.qrBindings(sourceReference),
        api.surveys('?limit=50&status=ACTIVE'),
        api.governedContexts(locale),
      ]);
      const surveys = await Promise.all(surveyPage.items.map((item) => api.survey(item.reference)));
      const publishedPairs = surveys.flatMap((survey) =>
        survey.versions
          .filter((version) => version.status === 'PUBLISHED')
          .map((version) => ({ survey, reference: version.reference })),
      );
      const allReferences = [
        ...new Set([
          ...bindings.map((item) => item.surveyVersionReference),
          ...publishedPairs.map((item) => item.reference),
        ]),
      ];
      const versions = await Promise.all(allReferences.map((reference) => api.version(reference)));
      const surveyByReference = new Map(surveys.map((survey) => [survey.reference, survey]));
      const rows = versions.flatMap((version): readonly VersionPresentation[] => {
        const survey = surveyByReference.get(version.surveyReference);
        if (survey === undefined) return [];
        return [
          {
            machineCode: survey.machineCode,
            survey,
            title:
              version.translations.find((item) => item.locale === locale)?.title ??
              survey.machineCode,
            version,
          },
        ];
      });
      if (revision !== loadRevision.current) return;
      const byReference = new Map(rows.map((row) => [row.version.reference, row]));
      setSource(detail);
      setHistory(bindings);
      setPresentations(byReference);
      setEligible(
        rows.filter((row) => row.version.status === 'PUBLISHED' && row.survey.status === 'ACTIVE'),
      );
      setContexts(governedContexts);
      setSelectedReference('');
      const boundContext = detail.currentBinding?.context;
      setSelectedContextReference(
        governedContexts.find((item) =>
          boundContext?.contextReference !== undefined
            ? item.reference === boundContext.contextReference
            : item.type === 'DEPARTMENT'
              ? item.reference === boundContext?.departmentReference
              : item.type === 'UNIT'
                ? item.reference === boundContext?.unitReference
                : item.type === 'FLOOR'
                  ? item.reference === boundContext?.floorReference
                  : item.reference === boundContext?.locationReference,
        )?.reference ?? '',
      );
      setError(undefined);
    } catch (caught: unknown) {
      if (revision !== loadRevision.current) return;
      setError(caught);
    }
  }, [api, locale, sourceReference]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  useEffect(() => {
    let active = true;
    let url: string | undefined;
    if (source === undefined) return;
    void api
      .artifact(source.reference, 'svg')
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setArtifactUrl(url);
      })
      .catch(() => {
        if (active) setArtifactError(true);
      });
    return () => {
      active = false;
      if (url !== undefined) URL.revokeObjectURL(url);
    };
  }, [api, source]);

  const currentPresentation =
    source?.currentBinding === undefined
      ? undefined
      : presentations.get(source.currentBinding.surveyVersionReference);
  const publiclyResolvable =
    source?.status === 'ACTIVE' &&
    currentPresentation?.version.status === 'PUBLISHED' &&
    currentPresentation.survey.status === 'ACTIVE';
  const isRoomQr = source?.currentPlacement?.contextType === 'ROOM';
  const placementContext =
    source?.currentPlacement === undefined
      ? undefined
      : contexts.find((context) => context.reference === source.currentPlacement?.contextReference);
  const sourceDisplayName = isRoomQr
    ? (placementContext?.path ?? source.machineCode)
    : source?.machineCode;
  const publicTargetAvailable = isRoomQr ? source.status === 'ACTIVE' : publiclyResolvable;
  const currentContextType =
    source?.currentBinding === undefined ? undefined : contextType(source.currentBinding.context);
  const publicUrl = source?.canonicalUrl ?? '';
  const formatDate = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }),
    [locale],
  );

  const download = async (format: 'svg' | 'png'): Promise<void> => {
    if (source === undefined) return;
    try {
      const blob = await api.artifact(source.reference, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${source.machineCode}.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setArtifactError(true);
    }
  };

  if (source === undefined)
    return error ? (
      <Surface>
        <p role="alert">{messages.error}</p>
      </Surface>
    ) : (
      <LoadingIndicator label={messages.loading} />
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">{messages.qrSources}</p>
          <h1>{sourceDisplayName}</h1>
          {isRoomQr ? (
            <p>
              {messages.machineCode}: {source.machineCode}
            </p>
          ) : null}
          <p>
            <span className={`status-pill status-${source.status.toLowerCase()}`}>
              {source.status}
            </span>{' '}
            {labels.qrRevision}: {source.version}
          </p>
        </div>
        <a className="secondary-link" href={`/${locale}/staff/qr-sources`}>
          {messages.qrSources}
        </a>
      </div>
      {stepUpComplete ? (
        <div className="admin-status mt-3" role="status">
          {locale === 'en'
            ? 'Additional verification succeeded. Review the selections and click Bind again.'
            : locale === 'tr'
              ? 'Ek doğrulama tamamlandı. Seçimleri gözden geçirip bağlama düğmesine yeniden tıklayın.'
              : 'اكتمل التحقق الإضافي. راجع الاختيارات ثم اضغط زر الربط مرة أخرى.'}
        </div>
      ) : null}

      {isStepUpError(error) ? (
        <ProtectedMutationStepUpPanel
          errorLabel={messages.error}
          locale={locale}
          returnPath={`/${locale}/staff/qr-sources/${sourceReference}`}
        />
      ) : error === undefined ? null : (
        <div className="error-banner" role="alert">
          {messages.error}
        </div>
      )}
      {source.status === 'ACTIVE' && !publiclyResolvable && !isRoomQr ? (
        <div className="error-banner" role="alert">
          {labels.warning}
        </div>
      ) : null}
      <div className="detail-grid">
        <Surface>
          <h2>{messages.preview}</h2>
          <div className="qr-preview">
            {artifactUrl === undefined ? (
              artifactError ? (
                <p role="alert">{labels.previewError}</p>
              ) : (
                <LoadingIndicator label={messages.loading} />
              )
            ) : (
              <Image
                alt={`QR: ${source.machineCode}`}
                height={512}
                src={artifactUrl}
                unoptimized
                width={512}
              />
            )}
            <code dir="ltr">{publicUrl}</code>
          </div>
          <div className="button-row">
            <Button className="admin-button-secondary" onClick={() => void download('svg')}>
              {messages.downloadSvg}
            </Button>
            <Button className="admin-button-secondary" onClick={() => void download('png')}>
              {messages.downloadPng}
            </Button>
            {publicTargetAvailable ? (
              <a className="primary-link" href={publicUrl} rel="noreferrer" target="_blank">
                {messages.preview}
              </a>
            ) : (
              <span className="secondary-link" aria-disabled="true">
                {messages.preview} — {labels.unavailable}
              </span>
            )}
          </div>
        </Surface>
        <Surface>
          <h2>{labels.bindingStatus}</h2>
          <dl>
            <dt>{labels.bindingStatus}</dt>
            <dd>{source.currentBinding === undefined ? labels.unavailable : labels.current}</dd>
            <dt>{messages.lifecycle}</dt>
            <dd>{source.status}</dd>
            <dt>{labels.publicAvailability}</dt>
            <dd>{publicTargetAvailable ? labels.resolvable : labels.unavailable}</dd>
            {isRoomQr ? (
              <>
                <dt>{labels.roomLanding}</dt>
                <dd>{labels.resolvable}</dd>
                <dt>{labels.surveyCapability}</dt>
                <dd>{publiclyResolvable ? labels.resolvable : labels.notBound}</dd>
                <dt>{labels.facilityIssueCapability}</dt>
                <dd>{labels.resolvable}</dd>
              </>
            ) : null}
            <dt>{labels.published}</dt>
            <dd>
              {currentPresentation === undefined
                ? labels.unavailable
                : `${currentPresentation.title} — ${currentPresentation.machineCode} — ${String(currentPresentation.version.versionNumber)} — ${currentPresentation.version.status}`}
            </dd>
            <dt>{labels.context}</dt>
            <dd>
              {currentContextType === undefined
                ? labels.unavailable
                : `${currentContextType.replace('Reference', '')}: ${labels.location}`}
            </dd>
            <dt>{labels.effective}</dt>
            <dd>
              {source.currentBinding === undefined
                ? labels.unavailable
                : formatDate.format(source.currentBinding.effectiveFrom)}
            </dd>
          </dl>
        </Surface>
        <Surface>
          <h2>{messages.lifecycle}</h2>
          <div className="button-column">
            {source.status === 'INACTIVE' ? (
              <Button
                disabled={source.currentBinding === undefined}
                onClick={() =>
                  void api
                    .transition(source.reference, 'activate', 'ADMINISTRATIVE', source.version)
                    .then(load)
                    .catch((caught: unknown) => {
                      setError(caught);
                    })
                }
              >
                Activate
              </Button>
            ) : null}
            {source.status === 'ACTIVE' ? (
              <Button
                onClick={() => {
                  if (window.confirm('Suspend this public source?'))
                    void api
                      .transition(source.reference, 'suspend', 'ADMINISTRATIVE', source.version)
                      .then(load)
                      .catch((caught: unknown) => {
                        setError(caught);
                      });
                }}
              >
                {messages.suspend}
              </Button>
            ) : null}
            {source.status === 'SUSPENDED' ? (
              <Button
                onClick={() =>
                  void api
                    .transition(source.reference, 'reactivate', 'ADMINISTRATIVE', source.version)
                    .then(load)
                    .catch((caught: unknown) => {
                      setError(caught);
                    })
                }
              >
                {messages.reactivate}
              </Button>
            ) : null}
            {source.status !== 'RETIRED' ? (
              <>
                <Button
                  className="admin-button-secondary"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Rotate the public URL? The old URL will become unavailable immediately.',
                      )
                    )
                      void api
                        .rotate(source.reference, source.version)
                        .then(load)
                        .catch((caught: unknown) => {
                          setError(caught);
                        });
                  }}
                >
                  {messages.rotate}
                </Button>
                <Button
                  className="admin-button-danger"
                  onClick={() => {
                    if (window.confirm(messages.retireWarning))
                      void api
                        .transition(source.reference, 'retire', 'ADMINISTRATIVE', source.version)
                        .then(load)
                        .catch((caught: unknown) => {
                          setError(caught);
                        });
                  }}
                >
                  {messages.retire}
                </Button>
              </>
            ) : (
              <p className="irreversible-marker">{messages.retireWarning}</p>
            )}
          </div>
        </Surface>
      </div>
      <Surface className="mt-5">
        <h2>{source.currentBinding === undefined ? labels.bind : labels.rebind}</h2>
        <form
          className="filter-grid"
          onSubmit={(event: SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();
            const selectedContext = contexts.find(
              (item) => item.reference === selectedContextReference,
            );
            if (
              selectedReference !== '' &&
              selectedContext !== undefined &&
              (source.currentBinding === undefined || window.confirm(labels.rebindConfirm))
            )
              void api
                .bind(
                  source.reference,
                  selectedReference,
                  { contextReference: selectedContext.reference },
                  source.currentBinding === undefined
                    ? 'INITIAL_ASSIGNMENT'
                    : 'SURVEY_VERSION_CHANGE',
                  source.version,
                )
                .then(load)
                .catch((caught: unknown) => {
                  setError(caught);
                  if (caught instanceof SurveyApiError && caught.kind === 'stale') void load();
                });
          }}
        >
          <label>
            {labels.published}
            <select
              required
              value={selectedReference}
              onChange={(event) => {
                setSelectedReference(event.target.value);
              }}
            >
              <option value="">{labels.select}</option>
              {eligible.map((item) => (
                <option key={item.version.reference} value={item.version.reference}>
                  {item.title} — {item.machineCode} — {item.version.versionNumber} —{' '}
                  {item.version.status}
                  {item.version.publishedAt === undefined
                    ? ''
                    : ` — ${new Intl.DateTimeFormat(locale).format(item.version.publishedAt)}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            {labels.context}
            <select
              required
              value={selectedContextReference}
              onChange={(event) => {
                setSelectedContextReference(event.target.value);
              }}
            >
              <option value="">{labels.selectContext}</option>
              {contexts.map((item) => (
                <option key={item.reference} value={item.reference}>
                  {item.path || item.label} — {item.type}
                </option>
              ))}
            </select>
          </label>
          <Button
            disabled={selectedReference === '' || selectedContextReference === ''}
            type="submit"
          >
            {source.currentBinding === undefined ? labels.bind : labels.rebind}
          </Button>
        </form>
      </Surface>
      <Surface className="mt-5">
        <h2>{messages.history}</h2>
        {history.length === 0 ? (
          <p>{messages.emptyQr}</p>
        ) : (
          <ol className="timeline">
            {history.map((binding, index) => {
              const item = presentations.get(binding.surveyVersionReference);
              return (
                <li key={`${binding.effectiveFrom.toISOString()}-${String(index)}`}>
                  <strong>{binding.endedAt === undefined ? labels.current : binding.reason}</strong>
                  <br />
                  {labels.published}:{' '}
                  {item === undefined
                    ? labels.unavailable
                    : `${item.title} — ${item.machineCode} — ${String(item.version.versionNumber)} — ${item.version.status}`}
                  <br />
                  {labels.context}:{' '}
                  {contextType(binding.context)?.replace('Reference', '') ?? labels.unavailable}:{' '}
                  {labels.location}
                  <br />
                  {formatDate.format(binding.effectiveFrom)}
                  {binding.endedAt === undefined
                    ? ` — ${labels.current}`
                    : ` — ${formatDate.format(binding.endedAt)}`}
                </li>
              );
            })}
          </ol>
        )}
      </Surface>
    </>
  );
};
