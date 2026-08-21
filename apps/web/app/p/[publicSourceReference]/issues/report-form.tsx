'use client';
import type { FacilityIssueCategory, FacilityIssueSubcategory, Locale } from '@medar/types';
import { useState, type ReactElement, type SyntheticEvent } from 'react';

const copy = {
  en: {
    back: 'Back',
    choose: 'Choose problem type',
    description: 'Optional short description',
    duplicate: 'The problem has already been reported. Your report has been added.',
    emergency:
      'For urgent medical needs, use the nurse call button or contact hospital staff immediately.',
    error: 'The report could not be sent. Please ask hospital staff for help.',
    send: 'Send report',
    sent: 'Your report has been received.',
    subtype: 'Choose subtype',
    title: 'Report a room problem',
  },
  tr: {
    back: 'Geri',
    choose: 'Sorun türünü seçin',
    description: 'İsteğe bağlı kısa açıklama',
    duplicate: 'Sorun daha önce bildirilmiş. Bildiriminiz mevcut soruna eklendi.',
    emergency:
      'Acil tıbbi ihtiyaçlarınız için hemşire çağrı düğmesini kullanın veya hemen hastane personeline başvurun.',
    error: 'Bildirim gönderilemedi. Lütfen hastane personelinden yardım isteyin.',
    send: 'Bildirimi gönder',
    sent: 'Bildiriminiz alındı.',
    subtype: 'Alt türü seçin',
    title: 'Odadaki bir sorunu bildirin',
  },
  ar: {
    back: 'رجوع',
    choose: 'اختر نوع المشكلة',
    description: 'وصف قصير اختياري',
    duplicate: 'تم الإبلاغ عن المشكلة مسبقًا. تمت إضافة بلاغك.',
    emergency:
      'للحالات الطبية العاجلة، استخدم زر استدعاء الممرضة أو تواصل فورًا مع موظفي المستشفى.',
    error: 'تعذر إرسال البلاغ. يرجى طلب المساعدة من موظفي المستشفى.',
    send: 'إرسال البلاغ',
    sent: 'تم استلام بلاغك.',
    subtype: 'اختر النوع الفرعي',
    title: 'أبلغ عن مشكلة في الغرفة',
  },
} as const;
const categories: readonly FacilityIssueCategory[] = [
  'BATHROOM',
  'AIR_CONDITIONING',
  'ELECTRICITY_LIGHTING',
  'BED',
  'TV',
  'CLEANING',
  'FURNITURE',
  'OTHER',
];
const categoryLabels: Readonly<Record<Locale, Readonly<Record<FacilityIssueCategory, string>>>> = {
  en: {
    BATHROOM: 'Bathroom',
    AIR_CONDITIONING: 'Air conditioning',
    ELECTRICITY_LIGHTING: 'Electricity / Lighting',
    BED: 'Bed',
    TV: 'TV',
    CLEANING: 'Cleaning',
    FURNITURE: 'Furniture',
    OTHER: 'Other',
  },
  tr: {
    BATHROOM: 'Banyo',
    AIR_CONDITIONING: 'Klima',
    ELECTRICITY_LIGHTING: 'Elektrik / Aydınlatma',
    BED: 'Yatak',
    TV: 'Televizyon',
    CLEANING: 'Temizlik',
    FURNITURE: 'Mobilya',
    OTHER: 'Diğer',
  },
  ar: {
    BATHROOM: 'الحمّام',
    AIR_CONDITIONING: 'تكييف الهواء',
    ELECTRICITY_LIGHTING: 'الكهرباء / الإضاءة',
    BED: 'السرير',
    TV: 'التلفاز',
    CLEANING: 'النظافة',
    FURNITURE: 'الأثاث',
    OTHER: 'أخرى',
  },
};
const subtypeLabels: Readonly<
  Record<Locale, Readonly<Partial<Record<FacilityIssueSubcategory, string>>>>
> = {
  en: {
    WATER_LEAK: 'Water leak',
    TOILET: 'Toilet',
    SINK: 'Sink',
    HOT_WATER: 'Hot water',
    ODOR: 'Odor',
    NOT_WORKING: 'Not working',
    TOO_HOT: 'Too hot',
    TOO_COLD: 'Too cold',
    NOISE: 'Noise',
    ROOM_CLEANING: 'Room cleaning',
    BATHROOM_CLEANING: 'Bathroom cleaning',
    WASTE: 'Waste',
    LINEN: 'Linen',
    OTHER: 'Other',
  },
  tr: {
    WATER_LEAK: 'Su sızıntısı',
    TOILET: 'Tuvalet',
    SINK: 'Lavabo',
    HOT_WATER: 'Sıcak su',
    ODOR: 'Koku',
    NOT_WORKING: 'Çalışmıyor',
    TOO_HOT: 'Çok sıcak',
    TOO_COLD: 'Çok soğuk',
    NOISE: 'Gürültü',
    ROOM_CLEANING: 'Oda temizliği',
    BATHROOM_CLEANING: 'Banyo temizliği',
    WASTE: 'Atık',
    LINEN: 'Çarşaf / Nevresim',
    OTHER: 'Diğer',
  },
  ar: {
    WATER_LEAK: 'تسرّب مياه',
    TOILET: 'المرحاض',
    SINK: 'المغسلة',
    HOT_WATER: 'الماء الساخن',
    ODOR: 'رائحة',
    NOT_WORKING: 'لا يعمل',
    TOO_HOT: 'حار جدًا',
    TOO_COLD: 'بارد جدًا',
    NOISE: 'ضوضاء',
    ROOM_CLEANING: 'تنظيف الغرفة',
    BATHROOM_CLEANING: 'تنظيف الحمّام',
    WASTE: 'النفايات',
    LINEN: 'بياضات السرير',
    OTHER: 'أخرى',
  },
};
const subcategories: Partial<Record<FacilityIssueCategory, readonly FacilityIssueSubcategory[]>> = {
  BATHROOM: ['WATER_LEAK', 'TOILET', 'SINK', 'HOT_WATER', 'ODOR', 'OTHER'],
  AIR_CONDITIONING: ['NOT_WORKING', 'TOO_HOT', 'TOO_COLD', 'NOISE', 'OTHER'],
  CLEANING: ['ROOM_CLEANING', 'BATHROOM_CLEANING', 'WASTE', 'LINEN', 'OTHER'],
};
export function FacilityIssueForm({
  apiBaseUrl,
  locale,
  publicSourceReference,
}: {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
  readonly publicSourceReference: string;
}): ReactElement {
  const messages = copy[locale];
  const [category, setCategory] = useState<FacilityIssueCategory>();
  const [subcategory, setSubcategory] = useState<FacilityIssueSubcategory>();
  const [result, setResult] = useState<'created' | 'duplicate' | 'error'>();
  const [busy, setBusy] = useState(false);
  const options = category === undefined ? undefined : subcategories[category];
  async function submit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(
        `${apiBaseUrl}/api/v1/public/service-points/${encodeURIComponent(publicSourceReference)}/issues`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            category,
            ...(subcategory === undefined ? {} : { subcategory }),
            description: data.get('description'),
          }),
        },
      );
      const body = (await response.json()) as { readonly data?: { readonly outcome?: string } };
      setResult(
        response.ok
          ? body.data?.outcome === 'ADDED_TO_EXISTING'
            ? 'duplicate'
            : 'created'
          : 'error',
      );
    } catch {
      setResult('error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="room-landing" dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}>
      <section className="room-landing-card issue-report">
        <a href={`/p/${encodeURIComponent(publicSourceReference)}?locale=${locale}`}>
          ← {messages.back}
        </a>
        <h1>{messages.title}</h1>
        <aside className="room-emergency" role="note">
          {messages.emergency}
        </aside>
        {result === undefined ? (
          <form onSubmit={(event) => void submit(event)}>
            <h2>{messages.choose}</h2>
            <div className="issue-category-grid">
              {categories.map((value) => (
                <button
                  aria-pressed={category === value}
                  key={value}
                  onClick={() => {
                    setCategory(value);
                    setSubcategory(undefined);
                  }}
                  type="button"
                >
                  {categoryLabels[locale][value]}
                </button>
              ))}
            </div>
            {options === undefined ? null : (
              <>
                <h2>{messages.subtype}</h2>
                <div className="issue-category-grid">
                  {options.map((value) => (
                    <button
                      aria-pressed={subcategory === value}
                      key={value}
                      onClick={() => {
                        setSubcategory(value);
                      }}
                      type="button"
                    >
                      {subtypeLabels[locale][value]}
                    </button>
                  ))}
                </div>
              </>
            )}
            <label className="issue-description">
              {messages.description}
              <textarea maxLength={500} name="description" />
            </label>
            <button
              className="room-action room-action-primary"
              disabled={
                busy ||
                category === undefined ||
                (options !== undefined && subcategory === undefined)
              }
              type="submit"
            >
              {messages.send}
            </button>
          </form>
        ) : (
          <p className={result === 'error' ? 'error-banner' : 'success-banner'} role="status">
            {result === 'created'
              ? messages.sent
              : result === 'duplicate'
                ? messages.duplicate
                : messages.error}
          </p>
        )}
      </section>
    </main>
  );
}
