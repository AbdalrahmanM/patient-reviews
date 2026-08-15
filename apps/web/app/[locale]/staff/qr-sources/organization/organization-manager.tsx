'use client';

import type { GovernedContextType, GovernedDistributionContextContract } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { useSurveyContext } from '../../survey-shell';

const types = ['HOSPITAL', 'DEPARTMENT', 'CLINIC', 'FLOOR', 'ROOM', 'SERVICE_POINT'] as const;

export const OrganizationManager = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [code, setCode] = useState('');
  const [type, setType] = useState<GovernedContextType>('DEPARTMENT');
  const [parentReference, setParentReference] = useState('');
  const [names, setNames] = useState({ ar: '', en: '', tr: '' });
  const [editing, setEditing] = useState<GovernedDistributionContextContract>();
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
                  <span className="status-pill">{item.type}</span>
                  {item.active ? null : (
                    <span className="status-pill status-archived">INACTIVE</span>
                  )}
                  <Button
                    onClick={() => {
                      setEditing(item);
                      setCode(item.code);
                      setType(item.type);
                      setParentReference(item.parentReference ?? '');
                      setNames({ ar: item.nameAr, en: item.nameEn, tr: item.nameTr });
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
                  setEditing(undefined);
                  setCode('');
                  setNames({ ar: '', en: '', tr: '' });
                  load();
                })
                .catch(() => {
                  setState('error');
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
              {messages.type}
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as GovernedContextType);
                }}
              >
                {types.map((value) => (
                  <option key={value}>{value}</option>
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
                      .catch(() => {
                        setState('error');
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
