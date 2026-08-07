import type { Locale } from '@medar/types';

export interface SurveyUiMessages {
  readonly addQuestion: string;
  readonly answersNotSaved: string;
  readonly bind: string;
  readonly category: string;
  readonly conditionalComment: string;
  readonly conflict: string;
  readonly create: string;
  readonly createQr: string;
  readonly createSurvey: string;
  readonly demoNotice: string;
  readonly downloadPng: string;
  readonly downloadSvg: string;
  readonly editTranslations: string;
  readonly emptyQr: string;
  readonly emptySurveys: string;
  readonly error: string;
  readonly history: string;
  readonly language: string;
  readonly lifecycle: string;
  readonly loading: string;
  readonly machineCode: string;
  readonly moveDown: string;
  readonly moveUp: string;
  readonly preview: string;
  readonly publish: string;
  readonly publishConfirm: string;
  readonly publicationReady: string;
  readonly qrSources: string;
  readonly questions: string;
  readonly reactivate: string;
  readonly readiness: string;
  readonly retire: string;
  readonly retireWarning: string;
  readonly rotate: string;
  readonly save: string;
  readonly search: string;
  readonly status: string;
  readonly submitUnavailable: string;
  readonly surveyAdministration: string;
  readonly surveyUnavailable: string;
  readonly surveys: string;
  readonly suspend: string;
  readonly translations: string;
  readonly version: string;
}

const en: SurveyUiMessages = {
  addQuestion: 'Add question',
  answersNotSaved: 'Your selections stay only in this browser and are not saved.',
  bind: 'Bind published version',
  category: 'Category',
  conditionalComment: 'Additional comment',
  conflict:
    'This draft changed on the server. Your entered values remain here; refresh after copying them, then apply the change again.',
  create: 'Create',
  createQr: 'Create QR source',
  createSurvey: 'Create survey',
  demoNotice: 'Interactive read-only demonstration',
  downloadPng: 'Download PNG',
  downloadSvg: 'Download SVG',
  editTranslations: 'Edit translations',
  emptyQr: 'No QR sources match these filters.',
  emptySurveys: 'No surveys match these filters.',
  error: 'The requested information could not be loaded safely.',
  history: 'Version history',
  language: 'Language',
  lifecycle: 'Lifecycle',
  loading: 'Loading current information',
  machineCode: 'Machine code',
  moveDown: 'Move down',
  moveUp: 'Move up',
  preview: 'Preview',
  publish: 'Publish',
  publishConfirm: 'Publish this structurally ready draft? Published content becomes immutable.',
  publicationReady: 'Ready to publish',
  qrSources: 'QR sources',
  questions: 'Questions',
  reactivate: 'Reactivate',
  readiness: 'Publication readiness',
  retire: 'Retire permanently',
  retireWarning: 'Retirement is irreversible. The public URL will never become available again.',
  rotate: 'Rotate public URL',
  save: 'Save',
  search: 'Search current bounded results',
  status: 'Status',
  submitUnavailable: 'Response submission is not available in this demonstration.',
  surveyAdministration: 'Survey and QR administration',
  surveyUnavailable:
    'This survey is unavailable. Scan the current QR code or contact staff for assistance.',
  surveys: 'Surveys',
  suspend: 'Suspend',
  translations: 'Translations',
  version: 'Version',
};

const tr: SurveyUiMessages = {
  ...en,
  addQuestion: 'Soru ekle',
  answersNotSaved: 'Seçimleriniz yalnızca bu tarayıcıda kalır ve kaydedilmez.',
  bind: 'Yayımlanmış sürümü bağla',
  category: 'Kategori',
  conditionalComment: 'Ek açıklama',
  create: 'Oluştur',
  createQr: 'QR kaynağı oluştur',
  createSurvey: 'Anket oluştur',
  demoNotice: 'Etkileşimli salt okunur gösterim',
  downloadPng: 'PNG indir',
  downloadSvg: 'SVG indir',
  editTranslations: 'Çevirileri düzenle',
  emptyQr: 'Bu filtrelere uyan QR kaynağı yok.',
  emptySurveys: 'Bu filtrelere uyan anket yok.',
  history: 'Sürüm geçmişi',
  language: 'Dil',
  lifecycle: 'Yaşam döngüsü',
  loading: 'Güncel bilgiler yükleniyor',
  machineCode: 'Makine kodu',
  moveDown: 'Aşağı taşı',
  moveUp: 'Yukarı taşı',
  preview: 'Önizleme',
  publish: 'Yayımla',
  publicationReady: 'Yayımlamaya hazır',
  qrSources: 'QR kaynakları',
  questions: 'Sorular',
  reactivate: 'Yeniden etkinleştir',
  readiness: 'Yayımlama hazırlığı',
  retire: 'Kalıcı olarak emekliye ayır',
  rotate: 'Genel bağlantıyı yenile',
  save: 'Kaydet',
  search: 'Mevcut sınırlı sonuçlarda ara',
  status: 'Durum',
  submitUnavailable: 'Bu gösterimde yanıt gönderimi kullanılamaz.',
  surveyAdministration: 'Anket ve QR yönetimi',
  surveyUnavailable:
    'Bu anket kullanılamıyor. Güncel QR kodunu tarayın veya personelden yardım isteyin.',
  surveys: 'Anketler',
  suspend: 'Askıya al',
  translations: 'Çeviriler',
  version: 'Sürüm',
};

const ar: SurveyUiMessages = {
  ...en,
  addQuestion: 'إضافة سؤال',
  answersNotSaved: 'تبقى اختياراتك في هذا المتصفح فقط ولا يتم حفظها.',
  bind: 'ربط الإصدار المنشور',
  category: 'الفئة',
  conditionalComment: 'تعليق إضافي',
  create: 'إنشاء',
  createQr: 'إنشاء مصدر QR',
  createSurvey: 'إنشاء استبيان',
  demoNotice: 'عرض تفاعلي للقراءة فقط',
  downloadPng: 'تنزيل PNG',
  downloadSvg: 'تنزيل SVG',
  editTranslations: 'تحرير الترجمات',
  emptyQr: 'لا توجد مصادر QR تطابق التصفية.',
  emptySurveys: 'لا توجد استبيانات تطابق التصفية.',
  history: 'سجل الإصدارات',
  language: 'اللغة',
  lifecycle: 'دورة الحياة',
  loading: 'جارٍ تحميل المعلومات',
  machineCode: 'رمز الجهاز',
  moveDown: 'نقل لأسفل',
  moveUp: 'نقل لأعلى',
  preview: 'معاينة',
  publish: 'نشر',
  publicationReady: 'جاهز للنشر',
  qrSources: 'مصادر QR',
  questions: 'الأسئلة',
  reactivate: 'إعادة التنشيط',
  readiness: 'جاهزية النشر',
  retire: 'إنهاء دائم',
  rotate: 'تدوير الرابط العام',
  save: 'حفظ',
  search: 'البحث في النتائج المحدودة',
  status: 'الحالة',
  submitUnavailable: 'إرسال الإجابات غير متاح في هذا العرض.',
  surveyAdministration: 'إدارة الاستبيان وQR',
  surveyUnavailable: 'هذا الاستبيان غير متاح. امسح رمز QR الحالي أو اطلب المساعدة من الموظفين.',
  surveys: 'الاستبيانات',
  suspend: 'تعليق',
  translations: 'الترجمات',
  version: 'الإصدار',
};

const dictionaries: Readonly<Record<Locale, SurveyUiMessages>> = { ar, en, tr };

export const getSurveyUiMessages = (locale: Locale): SurveyUiMessages => dictionaries[locale];
