import type { Locale } from '@medar/types';

export interface SurveyUiMessages {
  readonly activeSurveys: string;
  readonly add: string;
  readonly addOption: string;
  readonly addQuestion: string;
  readonly answersNotSaved: string;
  readonly archivedSurveys: string;
  readonly basicInformation: string;
  readonly bind: string;
  readonly cancel: string;
  readonly category: string;
  readonly choiceOptions: string;
  readonly code: string;
  readonly conditionalComment: string;
  readonly conflict: string;
  readonly create: string;
  readonly createQr: string;
  readonly createSurvey: string;
  readonly deletePermanently: string;
  readonly deleteRequiresApproval: string;
  readonly removalConfirm: string;
  readonly removalSuccess: string;
  readonly demoNotice: string;
  readonly description: string;
  readonly downloadPng: string;
  readonly downloadSvg: string;
  readonly draft: string;
  readonly editTranslations: string;
  readonly emptyQr: string;
  readonly emptySurveys: string;
  readonly error: string;
  readonly history: string;
  readonly introductoryText: string;
  readonly language: string;
  readonly lifecycle: string;
  readonly loading: string;
  readonly lowRatingValidationMessage: string;
  readonly machineCode: string;
  readonly machineCodeConflict: string;
  readonly moveDown: string;
  readonly moveUp: string;
  readonly noActiveSurveys: string;
  readonly noArchivedSurveys: string;
  readonly optionCode: string;
  readonly otherOption: string;
  readonly preview: string;
  readonly publish: string;
  readonly publishConfirm: string;
  readonly publicationReady: string;
  readonly published: string;
  readonly qrSources: string;
  readonly questionTranslations: string;
  readonly questions: string;
  readonly ratingLabels: string;
  readonly reactivate: string;
  readonly readiness: string;
  readonly readinessIssues: Readonly<Record<string, string>>;
  readonly remove: string;
  readonly required: string;
  readonly retire: string;
  readonly retireWarning: string;
  readonly retry: string;
  readonly rotate: string;
  readonly save: string;
  readonly saveLocale: string;
  readonly search: string;
  readonly status: string;
  readonly submitUnavailable: string;
  readonly surveyAdministration: string;
  readonly surveyUnavailable: string;
  readonly surveys: string;
  readonly suspend: string;
  readonly thankYouMessage: string;
  readonly title: string;
  readonly translations: string;
  readonly type: string;
  readonly validateAgain: string;
  readonly validationIssueCount: string;
  readonly version: string;
}

const en: SurveyUiMessages = {
  activeSurveys: 'Active surveys',
  add: 'Add',
  addOption: 'Add option',
  addQuestion: 'Add question',
  answersNotSaved: 'Your selections stay only in this browser and are not saved.',
  archivedSurveys: 'Archived surveys',
  basicInformation: 'Basic information',
  bind: 'Bind published version',
  cancel: 'Cancel',
  category: 'Category',
  choiceOptions: 'Choice options',
  code: 'Code',
  conditionalComment: 'Additional comment',
  conflict:
    'This draft changed on the server. Your entered values remain here; refresh after copying them, then apply the change again.',
  create: 'Create',
  createQr: 'Create QR source',
  createSurvey: 'Create survey',
  deletePermanently: 'Delete permanently',
  deleteRequiresApproval:
    'Permanent deletion requires an approved retention and legal-hold policy.',
  removalConfirm:
    'Remove this archived survey from administration? Linked QR sources will be retired, responses will move to Historical Evaluations, and unresolved follow-up cases will remain operational.',
  removalSuccess: 'The archived survey was removed and its linked QR sources were retired.',
  demoNotice: 'Interactive read-only demonstration',
  description: 'Description',
  downloadPng: 'Download PNG',
  downloadSvg: 'Download SVG',
  draft: 'Draft',
  editTranslations: 'Edit translations',
  emptyQr: 'No QR sources match these filters.',
  emptySurveys: 'No surveys match these filters.',
  error: 'The requested information could not be loaded safely.',
  history: 'Version history',
  introductoryText: 'Introductory text',
  language: 'Language',
  lifecycle: 'Lifecycle',
  loading: 'Loading current information',
  lowRatingValidationMessage: 'Low-rating validation message',
  machineCode: 'Machine code',
  machineCodeConflict: 'This machine code is already in use.',
  moveDown: 'Move down',
  moveUp: 'Move up',
  noActiveSurveys: 'No active surveys match these filters.',
  noArchivedSurveys: 'No archived surveys match these filters.',
  optionCode: 'Option code',
  otherOption: 'Other option',
  preview: 'Preview',
  publish: 'Publish',
  publishConfirm: 'Publish this structurally ready draft? Published content becomes immutable.',
  publicationReady: 'Ready to publish',
  published: 'Published',
  qrSources: 'QR sources',
  questionTranslations: 'Question translations',
  questions: 'Questions',
  ratingLabels: 'Rating labels',
  reactivate: 'Reactivate',
  readiness: 'Publication readiness',
  readinessIssues: {
    NO_QUESTIONS: 'Add at least one question.',
    MISSING_SURVEY_TRANSLATION: 'Add the missing survey translation.',
    MISSING_REQUIRED_LOCALE: 'Complete every required language.',
    MISSING_QUESTION_TRANSLATION: 'Complete the question translation.',
    MISSING_RATING_LABEL: 'Complete every rating label.',
    MISSING_OPTION_TRANSLATION: 'Complete every option translation.',
    MINIMUM_CHOICE_OPTIONS: 'Add at least two choice options.',
    DUPLICATE_QUESTION_CODE: 'Use a unique question code.',
    INVALID_QUESTION_ORDER: 'Correct the question order.',
    MISSING_STRUCTURED_REASON_QUESTION: 'Select a structured low-rating reason question.',
    MISSING_OTHER_OPTION: 'Add an Other option.',
    MISSING_DESIGNATED_COMMENT_QUESTION: 'Select the conditional comment question.',
    INVALID_CONDITIONAL_THRESHOLD: 'Correct the conditional rating threshold.',
    INVALID_TARGET_QUESTION_TYPE: 'The conditional target must be a free-text question.',
    DRAFT_ALREADY_PUBLISHED: 'Only a draft can be published.',
  },
  remove: 'Remove',
  required: 'Required',
  retire: 'Retire permanently',
  retireWarning: 'Retirement is irreversible. The public URL will never become available again.',
  retry: 'Retry',
  rotate: 'Rotate public URL',
  save: 'Save',
  saveLocale: 'Save',
  search: 'Search current bounded results',
  status: 'Status',
  submitUnavailable: 'Response submission is not available in this demonstration.',
  surveyAdministration: 'Survey and QR administration',
  surveyUnavailable:
    'This survey is unavailable. Scan the current QR code or contact staff for assistance.',
  surveys: 'Surveys',
  suspend: 'Suspend',
  thankYouMessage: 'Thank-you message',
  title: 'Title',
  translations: 'Translations',
  type: 'Type',
  validateAgain: 'Validate again',
  validationIssueCount: '{count} issue(s)',
  version: 'Version',
};

const tr: SurveyUiMessages = {
  ...en,
  activeSurveys: 'Aktif anketler',
  add: 'Ekle',
  addOption: 'Seçenek ekle',
  addQuestion: 'Soru ekle',
  answersNotSaved: 'Seçimleriniz yalnızca bu tarayıcıda kalır ve kaydedilmez.',
  archivedSurveys: 'Arşivlenmiş anketler',
  basicInformation: 'Temel bilgiler',
  bind: 'Yayımlanmış sürümü bağla',
  cancel: 'İptal',
  category: 'Kategori',
  choiceOptions: 'Seçim seçenekleri',
  code: 'Kod',
  conditionalComment: 'Ek açıklama',
  create: 'Oluştur',
  createQr: 'QR kaynağı oluştur',
  createSurvey: 'Anket oluştur',
  deletePermanently: 'Kalıcı olarak sil',
  deleteRequiresApproval: 'Kalıcı silme için onaylı saklama ve hukuki koruma politikası gerekir.',
  removalConfirm:
    'Bu arşivlenmiş anket yönetimden kaldırılsın mı? Bağlı QR kaynakları emekliye ayrılacak, yanıtlar Geçmiş Değerlendirmeler alanına taşınacak ve çözülmemiş takip vakaları çalışmaya devam edecektir.',
  removalSuccess: 'Arşivlenmiş anket kaldırıldı ve bağlı QR kaynakları emekliye ayrıldı.',
  demoNotice: 'Etkileşimli salt okunur gösterim',
  description: 'Açıklama',
  downloadPng: 'PNG indir',
  downloadSvg: 'SVG indir',
  draft: 'Taslak',
  editTranslations: 'Çevirileri düzenle',
  emptyQr: 'Bu filtrelere uyan QR kaynağı yok.',
  emptySurveys: 'Bu filtrelere uyan anket yok.',
  history: 'Sürüm geçmişi',
  introductoryText: 'Giriş metni',
  language: 'Dil',
  lifecycle: 'Yaşam döngüsü',
  loading: 'Güncel bilgiler yükleniyor',
  lowRatingValidationMessage: 'Düşük puan doğrulama mesajı',
  machineCode: 'Makine kodu',
  machineCodeConflict: 'Bu makine kodu zaten kullanılıyor.',
  moveDown: 'Aşağı taşı',
  moveUp: 'Yukarı taşı',
  noActiveSurveys: 'Bu filtrelere uyan aktif anket yok.',
  noArchivedSurveys: 'Bu filtrelere uyan arşivlenmiş anket yok.',
  optionCode: 'Seçenek kodu',
  otherOption: 'Diğer seçeneği',
  preview: 'Önizleme',
  publish: 'Yayımla',
  publicationReady: 'Yayımlamaya hazır',
  published: 'Yayımlanmış',
  qrSources: 'QR kaynakları',
  questionTranslations: 'Soru çevirileri',
  questions: 'Sorular',
  ratingLabels: 'Puan etiketleri',
  reactivate: 'Yeniden etkinleştir',
  readiness: 'Yayımlama hazırlığı',
  readinessIssues: {
    NO_QUESTIONS: 'En az bir soru ekleyin.',
    MISSING_SURVEY_TRANSLATION: 'Eksik anket çevirisini ekleyin.',
    MISSING_REQUIRED_LOCALE: 'Gerekli tüm dilleri tamamlayın.',
    MISSING_QUESTION_TRANSLATION: 'Soru çevirisini tamamlayın.',
    MISSING_RATING_LABEL: 'Tüm puan etiketlerini tamamlayın.',
    MISSING_OPTION_TRANSLATION: 'Tüm seçenek çevirilerini tamamlayın.',
    MINIMUM_CHOICE_OPTIONS: 'En az iki seçim seçeneği ekleyin.',
    DUPLICATE_QUESTION_CODE: 'Benzersiz bir soru kodu kullanın.',
    INVALID_QUESTION_ORDER: 'Soru sırasını düzeltin.',
    MISSING_STRUCTURED_REASON_QUESTION: 'Yapılandırılmış düşük puan nedeni sorusunu seçin.',
    MISSING_OTHER_OPTION: 'Diğer seçeneğini ekleyin.',
    MISSING_DESIGNATED_COMMENT_QUESTION: 'Koşullu yorum sorusunu seçin.',
    INVALID_CONDITIONAL_THRESHOLD: 'Koşullu puan eşiğini düzeltin.',
    INVALID_TARGET_QUESTION_TYPE: 'Koşullu hedef serbest metin sorusu olmalıdır.',
    DRAFT_ALREADY_PUBLISHED: 'Yalnızca taslak yayımlanabilir.',
  },
  remove: 'Kaldır',
  required: 'Zorunlu',
  retire: 'Kalıcı olarak emekliye ayır',
  retry: 'Yeniden dene',
  rotate: 'Genel bağlantıyı yenile',
  save: 'Kaydet',
  saveLocale: 'Kaydet',
  search: 'Mevcut sınırlı sonuçlarda ara',
  status: 'Durum',
  submitUnavailable: 'Bu gösterimde yanıt gönderimi kullanılamaz.',
  surveyAdministration: 'Anket ve QR yönetimi',
  surveyUnavailable:
    'Bu anket kullanılamıyor. Güncel QR kodunu tarayın veya personelden yardım isteyin.',
  surveys: 'Anketler',
  suspend: 'Askıya al',
  thankYouMessage: 'Teşekkür mesajı',
  title: 'Başlık',
  translations: 'Çeviriler',
  type: 'Tür',
  validateAgain: 'Yeniden doğrula',
  validationIssueCount: '{count} sorun',
  version: 'Sürüm',
};

const ar: SurveyUiMessages = {
  ...en,
  activeSurveys: 'الاستبيانات النشطة',
  add: 'إضافة',
  addOption: 'إضافة خيار',
  addQuestion: 'إضافة سؤال',
  answersNotSaved: 'تبقى اختياراتك في هذا المتصفح فقط ولا يتم حفظها.',
  archivedSurveys: 'الاستبيانات المؤرشفة',
  basicInformation: 'المعلومات الأساسية',
  bind: 'ربط الإصدار المنشور',
  cancel: 'إلغاء',
  category: 'الفئة',
  choiceOptions: 'خيارات الاختيار',
  code: 'الرمز',
  conditionalComment: 'تعليق إضافي',
  create: 'إنشاء',
  createQr: 'إنشاء مصدر QR',
  createSurvey: 'إنشاء استبيان',
  deletePermanently: 'حذف نهائي',
  deleteRequiresApproval: 'يتطلب الحذف النهائي سياسة معتمدة للاحتفاظ والحجز القانوني.',
  removalConfirm:
    'هل تريد إزالة هذا الاستبيان المؤرشف من الإدارة؟ سيتم إنهاء مصادر QR المرتبطة ونقل الردود إلى التقييمات التاريخية مع إبقاء حالات المتابعة غير المحلولة قيد التشغيل.',
  removalSuccess: 'تمت إزالة الاستبيان المؤرشف وإنهاء مصادر QR المرتبطة به.',
  demoNotice: 'عرض تفاعلي للقراءة فقط',
  description: 'الوصف',
  downloadPng: 'تنزيل PNG',
  downloadSvg: 'تنزيل SVG',
  draft: 'مسودة',
  editTranslations: 'تحرير الترجمات',
  emptyQr: 'لا توجد مصادر QR تطابق التصفية.',
  emptySurveys: 'لا توجد استبيانات تطابق التصفية.',
  history: 'سجل الإصدارات',
  introductoryText: 'النص التمهيدي',
  language: 'اللغة',
  lifecycle: 'دورة الحياة',
  loading: 'جارٍ تحميل المعلومات',
  lowRatingValidationMessage: 'رسالة التحقق من التقييم المنخفض',
  machineCode: 'رمز الجهاز',
  machineCodeConflict: 'رمز الجهاز هذا مستخدم بالفعل.',
  moveDown: 'نقل لأسفل',
  moveUp: 'نقل لأعلى',
  noActiveSurveys: 'لا توجد استبيانات نشطة تطابق عوامل التصفية.',
  noArchivedSurveys: 'لا توجد استبيانات مؤرشفة تطابق عوامل التصفية.',
  optionCode: 'رمز الخيار',
  otherOption: 'خيار آخر',
  preview: 'معاينة',
  publish: 'نشر',
  publicationReady: 'جاهز للنشر',
  published: 'منشور',
  qrSources: 'مصادر QR',
  questionTranslations: 'ترجمات السؤال',
  questions: 'الأسئلة',
  ratingLabels: 'تسميات التقييم',
  reactivate: 'إعادة التنشيط',
  readiness: 'جاهزية النشر',
  readinessIssues: {
    NO_QUESTIONS: 'أضف سؤالاً واحداً على الأقل.',
    MISSING_SURVEY_TRANSLATION: 'أضف ترجمة الاستبيان الناقصة.',
    MISSING_REQUIRED_LOCALE: 'أكمل جميع اللغات المطلوبة.',
    MISSING_QUESTION_TRANSLATION: 'أكمل ترجمة السؤال.',
    MISSING_RATING_LABEL: 'أكمل جميع تسميات التقييم.',
    MISSING_OPTION_TRANSLATION: 'أكمل جميع ترجمات الخيارات.',
    MINIMUM_CHOICE_OPTIONS: 'أضف خيارين على الأقل.',
    DUPLICATE_QUESTION_CODE: 'استخدم رمز سؤال فريداً.',
    INVALID_QUESTION_ORDER: 'صحح ترتيب الأسئلة.',
    MISSING_STRUCTURED_REASON_QUESTION: 'حدد سؤال سبب التقييم المنخفض المنظم.',
    MISSING_OTHER_OPTION: 'أضف خيار آخر.',
    MISSING_DESIGNATED_COMMENT_QUESTION: 'حدد سؤال التعليق الشرطي.',
    INVALID_CONDITIONAL_THRESHOLD: 'صحح حد التقييم الشرطي.',
    INVALID_TARGET_QUESTION_TYPE: 'يجب أن يكون الهدف الشرطي سؤال نص حر.',
    DRAFT_ALREADY_PUBLISHED: 'يمكن نشر المسودة فقط.',
  },
  remove: 'إزالة',
  required: 'مطلوب',
  retire: 'إنهاء دائم',
  retry: 'إعادة المحاولة',
  rotate: 'تدوير الرابط العام',
  save: 'حفظ',
  saveLocale: 'حفظ',
  search: 'البحث في النتائج المحدودة',
  status: 'الحالة',
  submitUnavailable: 'إرسال الإجابات غير متاح في هذا العرض.',
  surveyAdministration: 'إدارة الاستبيان وQR',
  surveyUnavailable: 'هذا الاستبيان غير متاح. امسح رمز QR الحالي أو اطلب المساعدة من الموظفين.',
  surveys: 'الاستبيانات',
  suspend: 'تعليق',
  thankYouMessage: 'رسالة الشكر',
  title: 'العنوان',
  translations: 'الترجمات',
  type: 'النوع',
  validateAgain: 'إعادة التحقق',
  validationIssueCount: '{count} مشكلة',
  version: 'الإصدار',
};

const dictionaries: Readonly<Record<Locale, SurveyUiMessages>> = { ar, en, tr };
export const getSurveyUiMessages = (locale: Locale): SurveyUiMessages => dictionaries[locale];
