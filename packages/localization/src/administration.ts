import type { Locale } from '@medar/types';

export interface AdministrationMessages {
  readonly accessDenied: string;
  readonly actionChanged: string;
  readonly actionConflict: string;
  readonly active: string;
  readonly adminHome: string;
  readonly administration: string;
  readonly allSessions: string;
  readonly assignmentCreate: string;
  readonly assignmentPeriod: string;
  readonly assignmentRevoke: string;
  readonly assignments: string;
  readonly assignmentScopes: string;
  readonly authenticationStrength: string;
  readonly backToUser: string;
  readonly cancel: string;
  readonly catalog: string;
  readonly catalogReadOnly: string;
  readonly close: string;
  readonly confirm: string;
  readonly confirmAction: string;
  readonly createdAt: string;
  readonly currentSession: string;
  readonly deniedPermissions: string;
  readonly denies: string;
  readonly denyCreate: string;
  readonly denyExplanation: string;
  readonly denyRevoke: string;
  readonly disabled: string;
  readonly doctorEligibility: string;
  readonly doctorEligibilityExplanation: string;
  readonly doctorEligibilityGrant: string;
  readonly doctorEligibilityRevoke: string;
  readonly effectiveAccess: string;
  readonly effectiveAccessExplanation: string;
  readonly effectiveFrom: string;
  readonly effectivePermissions: string;
  readonly effectiveRoles: string;
  readonly empty: string;
  readonly enableUser: string;
  readonly expiresAt: string;
  readonly externalIdentities: string;
  readonly forceReauthentication: string;
  readonly genericUser: string;
  readonly globalScope: string;
  readonly homeSummary: string;
  readonly identities: string;
  readonly identityDeactivate: string;
  readonly identityReactivate: string;
  readonly lastSeenAt: string;
  readonly lastSuperAdmin: string;
  readonly lifecycle: string;
  readonly loading: string;
  readonly navigation: string;
  readonly networkError: string;
  readonly nextPage: string;
  readonly noAccess: string;
  readonly notFound: string;
  readonly overview: string;
  readonly permission: string;
  readonly permissions: string;
  readonly provider: string;
  readonly reason: string;
  readonly reauthenticate: string;
  readonly refresh: string;
  readonly reference: string;
  readonly retryAfterStepUp: string;
  readonly revokeAll: string;
  readonly revokeOthers: string;
  readonly role: string;
  readonly roles: string;
  readonly save: string;
  readonly scope: string;
  readonly scopeReference: string;
  readonly scopeType: string;
  readonly securitySessions: string;
  readonly sessionExpired: string;
  readonly sessions: string;
  readonly skipToContent: string;
  readonly status: string;
  readonly stepUpAction: string;
  readonly stepUpRequired: string;
  readonly success: string;
  readonly userDetail: string;
  readonly userDisableEffect: string;
  readonly userEnableEffect: string;
  readonly users: string;
  readonly userStatus: string;
  readonly validationDate: string;
  readonly validationRequired: string;
  readonly versionChanged: string;
}

const en: AdministrationMessages = {
  accessDenied: 'You do not have permission to view this administration area.',
  actionChanged: 'The authoritative server state has been refreshed.',
  actionConflict:
    'This record changed before your action was applied. Refresh and review it again.',
  active: 'Active',
  adminHome: 'Administration overview',
  administration: 'Identity administration',
  allSessions: 'Administrative sessions',
  assignmentCreate: 'Create assignment',
  assignmentPeriod: 'Change effective period',
  assignmentRevoke: 'Revoke assignment',
  assignments: 'Assignments',
  assignmentScopes: 'Replace scopes',
  authenticationStrength: 'Authentication strength',
  backToUser: 'Back to user',
  cancel: 'Cancel',
  catalog: 'Authorization catalog',
  catalogReadOnly:
    'This canonical catalog is read-only. Roles, permissions, and mappings cannot be changed here.',
  close: 'Close',
  confirm: 'Confirm',
  confirmAction: 'Review the effect and confirm this security-sensitive action.',
  createdAt: 'Created',
  currentSession: 'Current session',
  deniedPermissions: 'Applicable explicit denies',
  denies: 'Explicit denies',
  denyCreate: 'Create explicit deny',
  denyExplanation: 'Explicit deny overrides every grant in the applicable scope.',
  denyRevoke: 'Revoke deny',
  disabled: 'Disabled',
  doctorEligibility: 'Doctor-data eligibility',
  doctorEligibilityExplanation:
    'Eligibility and doctor_response.read are independent requirements; neither replaces the other.',
  doctorEligibilityGrant: 'Grant eligibility',
  doctorEligibilityRevoke: 'Revoke eligibility',
  effectiveAccess: 'Effective access',
  effectiveAccessExplanation:
    'The backend calculates effective access. This page does not combine grants, scopes, or denies.',
  effectiveFrom: 'Effective from',
  effectivePermissions: 'Effective permissions',
  effectiveRoles: 'Effective roles',
  empty: 'No records are available.',
  enableUser: 'Enable user',
  expiresAt: 'Expires at',
  externalIdentities: 'External identities',
  forceReauthentication: 'Force reauthentication',
  genericUser: 'Internal user',
  globalScope: 'Global scope',
  homeSummary:
    'Manage internal identities and inspect server-calculated authorization without changing the canonical role-permission model.',
  identities: 'Identities',
  identityDeactivate: 'Deactivate identity',
  identityReactivate: 'Reactivate identity',
  lastSeenAt: 'Last seen',
  lastSuperAdmin:
    'This action would remove the last effective SUPER_ADMIN path. The server state was not changed and no bypass is available.',
  lifecycle: 'Lifecycle',
  loading: 'Loading secure administration data',
  navigation: 'Administration navigation',
  networkError:
    'The administration service could not be reached. Check the connection and try again.',
  nextPage: 'Next page',
  noAccess: 'Administration access unavailable',
  notFound: 'The requested record is unavailable.',
  overview: 'Overview',
  permission: 'Permission',
  permissions: 'Permissions',
  provider: 'Provider',
  reason: 'Approved reason',
  reauthenticate: 'Sign in again',
  refresh: 'Refresh',
  reference: 'Safe reference',
  retryAfterStepUp:
    'Additional verification succeeded. Review the current server state and submit the action again.',
  revokeAll: 'Revoke all sessions',
  revokeOthers: 'Revoke all other sessions',
  role: 'Role',
  roles: 'Roles',
  save: 'Save',
  scope: 'Scope',
  scopeReference: 'Opaque scope reference',
  scopeType: 'Scope type',
  securitySessions: 'My sessions',
  sessionExpired: 'Your session expired or is no longer valid. Sign in again to continue.',
  sessions: 'Sessions',
  skipToContent: 'Skip to main content',
  status: 'Status',
  stepUpAction: 'Continue to additional verification',
  stepUpRequired:
    'This action requires fresh additional verification. The action has not been performed.',
  success: 'The action was completed.',
  userDetail: 'User detail',
  userDisableEffect:
    'Disabling immediately removes access and invalidates active sessions. Enabling later does not restore revoked assignments.',
  userEnableEffect:
    'Enabling permits authentication again but does not restore revoked assignments or grants.',
  users: 'Internal users',
  userStatus: 'User status',
  validationDate: 'The expiry must be later than the effective start.',
  validationRequired: 'Complete all required fields.',
  versionChanged: 'Discard local edits and load the latest server version.',
};

const tr: AdministrationMessages = {
  ...en,
  accessDenied: 'Bu yönetim alanını görüntüleme yetkiniz yok.',
  actionChanged: 'Yetkili sunucu durumu yenilendi.',
  actionConflict: 'İşleminiz uygulanmadan önce kayıt değişti. Yenileyip tekrar inceleyin.',
  active: 'Etkin',
  adminHome: 'Yönetim özeti',
  administration: 'Kimlik yönetimi',
  allSessions: 'Yönetici oturumları',
  assignmentCreate: 'Atama oluştur',
  assignmentPeriod: 'Geçerlilik dönemini değiştir',
  assignmentRevoke: 'Atamayı iptal et',
  assignments: 'Atamalar',
  assignmentScopes: 'Kapsamları değiştir',
  authenticationStrength: 'Kimlik doğrulama gücü',
  backToUser: 'Kullanıcıya dön',
  cancel: 'İptal',
  catalog: 'Yetkilendirme kataloğu',
  catalogReadOnly:
    'Bu standart katalog salt okunurdur. Roller, izinler ve eşlemeler burada değiştirilemez.',
  close: 'Kapat',
  confirm: 'Onayla',
  confirmAction: 'Etkisini inceleyin ve bu güvenlik açısından hassas işlemi onaylayın.',
  createdAt: 'Oluşturulma',
  currentSession: 'Geçerli oturum',
  deniedPermissions: 'Uygulanabilir açık retler',
  denies: 'Açık retler',
  denyCreate: 'Açık ret oluştur',
  denyExplanation: 'Açık ret, ilgili kapsamdaki tüm izinleri geçersiz kılar.',
  denyRevoke: 'Reddi iptal et',
  disabled: 'Devre dışı',
  doctorEligibility: 'Doktor verisi uygunluğu',
  doctorEligibilityExplanation:
    'Uygunluk ile doctor_response.read birbirinden bağımsız iki koşuldur; biri diğerinin yerine geçmez.',
  doctorEligibilityGrant: 'Uygunluk ver',
  doctorEligibilityRevoke: 'Uygunluğu iptal et',
  effectiveAccess: 'Etkin erişim',
  effectiveAccessExplanation:
    'Etkin erişimi arka uç hesaplar. Bu sayfa izinleri, kapsamları veya retleri birleştirmez.',
  effectiveFrom: 'Başlangıç',
  effectivePermissions: 'Etkin izinler',
  effectiveRoles: 'Etkin roller',
  empty: 'Kayıt bulunmuyor.',
  enableUser: 'Kullanıcıyı etkinleştir',
  expiresAt: 'Bitiş',
  externalIdentities: 'Dış kimlikler',
  forceReauthentication: 'Yeniden kimlik doğrulamayı zorla',
  genericUser: 'İç kullanıcı',
  globalScope: 'Genel kapsam',
  homeSummary:
    'Standart rol-izin modelini değiştirmeden iç kimlikleri yönetin ve sunucunun hesapladığı yetkilendirmeyi inceleyin.',
  identities: 'Kimlikler',
  identityDeactivate: 'Kimliği devre dışı bırak',
  identityReactivate: 'Kimliği yeniden etkinleştir',
  lastSeenAt: 'Son görülme',
  lastSuperAdmin:
    'Bu işlem son etkin SUPER_ADMIN yolunu kaldırır. Sunucu durumu değişmedi ve atlama seçeneği yoktur.',
  lifecycle: 'Yaşam döngüsü',
  loading: 'Güvenli yönetim verileri yükleniyor',
  navigation: 'Yönetim menüsü',
  networkError: 'Yönetim hizmetine ulaşılamadı. Bağlantıyı denetleyip yeniden deneyin.',
  nextPage: 'Sonraki sayfa',
  noAccess: 'Yönetim erişimi kullanılamıyor',
  notFound: 'İstenen kayıt kullanılamıyor.',
  overview: 'Özet',
  permission: 'İzin',
  permissions: 'İzinler',
  provider: 'Sağlayıcı',
  reason: 'Onaylı neden',
  reauthenticate: 'Yeniden oturum aç',
  refresh: 'Yenile',
  reference: 'Güvenli referans',
  retryAfterStepUp:
    'Ek doğrulama tamamlandı. Güncel sunucu durumunu inceleyip işlemi yeniden gönderin.',
  revokeAll: 'Tüm oturumları iptal et',
  revokeOthers: 'Diğer tüm oturumları iptal et',
  role: 'Rol',
  roles: 'Roller',
  save: 'Kaydet',
  scope: 'Kapsam',
  scopeReference: 'Belirsiz kapsam referansı',
  scopeType: 'Kapsam türü',
  securitySessions: 'Oturumlarım',
  sessionExpired:
    'Oturumunuz sona erdi veya artık geçerli değil. Devam etmek için yeniden oturum açın.',
  sessions: 'Oturumlar',
  skipToContent: 'Ana içeriğe geç',
  status: 'Durum',
  stepUpAction: 'Ek doğrulamaya devam et',
  stepUpRequired: 'Bu işlem güncel ek doğrulama gerektirir. İşlem gerçekleştirilmedi.',
  success: 'İşlem tamamlandı.',
  userDetail: 'Kullanıcı ayrıntısı',
  userDisableEffect:
    'Devre dışı bırakmak erişimi hemen kaldırır ve etkin oturumları geçersiz kılar. Sonradan etkinleştirmek iptal edilmiş atamaları geri getirmez.',
  userEnableEffect:
    'Etkinleştirme yeniden kimlik doğrulamaya izin verir; iptal edilmiş atamaları veya izinleri geri getirmez.',
  users: 'İç kullanıcılar',
  userStatus: 'Kullanıcı durumu',
  validationDate: 'Bitiş, başlangıçtan sonra olmalıdır.',
  validationRequired: 'Tüm zorunlu alanları doldurun.',
  versionChanged: 'Yerel değişiklikleri bırakıp en güncel sunucu sürümünü yükleyin.',
};

const ar: AdministrationMessages = {
  ...en,
  accessDenied: 'ليست لديك صلاحية لعرض منطقة الإدارة هذه.',
  actionChanged: 'تم تحديث الحالة الموثوقة من الخادم.',
  actionConflict: 'تغيّر السجل قبل تطبيق الإجراء. حدّثه وراجعه مرة أخرى.',
  active: 'نشط',
  adminHome: 'ملخص الإدارة',
  administration: 'إدارة الهوية',
  allSessions: 'جلسات الإدارة',
  assignmentCreate: 'إنشاء تعيين',
  assignmentPeriod: 'تغيير فترة السريان',
  assignmentRevoke: 'إلغاء التعيين',
  assignments: 'التعيينات',
  assignmentScopes: 'استبدال النطاقات',
  authenticationStrength: 'قوة المصادقة',
  backToUser: 'العودة إلى المستخدم',
  cancel: 'إلغاء',
  catalog: 'دليل التفويض',
  catalogReadOnly:
    'هذا الدليل القياسي للقراءة فقط. لا يمكن تغيير الأدوار أو الأذونات أو العلاقات هنا.',
  close: 'إغلاق',
  confirm: 'تأكيد',
  confirmAction: 'راجع الأثر وأكّد هذا الإجراء الأمني الحساس.',
  createdAt: 'تاريخ الإنشاء',
  currentSession: 'الجلسة الحالية',
  deniedPermissions: 'حالات الرفض الصريح المطبقة',
  denies: 'الرفض الصريح',
  denyCreate: 'إنشاء رفض صريح',
  denyExplanation: 'يتغلب الرفض الصريح على كل منح ضمن النطاق المطبق.',
  denyRevoke: 'إلغاء الرفض',
  disabled: 'معطّل',
  doctorEligibility: 'أهلية بيانات الطبيب',
  doctorEligibilityExplanation:
    'الأهلية و doctor_response.read شرطان مستقلان؛ لا يحل أحدهما محل الآخر.',
  doctorEligibilityGrant: 'منح الأهلية',
  doctorEligibilityRevoke: 'إلغاء الأهلية',
  effectiveAccess: 'الوصول الفعلي',
  effectiveAccessExplanation:
    'يحسب الخادم الوصول الفعلي. لا تدمج هذه الصفحة المنح أو النطاقات أو حالات الرفض.',
  effectiveFrom: 'بداية السريان',
  effectivePermissions: 'الأذونات الفعلية',
  effectiveRoles: 'الأدوار الفعلية',
  empty: 'لا توجد سجلات.',
  enableUser: 'تمكين المستخدم',
  expiresAt: 'تاريخ الانتهاء',
  externalIdentities: 'الهويات الخارجية',
  forceReauthentication: 'فرض إعادة المصادقة',
  genericUser: 'مستخدم داخلي',
  globalScope: 'نطاق عام',
  homeSummary:
    'إدارة الهويات الداخلية وفحص التفويض المحسوب من الخادم دون تغيير نموذج الأدوار والأذونات القياسي.',
  identities: 'الهويات',
  identityDeactivate: 'تعطيل الهوية',
  identityReactivate: 'إعادة تنشيط الهوية',
  lastSeenAt: 'آخر نشاط',
  lastSuperAdmin:
    'سيزيل هذا الإجراء آخر مسار SUPER_ADMIN فعلي. لم تتغير حالة الخادم ولا يتوفر أي تجاوز.',
  lifecycle: 'دورة الحياة',
  loading: 'جارٍ تحميل بيانات الإدارة الآمنة',
  navigation: 'تنقل الإدارة',
  networkError: 'تعذر الوصول إلى خدمة الإدارة. تحقق من الاتصال وحاول مرة أخرى.',
  nextPage: 'الصفحة التالية',
  noAccess: 'الوصول إلى الإدارة غير متاح',
  notFound: 'السجل المطلوب غير متاح.',
  overview: 'نظرة عامة',
  permission: 'الإذن',
  permissions: 'الأذونات',
  provider: 'المزوّد',
  reason: 'السبب المعتمد',
  reauthenticate: 'تسجيل الدخول مجددًا',
  refresh: 'تحديث',
  reference: 'مرجع آمن',
  retryAfterStepUp: 'نجح التحقق الإضافي. راجع حالة الخادم الحالية وأرسل الإجراء مرة أخرى.',
  revokeAll: 'إلغاء كل الجلسات',
  revokeOthers: 'إلغاء كل الجلسات الأخرى',
  role: 'الدور',
  roles: 'الأدوار',
  save: 'حفظ',
  scope: 'النطاق',
  scopeReference: 'مرجع نطاق مبهم',
  scopeType: 'نوع النطاق',
  securitySessions: 'جلساتي',
  sessionExpired: 'انتهت جلستك أو لم تعد صالحة. سجّل الدخول مجددًا للمتابعة.',
  sessions: 'الجلسات',
  skipToContent: 'الانتقال إلى المحتوى الرئيسي',
  status: 'الحالة',
  stepUpAction: 'المتابعة إلى التحقق الإضافي',
  stepUpRequired: 'يتطلب هذا الإجراء تحققًا إضافيًا حديثًا. لم يتم تنفيذ الإجراء.',
  success: 'اكتمل الإجراء.',
  userDetail: 'تفاصيل المستخدم',
  userDisableEffect:
    'يؤدي التعطيل إلى إزالة الوصول فورًا وإبطال الجلسات النشطة. لا يعيد التمكين لاحقًا التعيينات الملغاة.',
  userEnableEffect: 'يسمح التمكين بالمصادقة مجددًا، لكنه لا يعيد التعيينات أو المنح الملغاة.',
  users: 'المستخدمون الداخليون',
  userStatus: 'حالة المستخدم',
  validationDate: 'يجب أن يكون الانتهاء بعد بداية السريان.',
  validationRequired: 'أكمل جميع الحقول المطلوبة.',
  versionChanged: 'تجاهل التعديلات المحلية وحمّل أحدث إصدار من الخادم.',
};

const administrationDictionaries: Readonly<Record<Locale, AdministrationMessages>> = { ar, en, tr };

export const getAdministrationMessages = (locale: Locale): AdministrationMessages =>
  administrationDictionaries[locale];
