'use client';
import type { QrSourceStatus, QrSourceSummaryContract } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  consumeStepUpCompleteMarker,
  isStepUpError,
  ProtectedMutationStepUpPanel,
} from '../admin/admin-ui';
import { useSurveyContext } from '../survey-shell';
export const QrList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly QrSourceSummaryContract[]>([]);
  const [status, setStatus] = useState<QrSourceStatus | ''>('');
  const [machineCode, setMachineCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [displayNames, setDisplayNames] = useState<ReadonlyMap<string, string>>(new Map());
  const loadRevision = useRef(0);
  const [stepUpComplete] = useState(consumeStepUpCompleteMarker);
  const load = useCallback(async (): Promise<void> => {
    const revision = loadRevision.current + 1;
    loadRevision.current = revision;
    setLoading(true);
    try {
      const [page, contexts] = await Promise.all([
        api.qrSources(`?limit=50${status === '' ? '' : `&status=${status}`}`),
        api.governedContexts(locale),
      ]);
      const names = new Map<string, string>();
      await Promise.all(
        page.items.map(async (item) => {
          const placement =
            item.currentPlacement?.contextType === 'ROOM'
              ? contexts.find(
                  (context) => context.reference === item.currentPlacement?.contextReference,
                )
              : undefined;
          if (placement !== undefined) {
            names.set(item.reference, placement.path);
            return;
          }
          const binding = item.currentBinding;
          if (binding === undefined) return;
          const version = await api.version(binding.surveyVersionReference);
          const title = version.translations.find((entry) => entry.locale === locale)?.title;
          const context = contexts.find((entry) =>
            Object.values(binding.context).includes(entry.reference),
          );
          if (title !== undefined)
            names.set(
              item.reference,
              `${title}${context === undefined ? '' : ` — ${context.path}`}`,
            );
        }),
      );
      if (revision !== loadRevision.current) return;
      setItems(page.items);
      setDisplayNames(names);
      setLoading(false);
    } catch (caught: unknown) {
      if (revision !== loadRevision.current) return;
      setError(caught);
      setLoading(false);
    }
  }, [api, locale, status]);
  const text =
    locale === 'tr'
      ? {
          active: "Aktif QR'lar",
          cancel: 'İptal',
          clear: 'Seçimi temizle',
          code: 'Kod',
          edit: "QR'ları düzenle",
          inactive: "Kullanım dışı QR'lar",
          remove: 'Kalıcı olarak kaldır',
          selectedCard: 'Seçildi',
          unavailable: 'Etkin QR seçilemez',
          selected: 'QR seçildi',
        }
      : locale === 'ar'
        ? {
            active: 'رموز QR النشطة',
            cancel: 'إلغاء',
            clear: 'مسح التحديد',
            code: 'الرمز',
            edit: 'تعديل رموز QR',
            inactive: 'رموز QR خارج الخدمة',
            remove: 'إزالة نهائيًا',
            selectedCard: 'محدد',
            unavailable: 'لا يمكن تحديد رمز QR نشط',
            selected: 'رمز QR محدد',
          }
        : {
            active: 'Active QR sources',
            cancel: 'Cancel',
            clear: 'Clear selection',
            code: 'Code',
            edit: 'Edit QR sources',
            inactive: 'Out-of-service QR sources',
            remove: 'Remove permanently',
            selectedCard: 'Selected',
            unavailable: 'Active QR sources cannot be selected',
            selected: 'QR selected',
          };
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
  const removeSelected = async (): Promise<void> => {
    const sources = items
      .filter((item) => selected.has(item.reference) && item.status !== 'ACTIVE')
      .map((item) => ({ expectedVersion: item.version, reference: item.reference }));
    if (
      sources.length === 0 ||
      !window.confirm(`${String(sources.length)} ${text.selected}. ${text.remove}?`)
    )
      return;
    setError(undefined);
    try {
      await api.removeQrSources(sources);
      setSelected(new Set());
      setEditing(false);
      await load();
    } catch (caught: unknown) {
      setError(caught);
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
        <Button
          className="admin-button-secondary"
          onClick={() => {
            setEditing(true);
          }}
        >
          {text.edit}
        </Button>
      </div>
      <Surface className="mt-5">
        <h2>
          {locale === 'tr'
            ? 'Oda QR ve değerlendirme yönetimi'
            : locale === 'ar'
              ? 'إدارة QR وتقييمات الغرف'
              : 'Room QR & survey management'}
        </h2>
        <p>
          {locale === 'tr'
            ? 'Oda hiyerarşisini, sabit QR kodlarını ve aynı anketin seçili odalara dağıtımını birlikte yönetin.'
            : locale === 'ar'
              ? 'أدر تسلسل الغرف ورموز QR الثابتة وتوزيع الاستبيان نفسه على الغرف المحددة.'
              : 'Manage the Room hierarchy, stable QR codes, and distribution of one survey to selected Rooms.'}
        </p>
        <a className="primary-link" href={`/${locale}/staff/qr-sources/organization`}>
          {locale === 'tr'
            ? 'Oda QR ve değerlendirme yönetimini aç'
            : locale === 'ar'
              ? 'فتح إدارة QR وتقييمات الغرف'
              : 'Open Room QR & survey management'}
        </a>
      </Surface>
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
        {isStepUpError(error) ? (
          <ProtectedMutationStepUpPanel
            errorLabel={messages.error}
            locale={locale}
            returnPath={`/${locale}/staff/qr-sources`}
          />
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
      {editing ? (
        <div className="button-row mt-5" role="status">
          <strong>
            {selected.size} {text.selected}
          </strong>
          <Button
            onClick={() => {
              setSelected(new Set());
            }}
          >
            {text.clear}
          </Button>
          <Button
            onClick={() => {
              setEditing(false);
              setSelected(new Set());
            }}
          >
            {text.cancel}
          </Button>
          <Button
            className="admin-button-danger"
            disabled={selected.size === 0}
            onClick={() => void removeSelected()}
          >
            {text.remove}
          </Button>
        </div>
      ) : null}
      {loading ? (
        <div className="mt-5">
          <LoadingIndicator label={messages.loading} />
        </div>
      ) : items.length === 0 ? (
        <Surface className="mt-5">
          <p>{messages.emptyQr}</p>
        </Surface>
      ) : (
        <div className="mt-5">
          {(
            [
              ['ACTIVE', text.active],
              ['OUT', text.inactive],
            ] as const
          ).map(([group, heading]) => {
            const grouped = items.filter((item) =>
              group === 'ACTIVE' ? item.status === 'ACTIVE' : item.status !== 'ACTIVE',
            );
            return (
              <section key={group} className="mt-5">
                <h2>{heading}</h2>
                {grouped.length === 0 ? (
                  <Surface>
                    <p>{messages.emptyQr}</p>
                  </Surface>
                ) : (
                  <ul className="entity-grid mt-3">
                    {grouped.map((item) => (
                      <li key={item.reference}>
                        {editing ? (
                          <button
                            aria-disabled={item.status === 'ACTIVE'}
                            aria-label={`${displayNames.get(item.reference) ?? item.machineCode}: ${
                              item.status === 'ACTIVE' ? text.unavailable : text.remove
                            }`}
                            aria-pressed={
                              item.status === 'ACTIVE' ? undefined : selected.has(item.reference)
                            }
                            className={`entity-card qr-selection-card${
                              selected.has(item.reference) ? ' is-selected' : ''
                            }${item.status === 'ACTIVE' ? ' is-locked' : ''}`}
                            type="button"
                            onClick={() => {
                              if (item.status === 'ACTIVE') return;
                              const next = new Set(selected);
                              if (next.has(item.reference)) next.delete(item.reference);
                              else next.add(item.reference);
                              setSelected(next);
                            }}
                          >
                            <span className="qr-selection-indicator" aria-hidden="true">
                              {selected.has(item.reference) ? '✓' : ''}
                            </span>
                            <span className={`status-pill status-${item.status.toLowerCase()}`}>
                              {item.status}
                            </span>
                            <h3>{displayNames.get(item.reference) ?? item.machineCode}</h3>
                            <p>
                              {text.code}: {item.machineCode}
                            </p>
                            <p className="public-reference" dir="ltr">
                              {item.publicReference.slice(0, 18)}…
                            </p>
                            <p>
                              {messages.version}: {item.version}
                            </p>
                            {selected.has(item.reference) ? (
                              <strong className="qr-selection-label">{text.selectedCard}</strong>
                            ) : null}
                          </button>
                        ) : (
                          <a
                            className="entity-card"
                            href={`/${locale}/staff/qr-sources/${item.reference}`}
                          >
                            <span className={`status-pill status-${item.status.toLowerCase()}`}>
                              {item.status}
                            </span>
                            <h3>{displayNames.get(item.reference) ?? item.machineCode}</h3>
                            <p>
                              {text.code}: {item.machineCode}
                            </p>
                            <p className="public-reference" dir="ltr">
                              {item.publicReference.slice(0, 18)}…
                            </p>
                            <p>
                              {messages.version}: {item.version}
                            </p>
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
};
