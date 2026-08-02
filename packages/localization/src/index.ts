import type { Locale, TextDirection } from '@medar/types';

export const supportedLocales = ['tr', 'ar', 'en'] as const satisfies readonly Locale[];
export const defaultLocale: Locale = 'tr';

const directions: Readonly<Record<Locale, TextDirection>> = {
  ar: 'rtl',
  en: 'ltr',
  tr: 'ltr',
};

export interface FoundationMessages {
  readonly foundationEyebrow: string;
  readonly foundationHeading: string;
  readonly foundationStatus: string;
  readonly foundationSummary: string;
  readonly loading: string;
  readonly notFoundHeading: string;
  readonly notFoundSummary: string;
}

const dictionaries: Readonly<Record<Locale, FoundationMessages>> = {
  ar: {
    foundationEyebrow: 'أساس المشروع',
    foundationHeading: 'منصة مدار لتجربة المرضى',
    foundationStatus: 'هذه بيئة تأسيس غير إنتاجية ولا تحتوي على بيانات مرضى.',
    foundationSummary: 'تم إعداد البنية الأساسية للتطوير والاختبار فقط.',
    loading: 'جارٍ التحميل',
    notFoundHeading: 'الصفحة غير متاحة',
    notFoundSummary: 'تحقق من العنوان أو عُد إلى صفحة الأساس.',
  },
  en: {
    foundationEyebrow: 'Project foundation',
    foundationHeading: 'Medar Patient Experience Platform',
    foundationStatus: 'This is a non-production foundation with no patient data.',
    foundationSummary: 'The workspace is prepared for development and testing only.',
    loading: 'Loading',
    notFoundHeading: 'Page unavailable',
    notFoundSummary: 'Check the address or return to the foundation page.',
  },
  tr: {
    foundationEyebrow: 'Proje temeli',
    foundationHeading: 'Medar Hasta Deneyimi Platformu',
    foundationStatus: 'Bu, hasta verisi içermeyen üretim dışı bir proje temelidir.',
    foundationSummary: 'Çalışma alanı yalnızca geliştirme ve test için hazırlanmıştır.',
    loading: 'Yükleniyor',
    notFoundHeading: 'Sayfa kullanılamıyor',
    notFoundSummary: 'Adresi kontrol edin veya temel sayfaya dönün.',
  },
};

export type FoundationMessageKey = keyof FoundationMessages;

export const isLocale = (value: string): value is Locale =>
  supportedLocales.some((locale) => locale === value);

export const getTextDirection = (locale: Locale): TextDirection => directions[locale];

export const getFoundationMessages = (locale: Locale): FoundationMessages => dictionaries[locale];

export const getFoundationMessage = (
  locale: Locale,
  key: FoundationMessageKey,
): FoundationMessages[FoundationMessageKey] => dictionaries[locale][key];
