import type { Locale } from '@medar/types';

export interface StaffUiMessages {
  readonly administrationGroup: string;
  readonly dashboard: string;
  readonly dashboardDescription: string;
  readonly evaluations: string;
  readonly evaluationsDescription: string;
  readonly facilityIssues: string;
  readonly facilityIssuesDescription: string;
  readonly identity: string;
  readonly identityDescription: string;
  readonly language: string;
  readonly mainNavigation: string;
  readonly menu: string;
  readonly platformName: string;
  readonly qrSources: string;
  readonly qrSourcesDescription: string;
  readonly secureSession: string;
  readonly staffWorkspace: string;
  readonly surveys: string;
  readonly surveysDescription: string;
  readonly welcomeBack: string;
}

const en: StaffUiMessages = {
  administrationGroup: 'Administration',
  dashboard: 'Dashboard',
  dashboardDescription: 'Your secure starting point for patient experience operations.',
  evaluations: 'Evaluations',
  evaluationsDescription: 'Review submitted feedback and coordinate follow-up cases.',
  facilityIssues: 'Facility issues',
  facilityIssuesDescription: 'Review and update operational room problems.',
  identity: 'Identity management',
  identityDescription: 'Manage authorized staff identities and review access.',
  language: 'Language',
  mainNavigation: 'Staff navigation',
  menu: 'Menu',
  platformName: 'Patient Experience',
  qrSources: 'QR sources',
  qrSourcesDescription: 'Manage governed survey distribution points and bindings.',
  secureSession: 'Secure session active',
  staffWorkspace: 'Staff workspace',
  surveys: 'Surveys',
  surveysDescription: 'Create, translate, publish, and maintain patient surveys.',
  welcomeBack: 'Welcome back',
};

const tr: StaffUiMessages = {
  administrationGroup: 'Yönetim',
  dashboard: 'Ana sayfa',
  dashboardDescription: 'Hasta deneyimi operasyonları için güvenli başlangıç noktanız.',
  evaluations: 'Değerlendirmeler',
  evaluationsDescription: 'Gönderilen geri bildirimleri inceleyin ve takip vakalarını yönetin.',
  facilityIssues: 'Tesis sorunları',
  facilityIssuesDescription: 'Odalardaki operasyonel sorunları inceleyin ve güncelleyin.',
  identity: 'Kimlik yönetimi',
  identityDescription: 'Yetkili personel kimliklerini yönetin ve erişimi inceleyin.',
  language: 'Dil',
  mainNavigation: 'Personel menüsü',
  menu: 'Menü',
  platformName: 'Hasta Deneyimi',
  qrSources: 'QR kaynakları',
  qrSourcesDescription: 'Yönetilen anket dağıtım noktalarını ve bağlantıları yönetin.',
  secureSession: 'Güvenli oturum etkin',
  staffWorkspace: 'Personel çalışma alanı',
  surveys: 'Anketler',
  surveysDescription: 'Hasta anketleri oluşturun, çevirin, yayımlayın ve yönetin.',
  welcomeBack: 'Tekrar hoş geldiniz',
};

const ar: StaffUiMessages = {
  administrationGroup: 'الإدارة',
  dashboard: 'لوحة المعلومات',
  dashboardDescription: 'نقطة البداية الآمنة لعمليات تجربة المرضى.',
  evaluations: 'التقييمات',
  evaluationsDescription: 'راجع الملاحظات المرسلة ونسّق حالات المتابعة.',
  facilityIssues: 'مشكلات المرافق',
  facilityIssuesDescription: 'راجع مشكلات الغرف التشغيلية وحدّث حالتها.',
  identity: 'إدارة الهوية',
  identityDescription: 'أدر هويات الموظفين المصرح لهم وراجع صلاحيات الوصول.',
  language: 'اللغة',
  mainNavigation: 'تنقل الموظفين',
  menu: 'القائمة',
  platformName: 'تجربة المرضى',
  qrSources: 'مصادر QR',
  qrSourcesDescription: 'أدر نقاط توزيع الاستبيانات والارتباطات الخاضعة للحوكمة.',
  secureSession: 'الجلسة الآمنة نشطة',
  staffWorkspace: 'مساحة عمل الموظفين',
  surveys: 'الاستبيانات',
  surveysDescription: 'أنشئ استبيانات المرضى وترجمها وانشرها وأدرها.',
  welcomeBack: 'مرحبًا بعودتك',
};

const dictionaries: Readonly<Record<Locale, StaffUiMessages>> = { ar, en, tr };

export const getStaffUiMessages = (locale: Locale): StaffUiMessages => dictionaries[locale];
