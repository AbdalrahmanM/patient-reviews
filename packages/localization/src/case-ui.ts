import type { CaseCategory, CasePriority, CaseStatus, Locale } from '@medar/types';

export interface CaseUiMessages {
  readonly actions: string;
  readonly applyFilters: string;
  readonly backToCases: string;
  readonly caseReference: string;
  readonly caseDetails: string;
  readonly caseSummary: string;
  readonly cases: string;
  readonly category: string;
  readonly createdAt: string;
  readonly denied: string;
  readonly empty: string;
  readonly error: string;
  readonly evidence: string;
  readonly filters: string;
  readonly language: string;
  readonly loadMore: string;
  readonly loading: string;
  readonly lowRatingCases: string;
  readonly lowRatingSummary: string;
  readonly noScope: string;
  readonly priority: string;
  readonly reason: string;
  readonly responseContext: string;
  readonly retry: string;
  readonly scope: string;
  readonly status: string;
  readonly success: string;
  readonly transition: string;
  readonly transitionInvalid: string;
  readonly transitionDenied: string;
  readonly transitionStale: string;
  readonly updatedAt: string;
  readonly version: string;
  readonly all: string;
  readonly priorityLabels: Readonly<Record<CasePriority, string>>;
  readonly statusLabels: Readonly<Record<CaseStatus, string>>;
  readonly categoryLabels: Readonly<Record<CaseCategory, string>>;
  readonly scopeLabels: Readonly<
    Record<'departmentId' | 'floorId' | 'locationId' | 'unitId', string>
  >;
}

const status = (values: readonly string[]): Readonly<Record<CaseStatus, string>> => ({
  NEW: values[0] ?? 'NEW',
  IN_REVIEW: values[1] ?? 'IN_REVIEW',
  CONTACT_PENDING: values[2] ?? 'CONTACT_PENDING',
  CONTACTED: values[3] ?? 'CONTACTED',
  RESOLVED: values[4] ?? 'RESOLVED',
  CLOSED: values[5] ?? 'CLOSED',
  REOPENED: values[6] ?? 'REOPENED',
});
const priority = (values: readonly string[]): Readonly<Record<CasePriority, string>> => ({
  CRITICAL: values[0] ?? 'CRITICAL',
  HIGH: values[1] ?? 'HIGH',
  MEDIUM: values[2] ?? 'MEDIUM',
});

const en: CaseUiMessages = {
  actions: 'Lifecycle actions',
  all: 'All',
  applyFilters: 'Apply filters',
  backToCases: 'Back to cases',
  caseReference: 'Case reference',
  caseDetails: 'Low-rating case details',
  caseSummary: 'Low-rating case',
  cases: 'Cases',
  category: 'Survey category',
  createdAt: 'Opened',
  denied: 'You are not authorized to view cases in this scope.',
  empty: 'No cases match these filters.',
  error: 'Case information could not be loaded safely.',
  evidence: 'Triggering ratings',
  filters: 'Queue filters',
  language: 'Language',
  loadMore: 'Load more',
  loading: 'Loading case information',
  lowRatingCases: 'Low-rating cases',
  lowRatingSummary: 'Low-rating answers',
  noScope: 'No scope label available',
  priority: 'Priority',
  reason: 'Required reason',
  responseContext: 'Originating response reference',
  retry: 'Retry',
  scope: 'Authorized service scope',
  status: 'Status',
  success: 'Case status updated.',
  transition: 'Move case to',
  transitionInvalid: 'That transition is not valid for the current case state.',
  transitionDenied: 'You do not have permission to change this case status.',
  transitionStale: 'The case changed while you were working. The latest state has been loaded.',
  updatedAt: 'Last updated',
  version: 'Version',
  priorityLabels: priority(['CRITICAL', 'HIGH', 'MEDIUM']),
  statusLabels: status([
    'NEW',
    'IN REVIEW',
    'CONTACT PENDING',
    'CONTACTED',
    'RESOLVED',
    'CLOSED',
    'REOPENED',
  ]),
  categoryLabels: {
    DOCTORS: 'Doctors',
    NURSING: 'Nursing',
    DEPARTMENT: 'Department',
    SERVICE: 'Service',
  },
  scopeLabels: {
    departmentId: 'Department',
    floorId: 'Floor',
    locationId: 'Location',
    unitId: 'Unit',
  },
};
const tr: CaseUiMessages = {
  ...en,
  actions: 'Yaşam döngüsü işlemleri',
  all: 'Tümü',
  applyFilters: 'Filtreleri uygula',
  backToCases: 'Vakalara dön',
  caseReference: 'Vaka referansı',
  caseDetails: 'Düşük puan vakası ayrıntıları',
  caseSummary: 'Düşük puan vakası',
  cases: 'Vakalar',
  category: 'Anket kategorisi',
  createdAt: 'Açılma zamanı',
  denied: 'Bu kapsamdaki vakaları görüntüleme yetkiniz yok.',
  empty: 'Bu filtrelere uyan vaka yok.',
  error: 'Vaka bilgileri güvenli biçimde yüklenemedi.',
  evidence: 'Tetikleyen puanlar',
  filters: 'Kuyruk filtreleri',
  language: 'Dil',
  loadMore: 'Daha fazla yükle',
  loading: 'Vaka bilgileri yükleniyor',
  lowRatingCases: 'Düşük puan vakaları',
  lowRatingSummary: 'Düşük puanlı yanıtlar',
  noScope: 'Kapsam etiketi kullanılamıyor',
  priority: 'Öncelik',
  reason: 'Zorunlu gerekçe',
  responseContext: 'Kaynak yanıt referansı',
  retry: 'Yeniden dene',
  scope: 'Yetkili hizmet kapsamı',
  status: 'Durum',
  success: 'Vaka durumu güncellendi.',
  transition: 'Vakayı taşı',
  transitionInvalid: 'Bu geçiş vakanın mevcut durumu için geçerli değil.',
  transitionDenied: 'Bu vakanın durumunu değiştirme yetkiniz yok.',
  transitionStale: 'Siz çalışırken vaka değişti. En güncel durum yüklendi.',
  updatedAt: 'Son güncelleme',
  version: 'Sürüm',
  priorityLabels: priority(['KRİTİK', 'YÜKSEK', 'ORTA']),
  statusLabels: status([
    'YENİ',
    'İNCELEMEDE',
    'İLETİŞİM BEKLİYOR',
    'İLETİŞİM KURULDU',
    'ÇÖZÜLDÜ',
    'KAPATILDI',
    'YENİDEN AÇILDI',
  ]),
  categoryLabels: {
    DOCTORS: 'Doktorlar',
    NURSING: 'Hemşirelik',
    DEPARTMENT: 'Bölüm',
    SERVICE: 'Hizmet',
  },
  scopeLabels: { departmentId: 'Bölüm', floorId: 'Kat', locationId: 'Konum', unitId: 'Birim' },
};
const ar: CaseUiMessages = {
  ...en,
  actions: 'إجراءات دورة الحالة',
  all: 'الكل',
  applyFilters: 'تطبيق عوامل التصفية',
  backToCases: 'العودة إلى الحالات',
  caseReference: 'مرجع الحالة',
  caseDetails: 'تفاصيل حالة التقييم المنخفض',
  caseSummary: 'حالة تقييم منخفض',
  cases: 'الحالات',
  category: 'فئة الاستبيان',
  createdAt: 'وقت الفتح',
  denied: 'غير مصرح لك بعرض الحالات ضمن هذا النطاق.',
  empty: 'لا توجد حالات تطابق عوامل التصفية.',
  error: 'تعذر تحميل معلومات الحالة بأمان.',
  evidence: 'التقييمات المسببة',
  filters: 'عوامل تصفية قائمة العمل',
  language: 'اللغة',
  loadMore: 'تحميل المزيد',
  loading: 'جارٍ تحميل معلومات الحالة',
  lowRatingCases: 'حالات التقييم المنخفض',
  lowRatingSummary: 'إجابات منخفضة التقييم',
  noScope: 'لا يتوفر وصف للنطاق',
  priority: 'الأولوية',
  reason: 'السبب المطلوب',
  responseContext: 'مرجع الاستجابة الأصلية',
  retry: 'إعادة المحاولة',
  scope: 'نطاق الخدمة المصرح',
  status: 'الحالة',
  success: 'تم تحديث حالة القضية.',
  transition: 'نقل الحالة إلى',
  transitionInvalid: 'هذا الانتقال غير صالح للحالة الحالية.',
  transitionDenied: 'ليس لديك صلاحية لتغيير حالة هذه الحالة.',
  transitionStale: 'تغيرت الحالة أثناء عملك. تم تحميل أحدث حالة.',
  updatedAt: 'آخر تحديث',
  version: 'الإصدار',
  priorityLabels: priority(['حرجة', 'عالية', 'متوسطة']),
  statusLabels: status([
    'جديدة',
    'قيد المراجعة',
    'بانتظار التواصل',
    'تم التواصل',
    'تم الحل',
    'مغلقة',
    'أعيد فتحها',
  ]),
  categoryLabels: {
    DOCTORS: 'الأطباء',
    NURSING: 'التمريض',
    DEPARTMENT: 'القسم',
    SERVICE: 'الخدمة',
  },
  scopeLabels: { departmentId: 'القسم', floorId: 'الطابق', locationId: 'الموقع', unitId: 'الوحدة' },
};

const dictionaries: Readonly<Record<Locale, CaseUiMessages>> = { ar, en, tr };
export const getCaseUiMessages = (locale: Locale): CaseUiMessages => dictionaries[locale];
