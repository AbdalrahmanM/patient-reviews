import type { Locale, TextDirection } from '@medar/types';

export { getAdministrationMessages } from './administration';
export type { AdministrationMessages } from './administration';
export { getSurveyUiMessages } from './survey-ui';
export type { SurveyUiMessages } from './survey-ui';
export { getCaseUiMessages } from './case-ui';
export type { CaseUiMessages } from './case-ui';
export { getStaffUiMessages } from './staff-ui';
export type { StaffUiMessages } from './staff-ui';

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

export interface StaffAuthenticationMessages {
  readonly accessPendingBody: string;
  readonly accessPendingHeading: string;
  readonly authenticatedBody: string;
  readonly authenticatedHeading: string;
  readonly authenticationErrorBody: string;
  readonly authenticationErrorHeading: string;
  readonly loadingSession: string;
  readonly sessionExpiredBody: string;
  readonly reauthenticationRequiredBody: string;
  readonly reauthenticationRequiredHeading: string;
  readonly signInBody: string;
  readonly signInButton: string;
  readonly signInHeading: string;
  readonly signOutButton: string;
  readonly signedOutBody: string;
  readonly signedOutHeading: string;
  readonly stepUpCompleteBody: string;
  readonly stepUpCompleteHeading: string;
  readonly stepUpFailedBody: string;
  readonly stepUpFailedHeading: string;
  readonly stepUpInProgress: string;
  readonly stepUpRequiredBody: string;
  readonly stepUpRequiredHeading: string;
}

const staffAuthenticationDictionaries: Readonly<Record<Locale, StaffAuthenticationMessages>> = {
  ar: {
    accessPendingBody:
      'تم التحقق من هويتك، ولكن لم يتم تعيين صلاحية لاستخدام المنصة. تواصل مع مسؤول النظام.',
    accessPendingHeading: 'الوصول غير متاح',
    authenticatedBody:
      'تم إنشاء جلسة آمنة. ستظهر وظائف الموظفين هنا عند تنفيذها في المراحل المعتمدة.',
    authenticatedHeading: 'تم تسجيل الدخول بأمان',
    authenticationErrorBody: 'تعذر إكمال تسجيل الدخول. حاول مرة أخرى أو تواصل مع مسؤول النظام.',
    authenticationErrorHeading: 'تعذر تسجيل الدخول',
    loadingSession: 'جارٍ التحقق من الجلسة الآمنة',
    sessionExpiredBody: 'انتهت الجلسة أو لم تعد صالحة. سجّل الدخول مرة أخرى للمتابعة.',
    reauthenticationRequiredBody: 'تغيرت حالة الأمان. سجّل الدخول مرة أخرى للمتابعة بأمان.',
    reauthenticationRequiredHeading: 'يلزم تسجيل الدخول مجدداً',
    signInBody: 'استخدم حساب العمل المؤسسي في Microsoft للمتابعة. لا تخزن المنصة كلمة مرور الموظف.',
    signInButton: 'تسجيل الدخول باستخدام Microsoft',
    signInHeading: 'دخول الموظفين',
    signOutButton: 'تسجيل الخروج',
    signedOutBody: 'تم إلغاء جلسة المنصة المحلية. يمكنك إغلاق هذه الصفحة بأمان.',
    signedOutHeading: 'تم تسجيل الخروج',
    stepUpCompleteBody: 'تم التحقق الإضافي. أعد محاولة الإجراء الحساس للمتابعة.',
    stepUpCompleteHeading: 'اكتمل التحقق الإضافي',
    stepUpFailedBody: 'تعذر إكمال التحقق الإضافي. لم يتم تنفيذ الإجراء الحساس.',
    stepUpFailedHeading: 'تعذر التحقق الإضافي',
    stepUpInProgress: 'جارٍ الانتقال إلى التحقق الآمن',
    stepUpRequiredBody: 'يتطلب هذا الإجراء تحققاً إضافياً محدود المدة.',
    stepUpRequiredHeading: 'يلزم تحقق إضافي',
  },
  en: {
    accessPendingBody:
      'Your identity is verified, but no application access has been assigned. Contact the system administrator.',
    accessPendingHeading: 'Access unavailable',
    authenticatedBody:
      'A secure session is active. Staff functions will appear here only as later phases are approved and implemented.',
    authenticatedHeading: 'Securely signed in',
    authenticationErrorBody:
      'Sign-in could not be completed. Try again or contact the system administrator.',
    authenticationErrorHeading: 'Sign-in unavailable',
    loadingSession: 'Checking your secure session',
    sessionExpiredBody: 'Your session expired or is no longer valid. Sign in again to continue.',
    reauthenticationRequiredBody: 'Your security state changed. Sign in again to continue safely.',
    reauthenticationRequiredHeading: 'Sign-in required again',
    signInBody:
      'Continue with your organizational Microsoft work account. The platform does not store staff passwords.',
    signInButton: 'Sign in with Microsoft',
    signInHeading: 'Staff sign-in',
    signOutButton: 'Sign out',
    signedOutBody: 'Your local platform session has been revoked. You may safely close this page.',
    signedOutHeading: 'Signed out',
    stepUpCompleteBody:
      'Additional verification succeeded. Retry the sensitive action to continue.',
    stepUpCompleteHeading: 'Additional verification complete',
    stepUpFailedBody:
      'Additional verification could not be completed. The sensitive action was not performed.',
    stepUpFailedHeading: 'Additional verification unavailable',
    stepUpInProgress: 'Continuing to secure verification',
    stepUpRequiredBody: 'This action requires additional time-limited verification.',
    stepUpRequiredHeading: 'Additional verification required',
  },
  tr: {
    accessPendingBody:
      'Kimliğiniz doğrulandı ancak uygulama erişimi atanmadı. Sistem yöneticisiyle iletişime geçin.',
    accessPendingHeading: 'Erişim kullanılamıyor',
    authenticatedBody:
      'Güvenli oturum etkin. Personel işlevleri yalnızca sonraki aşamalarda onaylanıp uygulandıkça burada görünecektir.',
    authenticatedHeading: 'Güvenli şekilde oturum açıldı',
    authenticationErrorBody:
      'Oturum açma tamamlanamadı. Yeniden deneyin veya sistem yöneticisiyle iletişime geçin.',
    authenticationErrorHeading: 'Oturum açılamıyor',
    loadingSession: 'Güvenli oturumunuz denetleniyor',
    sessionExpiredBody:
      'Oturumunuz sona erdi veya artık geçerli değil. Devam etmek için yeniden oturum açın.',
    reauthenticationRequiredBody:
      'Güvenlik durumunuz değişti. Güvenle devam etmek için yeniden oturum açın.',
    reauthenticationRequiredHeading: 'Yeniden oturum açmanız gerekiyor',
    signInBody:
      'Kurumsal Microsoft iş hesabınızla devam edin. Platform personel parolalarını saklamaz.',
    signInButton: 'Microsoft ile oturum aç',
    signInHeading: 'Personel girişi',
    signOutButton: 'Oturumu kapat',
    signedOutBody: 'Yerel platform oturumunuz iptal edildi. Bu sayfayı güvenle kapatabilirsiniz.',
    signedOutHeading: 'Oturum kapatıldı',
    stepUpCompleteBody: 'Ek doğrulama tamamlandı. Devam etmek için hassas işlemi yeniden deneyin.',
    stepUpCompleteHeading: 'Ek doğrulama tamamlandı',
    stepUpFailedBody: 'Ek doğrulama tamamlanamadı. Hassas işlem gerçekleştirilmedi.',
    stepUpFailedHeading: 'Ek doğrulama kullanılamıyor',
    stepUpInProgress: 'Güvenli doğrulamaya devam ediliyor',
    stepUpRequiredBody: 'Bu işlem süreli ek doğrulama gerektirir.',
    stepUpRequiredHeading: 'Ek doğrulama gerekli',
  },
};

export const isLocale = (value: string): value is Locale =>
  supportedLocales.some((locale) => locale === value);

export const getTextDirection = (locale: Locale): TextDirection => directions[locale];

export const getFoundationMessages = (locale: Locale): FoundationMessages => dictionaries[locale];

export const getFoundationMessage = (
  locale: Locale,
  key: FoundationMessageKey,
): FoundationMessages[FoundationMessageKey] => dictionaries[locale][key];

export const getStaffAuthenticationMessages = (locale: Locale): StaffAuthenticationMessages =>
  staffAuthenticationDictionaries[locale];
