'use client';

import type {
  GovernedContextType,
  GovernedDistributionContextContract,
  RoomOwnershipContract,
} from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { SurveyApiError } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';

const types = [
  'HOSPITAL',
  'BUILDING',
  'DEPARTMENT',
  'CLINIC',
  'FLOOR',
  'ROOM',
  'SERVICE_POINT',
] as const;

const typeLabel = (type: GovernedContextType, locale: 'tr' | 'ar' | 'en'): string => {
  const labels: Record<'tr' | 'ar' | 'en', Partial<Record<GovernedContextType, string>>> = {
    ar: {
      BUILDING: 'مبنى',
      CLINIC: 'عيادة',
      DEPARTMENT: 'قسم',
      FLOOR: 'طابق',
      HOSPITAL: 'مستشفى',
      ROOM: 'غرفة',
      SERVICE_POINT: 'نقطة خدمة',
    },
    en: {
      BUILDING: 'Building',
      CLINIC: 'Clinic',
      DEPARTMENT: 'Department',
      FLOOR: 'Floor',
      HOSPITAL: 'Hospital',
      ROOM: 'Room',
      SERVICE_POINT: 'Service point',
    },
    tr: {
      BUILDING: 'Bina',
      CLINIC: 'Klinik',
      DEPARTMENT: 'Bölüm',
      FLOOR: 'Kat',
      HOSPITAL: 'Hastane',
      ROOM: 'Oda',
      SERVICE_POINT: 'Hizmet noktası',
    },
  };
  return labels[locale][type] ?? type;
};

const mutationError = (error: unknown, locale: 'tr' | 'ar' | 'en', fallback: string): string => {
  if (!(error instanceof SurveyApiError)) return fallback;
  const messages: Record<string, Record<'tr' | 'ar' | 'en', string>> = {
    'context-cycle': {
      ar: 'سيؤدي هذا التغيير إلى دورة غير صالحة في التسلسل الهرمي.',
      en: 'This change would create an invalid hierarchy cycle.',
      tr: 'Bu değişiklik geçersiz bir hiyerarşi döngüsü oluşturur.',
    },
    'context-descendants': {
      ar: 'لا يمكن تعطيل هذا السياق أثناء وجود عناصر فرعية أو رمز QR نشط.',
      en: 'This context cannot be deactivated while active descendants or QR sources remain.',
      tr: 'Etkin alt bağlamlar veya QR kaynakları varken bu bağlam devre dışı bırakılamaz.',
    },
    'context-identity': {
      ar: 'لا يمكن تغيير النوع أو رمز الجهاز بعد الإنشاء.',
      en: 'Type and machine code cannot be changed after creation.',
      tr: 'Tür ve makine kodu oluşturulduktan sonra değiştirilemez.',
    },
    'context-parent': {
      ar: 'السياق الأصل المحدد غير مسموح به لهذا النوع.',
      en: 'The selected parent is not allowed for this context type.',
      tr: 'Seçilen üst bağlama bu bağlam türü için izin verilmiyor.',
    },
    'context-parent-inactive': {
      ar: 'يجب أن يكون السياق الأصل نشطًا.',
      en: 'The parent context must be active.',
      tr: 'Üst bağlam etkin olmalıdır.',
    },
  };
  return messages[error.kind]?.[locale] ?? fallback;
};

export const OrganizationManager = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [code, setCode] = useState('');
  const [displayCode, setDisplayCode] = useState('');
  const [type, setType] = useState<GovernedContextType>('DEPARTMENT');
  const [parentReference, setParentReference] = useState('');
  const [names, setNames] = useState({ ar: '', en: '', tr: '' });
  const [editing, setEditing] = useState<GovernedDistributionContextContract>();
  const [mutationMessage, setMutationMessage] = useState<string>();
  const [currentOwner, setCurrentOwner] = useState<RoomOwnershipContract | null>();
  const [ownerReference, setOwnerReference] = useState('');
  const [ownershipReason, setOwnershipReason] = useState('ADMINISTRATIVE_CHANGE');
  const title =
    locale === 'tr'
      ? 'Organizasyon / Bölümler'
      : locale === 'ar'
        ? 'الهيكل التنظيمي / الأقسام'
        : 'Organization / Locations';
  const load = useCallback(() => {
    setState('loading');
    void api
      .organizationContexts(locale)
      .then((value) => {
        setItems(value);
        setState('ready');
      })
      .catch(() => {
        setState('error');
      });
  }, [api, locale]);
  useEffect(() => {
    queueMicrotask(load);
  }, [load]);
  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / {title}</p>
          <h1>{title}</h1>
          <p>
            {locale === 'tr'
              ? 'Hastane, bölüm, klinik, kat, oda ve hizmet noktalarını hiyerarşik olarak yönetin.'
              : locale === 'ar'
                ? 'إدارة المستشفى والأقسام والعيادات والطوابق والغرف ونقاط الخدمة بشكل هرمي.'
                : 'Manage hospitals, departments, clinics, floors, rooms, and service points hierarchically.'}
          </p>
        </div>
      </div>
      <div className="detail-grid">
        <Surface>
          <h2>
            {locale === 'tr' ? 'Hiyerarşi' : locale === 'ar' ? 'التسلسل الهرمي' : 'Hierarchy'}
          </h2>
          {state === 'loading' ? (
            <LoadingIndicator label={messages.loading} />
          ) : state === 'error' ? (
            <p role="alert">{messages.error}</p>
          ) : (
            <ul className="organization-tree">
              {items.map((item) => (
                <li key={item.reference}>
                  <strong>{item.path}</strong>
                  <span className="status-pill">{typeLabel(item.type, locale)}</span>
                  {item.active ? null : (
                    <span className="status-pill status-archived">INACTIVE</span>
                  )}
                  <Button
                    onClick={() => {
                      setEditing(item);
                      setCode(item.code);
                      setDisplayCode(item.displayCode ?? '');
                      setType(item.type);
                      setParentReference(item.parentReference ?? '');
                      setNames({ ar: item.nameAr, en: item.nameEn, tr: item.nameTr });
                      setCurrentOwner(undefined);
                      setOwnerReference('');
                      if (item.type === 'ROOM') {
                        void api
                          .currentRoomOwner(item.reference, locale)
                          .then((owner) => {
                            setCurrentOwner(owner);
                          })
                          .catch(() => {
                            setCurrentOwner(null);
                          });
                      }
                    }}
                    type="button"
                  >
                    {locale === 'tr' ? 'Düzenle' : locale === 'ar' ? 'تعديل' : 'Edit'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Surface>
        <Surface>
          <h2>
            {editing
              ? locale === 'tr'
                ? 'Bağlamı düzenle'
                : locale === 'ar'
                  ? 'تعديل السياق'
                  : 'Edit context'
              : locale === 'tr'
                ? 'Bağlam ekle'
                : locale === 'ar'
                  ? 'إضافة سياق'
                  : 'Add context'}
          </h2>
          <form
            className="editor-form"
            onSubmit={(event) => {
              event.preventDefault();
              void api
                .saveOrganizationContext(
                  {
                    active: editing?.active ?? true,
                    code,
                    ...(displayCode === '' ? {} : { displayCode }),
                    nameAr: names.ar,
                    nameEn: names.en,
                    nameTr: names.tr,
                    ...(parentReference === '' ? {} : { parentReference }),
                    type,
                    ...(editing === undefined ? {} : { expectedVersion: editing.version }),
                  },
                  editing?.reference,
                )
                .then(() => {
                  setMutationMessage(undefined);
                  setEditing(undefined);
                  setCode('');
                  setDisplayCode('');
                  setNames({ ar: '', en: '', tr: '' });
                  load();
                })
                .catch((error: unknown) => {
                  setMutationMessage(mutationError(error, locale, messages.error));
                });
            }}
          >
            <label>
              {messages.code}
              <input
                required
                pattern="[a-z][a-z0-9_]{2,79}"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                }}
              />
            </label>
            <label>
              {locale === 'tr' ? 'Görünen kod' : locale === 'ar' ? 'الرمز المعروض' : 'Display code'}
              <input
                maxLength={80}
                value={displayCode}
                onChange={(event) => {
                  setDisplayCode(event.target.value);
                }}
              />
            </label>
            <label>
              {messages.type}
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as GovernedContextType);
                }}
              >
                {types.map((value) => (
                  <option key={value} value={value}>
                    {typeLabel(value, locale)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {locale === 'tr' ? 'Üst bağlam' : locale === 'ar' ? 'السياق الأصل' : 'Parent context'}
              <select
                value={parentReference}
                onChange={(e) => {
                  setParentReference(e.target.value);
                }}
              >
                <option value="">—</option>
                {items
                  .filter((item) => item.active)
                  .map((item) => (
                    <option key={item.reference} value={item.reference}>
                      {item.path}
                    </option>
                  ))}
              </select>
            </label>
            {(['tr', 'ar', 'en'] as const).map((language) => (
              <label key={language}>
                {language.toUpperCase()}
                <input
                  dir={language === 'ar' ? 'rtl' : 'ltr'}
                  required
                  value={names[language]}
                  onChange={(e) => {
                    setNames({ ...names, [language]: e.target.value });
                  }}
                />
              </label>
            ))}
            {editing?.type === 'ROOM' ? (
              <fieldset>
                <legend>
                  {locale === 'tr'
                    ? 'Mevcut organizasyon sahibi'
                    : locale === 'ar'
                      ? 'المالك التنظيمي الحالي'
                      : 'Current organizational owner'}
                </legend>
                <p>
                  {currentOwner === undefined
                    ? messages.loading
                    : (currentOwner?.owner.label ??
                      (locale === 'tr'
                        ? 'Atanmamış'
                        : locale === 'ar'
                          ? 'غير معيّن'
                          : 'Unassigned'))}
                </p>
                <label>
                  {locale === 'tr' ? 'Yeni sahip' : locale === 'ar' ? 'المالك الجديد' : 'New owner'}
                  <select
                    value={ownerReference}
                    onChange={(event) => {
                      setOwnerReference(event.target.value);
                    }}
                  >
                    <option value="">—</option>
                    {items
                      .filter(
                        (item) =>
                          item.active &&
                          (item.type === 'DEPARTMENT' ||
                            item.type === 'CLINIC' ||
                            item.type === 'UNIT'),
                      )
                      .map((item) => (
                        <option key={item.reference} value={item.reference}>
                          {item.label} ({typeLabel(item.type, locale)})
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  {locale === 'tr'
                    ? 'Değişiklik nedeni'
                    : locale === 'ar'
                      ? 'سبب التغيير'
                      : 'Change reason'}
                  <input
                    required
                    maxLength={200}
                    value={ownershipReason}
                    onChange={(event) => {
                      setOwnershipReason(event.target.value);
                    }}
                  />
                </label>
                <Button
                  disabled={ownerReference === ''}
                  onClick={() => {
                    void api
                      .assignRoomOwner(editing.reference, {
                        effectiveFrom: new Date().toISOString(),
                        expectedVersion: editing.version,
                        ownerReference,
                        reason: ownershipReason,
                      })
                      .then(() => {
                        setEditing({ ...editing, version: editing.version + 1 });
                        return api.currentRoomOwner(editing.reference, locale);
                      })
                      .then((owner) => {
                        setCurrentOwner(owner);
                      })
                      .catch((error: unknown) => {
                        setMutationMessage(mutationError(error, locale, messages.error));
                      });
                  }}
                  type="button"
                >
                  {currentOwner === null
                    ? locale === 'tr'
                      ? 'Sahip ata'
                      : locale === 'ar'
                        ? 'تعيين المالك'
                        : 'Assign owner'
                    : locale === 'tr'
                      ? 'Sahibi değiştir'
                      : locale === 'ar'
                        ? 'استبدال المالك'
                        : 'Replace owner'}
                </Button>
                <Button
                  disabled={currentOwner == null}
                  onClick={() => {
                    void api
                      .endRoomOwner(editing.reference, {
                        effectiveTo: new Date().toISOString(),
                        expectedVersion: editing.version,
                        reason: ownershipReason,
                      })
                      .then(() => {
                        setCurrentOwner(null);
                        setEditing({ ...editing, version: editing.version + 1 });
                      })
                      .catch((error: unknown) => {
                        setMutationMessage(mutationError(error, locale, messages.error));
                      });
                  }}
                  type="button"
                >
                  {locale === 'tr'
                    ? 'Sahipliği sonlandır'
                    : locale === 'ar'
                      ? 'إنهاء الملكية'
                      : 'End ownership'}
                </Button>
              </fieldset>
            ) : null}
            {mutationMessage === undefined ? null : <p role="alert">{mutationMessage}</p>}
            <Button type="submit">{messages.create}</Button>
            {editing && (
              <>
                <Button
                  disabled={!editing.active}
                  onClick={() => {
                    void api
                      .saveOrganizationContext(
                        {
                          active: false,
                          code,
                          ...(displayCode === '' ? {} : { displayCode }),
                          expectedVersion: editing.version,
                          nameAr: names.ar,
                          nameEn: names.en,
                          nameTr: names.tr,
                          ...(parentReference === '' ? {} : { parentReference }),
                          type,
                        },
                        editing.reference,
                      )
                      .then(() => {
                        setEditing(undefined);
                        load();
                      })
                      .catch((error: unknown) => {
                        setMutationMessage(mutationError(error, locale, messages.error));
                      });
                  }}
                  type="button"
                >
                  {locale === 'tr' ? 'Devre dışı bırak' : locale === 'ar' ? 'تعطيل' : 'Deactivate'}
                </Button>
                <Button
                  onClick={() => {
                    setEditing(undefined);
                    setCode('');
                    setDisplayCode('');
                    setNames({ ar: '', en: '', tr: '' });
                    setParentReference('');
                  }}
                  type="button"
                >
                  {locale === 'tr' ? 'İptal' : locale === 'ar' ? 'إلغاء' : 'Cancel'}
                </Button>
              </>
            )}
          </form>
        </Surface>
      </div>
    </div>
  );
};
