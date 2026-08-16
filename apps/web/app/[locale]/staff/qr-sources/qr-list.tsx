'use client';
import type { QrSourceStatus, QrSourceSummaryContract } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { consumeStepUpCompleteMarker, StepUpButton } from '../admin/admin-ui';
import { SurveyApiError } from '../survey-api';
import { useSurveyContext } from '../survey-shell';
export const QrList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly QrSourceSummaryContract[]>([]);
  const [status, setStatus] = useState<QrSourceStatus | ''>('');
  const [machineCode, setMachineCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const loadRevision = useRef(0);
  const [stepUpComplete] = useState(consumeStepUpCompleteMarker);
  const load = useCallback(async (): Promise<void> => {
    const revision = loadRevision.current + 1;
    loadRevision.current = revision;
    setLoading(true);
    try {
      const page = await api.qrSources(`?limit=25${status === '' ? '' : `&status=${status}`}`);
      if (revision !== loadRevision.current) return;
      setItems(page.items);
      setLoading(false);
    } catch (caught: unknown) {
      if (revision !== loadRevision.current) return;
      setError(caught);
      setLoading(false);
    }
  }, [api, status]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const create = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await api.createQr(machineCode);
      setMachineCode('');
      await load();
    } catch (caught: unknown) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / QR</p>
          <h1>{messages.qrSources}</h1>
          <p>
            {locale === 'en'
              ? 'Manage governed public distribution links and immutable binding history.'
              : messages.lifecycle}
          </p>
        </div>
        <a className="secondary-link" href={`/${locale}/staff/qr-sources/organization`}>
          {locale === 'tr'
            ? 'Organizasyon / Bölümler'
            : locale === 'ar'
              ? 'الهيكل التنظيمي / الأقسام'
              : 'Organization / Locations'}
        </a>
      </div>
      <Surface className="filter-surface">
        <p>
          {locale === 'en'
            ? 'A new source is inactive and opens no survey until you explicitly bind it to a published survey version and governed distribution context.'
            : locale === 'tr'
              ? 'Yeni kaynak etkin değildir; yayımlanmış bir anket sürümüne ve yönetilen dağıtım bağlamına açıkça bağlanana kadar hiçbir anketi açmaz.'
              : 'يكون المصدر الجديد غير نشط ولا يفتح أي استبيان حتى يتم ربطه صراحةً بإصدار استبيان منشور وسياق توزيع مُدار.'}
        </p>
        {stepUpComplete ? (
          <p className="admin-status mt-3" role="status">
            {locale === 'en'
              ? 'Additional verification succeeded. Review the machine code and click Create QR source again.'
              : locale === 'tr'
                ? 'Ek doğrulama tamamlandı. Makine kodunu gözden geçirip QR kaynağı oluştur düğmesine yeniden tıklayın.'
                : 'اكتمل التحقق الإضافي. راجع رمز الجهاز ثم انقر على إنشاء مصدر QR مرة أخرى.'}
          </p>
        ) : null}
        {error instanceof SurveyApiError && error.kind === 'step-up' ? (
          <div className="error-banner mt-3" role="alert">
            <p>
              {locale === 'en'
                ? 'Additional verification is required. No QR source was created.'
                : locale === 'tr'
                  ? 'Ek doğrulama gerekli. QR kaynağı oluşturulmadı.'
                  : 'يلزم تحقق إضافي. لم يتم إنشاء مصدر QR.'}
            </p>
            <StepUpButton
              actionLabel={
                locale === 'en'
                  ? 'Continue to verification'
                  : locale === 'tr'
                    ? 'Doğrulamaya devam et'
                    : 'متابعة التحقق'
              }
              errorLabel={messages.error}
              messages={{ networkError: messages.error, stepUpAction: messages.createQr }}
              purpose="OTHER_APPROVED_SENSITIVE_ACTION"
              returnPath={`/${locale}/staff/qr-sources`}
            />
          </div>
        ) : error === undefined ? null : (
          <p className="error-banner mt-3" role="alert">
            {messages.error}
          </p>
        )}
        <form className="filter-grid" onSubmit={(event) => void create(event)}>
          <label>
            {messages.machineCode}
            <input
              pattern="[a-z][a-z0-9_]{2,79}"
              required
              value={machineCode}
              onChange={(event) => {
                setMachineCode(event.target.value);
              }}
            />
          </label>
          <Button disabled={busy} type="submit">
            {messages.createQr}
          </Button>
          <label>
            {messages.status}
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as QrSourceStatus | '');
              }}
            >
              <option value="">—</option>
              {(['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED'] as const).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </form>
      </Surface>
      {loading ? (
        <div className="mt-5">
          <LoadingIndicator label={messages.loading} />
        </div>
      ) : items.length === 0 ? (
        <Surface className="mt-5">
          <p>{messages.emptyQr}</p>
        </Surface>
      ) : (
        <ul className="entity-grid mt-5">
          {items.map((item) => (
            <li key={item.reference}>
              <a className="entity-card" href={`/${locale}/staff/qr-sources/${item.reference}`}>
                <span className={`status-pill status-${item.status.toLowerCase()}`}>
                  {item.status}
                </span>
                <h2>{item.machineCode}</h2>
                <p className="public-reference" dir="ltr">
                  {item.publicReference.slice(0, 18)}…
                </p>
                <p>
                  {messages.version}: {item.version}
                </p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
