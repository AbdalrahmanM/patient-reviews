'use client';

import type {
  BulkRoomSurveyBindingPreview,
  GovernedContextType,
  GovernedDistributionContextContract,
  Locale,
  RoomOwnershipContract,
  SurveySummaryContract,
} from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { KeyboardEvent, ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { consumeStepUpCompleteMarker, ProtectedMutationStepUpPanel } from '../../admin/admin-ui';
import { SurveyApiError } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';

type PhysicalType = 'HOSPITAL' | 'BUILDING' | 'FLOOR' | 'ROOM' | 'SERVICE_POINT';
type Mode = 'detail' | 'create' | 'edit' | 'owner';
const physicalTypes: readonly PhysicalType[] = [
  'HOSPITAL',
  'BUILDING',
  'FLOOR',
  'ROOM',
  'SERVICE_POINT',
];
const childTypes: Readonly<Record<PhysicalType, readonly PhysicalType[]>> = {
  HOSPITAL: ['BUILDING'],
  BUILDING: ['FLOOR'],
  FLOOR: ['ROOM', 'SERVICE_POINT'],
  ROOM: ['SERVICE_POINT'],
  SERVICE_POINT: [],
};
const parentTypes: Readonly<Partial<Record<PhysicalType, readonly PhysicalType[]>>> = {
  BUILDING: ['HOSPITAL'],
  FLOOR: ['BUILDING'],
  ROOM: ['FLOOR'],
  SERVICE_POINT: ['FLOOR', 'ROOM'],
};
const bulkQrWorkflowStorageKey = 'medar-bulk-room-qr-workflow';
const bulkSurveyBindingWorkflowStorageKey = 'medar-bulk-room-survey-binding-workflow';
interface StoredBulkQrWorkflow {
  readonly floorReference: string;
  readonly preview: unknown;
  readonly roomReferences: readonly string[];
  readonly surveyVersionReference: string;
}
const readStoredBulkQrWorkflow = (): StoredBulkQrWorkflow | undefined => {
  if (typeof window === 'undefined') return undefined;
  const serialized = window.sessionStorage.getItem(bulkQrWorkflowStorageKey);
  if (serialized === null) return undefined;
  window.sessionStorage.removeItem(bulkQrWorkflowStorageKey);
  try {
    const value: unknown = JSON.parse(serialized);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
    const row = value as Readonly<Record<string, unknown>>;
    if (
      typeof row['floorReference'] !== 'string' ||
      typeof row['surveyVersionReference'] !== 'string' ||
      !Array.isArray(row['roomReferences']) ||
      !row['roomReferences'].every((item) => typeof item === 'string')
    )
      return undefined;
    return {
      floorReference: row['floorReference'],
      preview: row['preview'],
      roomReferences: row['roomReferences'],
      surveyVersionReference: row['surveyVersionReference'],
    };
  } catch (_error: unknown) {
    return undefined;
  }
};
interface StoredBulkSurveyBindingWorkflow {
  readonly floorReference: string;
  readonly preview: BulkRoomSurveyBindingPreview;
  readonly roomReferences: readonly string[];
  readonly surveyVersionReference: string;
}
const readStoredBulkSurveyBindingWorkflow = (): StoredBulkSurveyBindingWorkflow | undefined => {
  if (typeof window === 'undefined') return undefined;
  const serialized = window.sessionStorage.getItem(bulkSurveyBindingWorkflowStorageKey);
  if (serialized === null) return undefined;
  window.sessionStorage.removeItem(bulkSurveyBindingWorkflowStorageKey);
  try {
    const value: unknown = JSON.parse(serialized);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
    const row = value as Readonly<Record<string, unknown>>;
    if (
      typeof row['floorReference'] !== 'string' ||
      typeof row['surveyVersionReference'] !== 'string' ||
      typeof row['preview'] !== 'object' ||
      row['preview'] === null ||
      !Array.isArray(row['roomReferences']) ||
      !row['roomReferences'].every((item) => typeof item === 'string')
    )
      return undefined;
    const preview = row['preview'] as Readonly<Record<string, unknown>>;
    const allowedStates = new Set([
      'READY',
      'ALREADY_BOUND',
      'WILL_REPLACE',
      'NO_OPERATIONAL_QR',
      'INACTIVE_ROOM',
      'INVALID_ANCESTRY',
    ]);
    if (
      (preview['survey'] !== 'AVAILABLE' && preview['survey'] !== 'INVALID') ||
      typeof preview['surveyVersionReference'] !== 'string' ||
      !Array.isArray(preview['rows']) ||
      !preview['rows'].every(
        (item) =>
          typeof item === 'object' &&
          item !== null &&
          !Array.isArray(item) &&
          typeof (item as Readonly<Record<string, unknown>>)['roomLabel'] === 'string' &&
          typeof (item as Readonly<Record<string, unknown>>)['roomReference'] === 'string' &&
          allowedStates.has(String((item as Readonly<Record<string, unknown>>)['state'])),
      )
    )
      return undefined;
    return {
      floorReference: row['floorReference'],
      preview: preview as unknown as BulkRoomSurveyBindingPreview,
      roomReferences: row['roomReferences'],
      surveyVersionReference: row['surveyVersionReference'],
    };
  } catch (_error: unknown) {
    return undefined;
  }
};
const labels: Readonly<Record<Locale, Readonly<Record<GovernedContextType, string>>>> = {
  en: {
    HOSPITAL: 'Hospital',
    BUILDING: 'Building',
    FLOOR: 'Floor',
    ROOM: 'Room',
    SERVICE_POINT: 'Service point',
    DEPARTMENT: 'Department',
    CLINIC: 'Clinic',
    UNIT: 'Unit',
    LOCATION: 'Legacy location',
  },
  tr: {
    HOSPITAL: 'Hastane',
    BUILDING: 'Bina',
    FLOOR: 'Kat',
    ROOM: 'Oda',
    SERVICE_POINT: 'Hizmet noktası',
    DEPARTMENT: 'Bölüm',
    CLINIC: 'Klinik',
    UNIT: 'Birim',
    LOCATION: 'Eski konum',
  },
  ar: {
    HOSPITAL: 'مستشفى',
    BUILDING: 'مبنى',
    FLOOR: 'طابق',
    ROOM: 'غرفة',
    SERVICE_POINT: 'نقطة خدمة',
    DEPARTMENT: 'قسم',
    CLINIC: 'عيادة',
    UNIT: 'وحدة',
    LOCATION: 'موقع قديم',
  },
};
const translations = {
  en: {
    title: 'Organization & Locations',
    physical: 'Physical location',
    owner: 'Organizational owner',
    active: 'Active',
    inactive: 'Inactive',
    loading: 'Loading hierarchy',
    emptyHospital: 'No hospital yet.',
    emptyBuildings: 'No buildings yet.',
    addHospital: 'Add hospital',
    choose: 'Select a location to view its details.',
    back: 'Back to hierarchy',
    display: 'Display code',
    machine: 'Machine code',
    machineHelp: 'Internal permanent identifier. Cannot be changed after creation.',
    type: 'Type',
    version: 'Version',
    path: 'Physical path',
    edit: 'Edit',
    save: 'Save changes',
    cancel: 'Cancel',
    deactivate: 'Deactivate',
    reactivate: 'Reactivate',
    add: 'Add',
    create: 'Create',
    parent: 'Physical parent',
    trName: 'Turkish name',
    arName: 'Arabic name',
    enName: 'English name',
    noOwner: 'No organizational owner',
    ownerType: 'Owner type',
    changeOwner: 'Change owner',
    endOwner: 'End ownership',
    searchOwner: 'Search owners',
    selectOwner: 'Select organizational owner',
    reason: 'Change reason',
    qr: 'QR status',
    noQr: 'No QR',
    openQr: 'Open QR administration',
    confirm:
      'Active descendants, ownership, or QR dependencies may block deactivation. Nothing will be deleted. Continue?',
    oldPath: 'Current physical path',
    newPath: 'New physical path',
    bulkRooms: 'Bulk add Rooms',
    roomsInput: 'One Room code per line',
    preview: 'Preview',
    confirmCreate: 'Create Rooms',
    provisionQr: 'Provision Room QR',
    selectEligible: 'Select eligible Rooms',
    surveyOptional: 'Published Survey version (optional)',
    stepUpComplete: 'Verification succeeded. Review the preview and confirm provisioning again.',
    bindSurvey: 'Bind published survey to rooms',
    publishedSurvey: 'Published Survey',
    bindSelected: 'Bind to selected rooms',
    alreadyBound: 'Already bound',
    willReplace: 'Will be replaced',
    confirmReplacement: 'Replace the current Survey binding for the indicated Rooms?',
    duplicateQr: 'An operational QR code already exists for this room.',
    roomSurvey: 'Room experience',
    createOrSelect: 'Create or select room survey',
    createRoomSurvey: 'Create new Room Survey',
    manageRoomSurveys: 'Manage Room Surveys',
    workflow:
      '1. Define rooms · 2. Create Room QR codes · 3. Create or select a room experience survey · 4. Prepare and publish questions · 5. Distribute to selected rooms',
  },
  tr: {
    title: 'Organizasyon ve Konumlar',
    physical: 'Fiziksel konum',
    owner: 'Organizasyon sahibi',
    active: 'Etkin',
    inactive: 'Etkin değil',
    loading: 'Hiyerarşi yükleniyor',
    emptyHospital: 'Henüz hastane yok.',
    emptyBuildings: 'Henüz bina yok.',
    addHospital: 'Hastane ekle',
    choose: 'Ayrıntıları görmek için bir konum seçin.',
    back: 'Hiyerarşiye dön',
    display: 'Görünen kod',
    machine: 'Makine kodu',
    machineHelp: 'Kalıcı iç tanımlayıcıdır. Oluşturulduktan sonra değiştirilemez.',
    type: 'Tür',
    version: 'Sürüm',
    path: 'Fiziksel yol',
    edit: 'Düzenle',
    save: 'Değişiklikleri kaydet',
    cancel: 'İptal',
    deactivate: 'Devre dışı bırak',
    reactivate: 'Yeniden etkinleştir',
    add: 'Ekle',
    create: 'Oluştur',
    parent: 'Fiziksel üst konum',
    trName: 'Türkçe ad',
    arName: 'Arapça ad',
    enName: 'İngilizce ad',
    noOwner: 'Organizasyon sahibi yok',
    ownerType: 'Sahip türü',
    changeOwner: 'Sahibi değiştir',
    endOwner: 'Sahipliği sonlandır',
    searchOwner: 'Sahiplerde ara',
    selectOwner: 'Organizasyon sahibi seç',
    reason: 'Değişiklik nedeni',
    qr: 'QR durumu',
    noQr: 'QR yok',
    openQr: 'QR yönetimini aç',
    confirm:
      'Etkin alt öğeler, sahiplik veya QR bağımlılıkları devre dışı bırakmayı engelleyebilir. Hiçbir şey silinmez. Devam edilsin mi?',
    oldPath: 'Mevcut fiziksel yol',
    newPath: 'Yeni fiziksel yol',
    bulkRooms: 'Toplu Oda ekle',
    roomsInput: 'Her satıra bir Oda kodu',
    preview: 'Önizleme',
    confirmCreate: 'Odaları oluştur',
    provisionQr: 'Oda QR oluştur',
    selectEligible: 'Uygun Odaları seç',
    surveyOptional: 'Yayınlanmış Anket sürümü (isteğe bağlı)',
    stepUpComplete:
      'Doğrulama tamamlandı. Önizlemeyi gözden geçirip oluşturmayı yeniden onaylayın.',
    bindSurvey: 'Yayımlanmış anketi odalara bağla',
    publishedSurvey: 'Yayımlanmış Anket',
    bindSelected: 'Seçili odalara bağla',
    alreadyBound: 'Zaten bağlı',
    willReplace: 'Değiştirilecek',
    confirmReplacement: 'Belirtilen Odaların mevcut Anket bağlantıları değiştirilsin mi?',
    duplicateQr: 'Bu oda için zaten kullanılabilir bir QR kodu var.',
    roomSurvey: 'Oda değerlendirmesi',
    createOrSelect: 'Oda değerlendirmesi oluştur veya seç',
    createRoomSurvey: 'Yeni Oda değerlendirme anketi oluştur',
    manageRoomSurveys: 'Oda değerlendirme anketlerini yönet',
    workflow:
      '1. Odaları tanımlayın · 2. Oda QR kodlarını oluşturun · 3. Oda değerlendirme anketini oluşturun veya seçin · 4. Soruları hazırlayın ve yayımlayın · 5. Anketi seçili odalara dağıtın',
  },
  ar: {
    title: 'التنظيم والمواقع',
    physical: 'الموقع الفعلي',
    owner: 'المالك التنظيمي',
    active: 'نشط',
    inactive: 'غير نشط',
    loading: 'جارٍ تحميل التسلسل الهرمي',
    emptyHospital: 'لا يوجد مستشفى بعد.',
    emptyBuildings: 'لا توجد مبانٍ بعد.',
    addHospital: 'إضافة مستشفى',
    choose: 'اختر موقعًا لعرض التفاصيل.',
    back: 'العودة إلى التسلسل الهرمي',
    display: 'الرمز المعروض',
    machine: 'رمز الجهاز',
    machineHelp: 'معرّف داخلي دائم. لا يمكن تغييره بعد الإنشاء.',
    type: 'النوع',
    version: 'الإصدار',
    path: 'المسار الفعلي',
    edit: 'تعديل',
    save: 'حفظ التغييرات',
    cancel: 'إلغاء',
    deactivate: 'تعطيل',
    reactivate: 'إعادة التنشيط',
    add: 'إضافة',
    create: 'إنشاء',
    parent: 'الأصل الفعلي',
    trName: 'الاسم بالتركية',
    arName: 'الاسم بالعربية',
    enName: 'الاسم بالإنجليزية',
    noOwner: 'لا يوجد مالك تنظيمي',
    ownerType: 'نوع المالك',
    changeOwner: 'تغيير المالك',
    endOwner: 'إنهاء الملكية',
    searchOwner: 'البحث عن مالك',
    selectOwner: 'اختر المالك التنظيمي',
    reason: 'سبب التغيير',
    qr: 'حالة QR',
    noQr: 'لا يوجد QR',
    openQr: 'فتح إدارة QR',
    confirm:
      'قد تمنع العناصر الفرعية النشطة أو الملكية أو تبعيات QR التعطيل. لن يتم حذف أي شيء. هل تريد المتابعة؟',
    oldPath: 'المسار الفعلي الحالي',
    newPath: 'المسار الفعلي الجديد',
    bulkRooms: 'إضافة غرف دفعة واحدة',
    roomsInput: 'رمز غرفة واحد في كل سطر',
    preview: 'معاينة',
    confirmCreate: 'إنشاء الغرف',
    provisionQr: 'إنشاء QR للغرف',
    selectEligible: 'تحديد الغرف المؤهلة',
    surveyOptional: 'إصدار الاستبيان المنشور (اختياري)',
    stepUpComplete: 'اكتمل التحقق. راجع المعاينة ثم أكد الإنشاء مرة أخرى.',
    bindSurvey: 'ربط الاستبيان المنشور بالغرف',
    publishedSurvey: 'الاستبيان المنشور',
    bindSelected: 'ربط بالغرف المحددة',
    alreadyBound: 'مرتبط بالفعل',
    willReplace: 'سيتم الاستبدال',
    confirmReplacement: 'هل تريد استبدال ربط الاستبيان الحالي للغرف المحددة؟',
    duplicateQr: 'يوجد بالفعل رمز QR تشغيلي لهذه الغرفة.',
    roomSurvey: 'تقييم الغرف',
    createOrSelect: 'إنشاء أو اختيار تقييم الغرف',
    createRoomSurvey: 'إنشاء استبيان تقييم غرف جديد',
    manageRoomSurveys: 'إدارة استبيانات تقييم الغرف',
    workflow:
      '1. عرّف الغرف · 2. أنشئ رموز QR للغرف · 3. أنشئ أو اختر استبيان تقييم الغرف · 4. أضف الأسئلة وانشر الاستبيان · 5. وزّع الاستبيان على الغرف المحددة',
  },
} as const;

const itemLabel = (item: GovernedDistributionContextContract): string =>
  item.displayCode && item.displayCode !== item.label
    ? `${item.displayCode} — ${item.label}`
    : item.label;
const safeError = (error: unknown, locale: Locale, fallback: string): string => {
  if (!(error instanceof SurveyApiError)) return fallback;
  const text: Readonly<Record<string, Readonly<Record<Locale, string>>>> = {
    'context-cycle': {
      en: 'This change would create an invalid hierarchy cycle.',
      tr: 'Bu değişiklik geçersiz bir hiyerarşi döngüsü oluşturur.',
      ar: 'سيؤدي هذا التغيير إلى دورة غير صالحة.',
    },
    'context-descendants': {
      en: 'Resolve active descendants, ownership, or QR dependencies first.',
      tr: 'Önce etkin alt öğeleri, sahipliği veya QR bağımlılıklarını çözün.',
      ar: 'يجب حل العناصر الفرعية النشطة أو الملكية أو تبعيات QR أولاً.',
    },
    'context-identity': {
      en: 'Type and machine code cannot be changed.',
      tr: 'Tür ve makine kodu değiştirilemez.',
      ar: 'لا يمكن تغيير النوع أو رمز الجهاز.',
    },
    'context-parent': {
      en: 'The selected parent is invalid for this type.',
      tr: 'Seçilen üst konum bu tür için geçersiz.',
      ar: 'الأصل المحدد غير صالح لهذا النوع.',
    },
    'context-parent-inactive': {
      en: 'The parent must be active.',
      tr: 'Üst konum etkin olmalıdır.',
      ar: 'يجب أن يكون الأصل نشطًا.',
    },
    'context-ownership': {
      en: 'Resolve the Room ownership requirement before continuing.',
      tr: 'Devam etmeden önce Oda sahipliği gereksinimini çözün.',
      ar: 'عالج متطلبات ملكية الغرفة قبل المتابعة.',
    },
    stale: {
      en: 'This record changed. Reload and try again.',
      tr: 'Bu kayıt değişti. Yenileyip tekrar deneyin.',
      ar: 'تم تغيير السجل. أعد تحميله وحاول مرة أخرى.',
    },
  };
  return text[error.kind]?.[locale] ?? fallback;
};

export const OrganizationManager = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const t = translations[locale];
  const [restoredBulkQrWorkflow] = useState(readStoredBulkQrWorkflow);
  const [restoredBulkSurveyBindingWorkflow] = useState(readStoredBulkSurveyBindingWorkflow);
  const [stepUpComplete] = useState(consumeStepUpCompleteMarker);
  const [items, setItems] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const requestedFloor =
    typeof window === 'undefined'
      ? undefined
      : (new URLSearchParams(window.location.search).get('floorReference') ?? undefined);
  const requestedSurveyVersion =
    typeof window === 'undefined'
      ? undefined
      : (new URLSearchParams(window.location.search).get('surveyVersionReference') ?? undefined);
  const [selectedRef, setSelectedRef] = useState<string | undefined>(
    restoredBulkQrWorkflow?.floorReference ??
      restoredBulkSurveyBindingWorkflow?.floorReference ??
      requestedFloor,
  );
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [mode, setMode] = useState<Mode>('detail');
  const [owner, setOwner] = useState<RoomOwnershipContract | null>();
  const [ownerQuery, setOwnerQuery] = useState('');
  const [ownerRef, setOwnerRef] = useState('');
  const [reason, setReason] = useState('ADMINISTRATIVE_CHANGE');
  const [notice, setNotice] = useState<string>();
  const [bulkCodes, setBulkCodes] = useState('');
  const [bulkPreview, setBulkPreview] = useState<unknown>();
  const [selectedRooms, setSelectedRooms] = useState<ReadonlySet<string>>(
    new Set(restoredBulkQrWorkflow?.roomReferences ?? []),
  );
  const [surveyVersionReference, setSurveyVersionReference] = useState(
    restoredBulkQrWorkflow?.surveyVersionReference ?? '',
  );
  const [qrPreview, setQrPreview] = useState<unknown>(restoredBulkQrWorkflow?.preview);
  const [qrError, setQrError] = useState<unknown>();
  const [publishedSurveys, setPublishedSurveys] = useState<readonly SurveySummaryContract[]>([]);
  const [bindingRooms, setBindingRooms] = useState<ReadonlySet<string>>(
    new Set(restoredBulkSurveyBindingWorkflow?.roomReferences ?? []),
  );
  const [bindingSurveyVersion, setBindingSurveyVersion] = useState(
    restoredBulkSurveyBindingWorkflow?.surveyVersionReference ?? requestedSurveyVersion ?? '',
  );
  const [bindingPreview, setBindingPreview] = useState<BulkRoomSurveyBindingPreview | undefined>(
    restoredBulkSurveyBindingWorkflow?.preview,
  );
  const [bindingError, setBindingError] = useState<unknown>();
  const [form, setForm] = useState({
    active: true,
    code: '',
    displayCode: '',
    nameAr: '',
    nameEn: '',
    nameTr: '',
    parentReference: '',
    type: 'HOSPITAL' as PhysicalType,
  });
  const treeRef = useRef<HTMLDivElement>(null);
  const byRef = useMemo(() => new Map(items.map((item) => [item.reference, item])), [items]);
  const selected = selectedRef === undefined ? undefined : byRef.get(selectedRef);
  const physical = useMemo(
    () => items.filter((item) => physicalTypes.includes(item.type as PhysicalType)),
    [items],
  );
  const children = useMemo(() => {
    const map = new Map<string | undefined, GovernedDistributionContextContract[]>();
    for (const item of physical)
      map.set(item.parentReference, [...(map.get(item.parentReference) ?? []), item]);
    for (const group of map.values())
      group.sort((a, b) => itemLabel(a).localeCompare(itemLabel(b), locale));
    return map;
  }, [locale, physical]);
  const load = useCallback(() => {
    setState('loading');
    void api
      .organizationContexts(locale)
      .then((value) => {
        setItems(value);
        const roots = value.filter((item) => item.type === 'HOSPITAL');
        setExpanded((current) =>
          current.size === 0 ? new Set(roots.map((item) => item.reference)) : current,
        );
        setSelectedRef((current) => current ?? roots[0]?.reference);
        setState('ready');
      })
      .catch(() => {
        setState('error');
      });
  }, [api, locale]);
  useEffect(() => {
    queueMicrotask(load);
  }, [load]);
  useEffect(() => {
    if (typeof api.surveys !== 'function') return;
    void api
      .surveys('?status=ACTIVE&limit=50')
      .then((page) => {
        setPublishedSurveys(
          page.items.filter(
            (survey) =>
              survey.machineCode.startsWith('room_experience_') &&
              survey.latestPublishedVersionReference !== undefined,
          ),
        );
      })
      .catch(() => {
        setPublishedSurveys([]);
      });
  }, [api]);
  useEffect(() => {
    if (selected?.type === 'ROOM') {
      void api
        .currentRoomOwner(selected.reference, locale)
        .then(setOwner)
        .catch(() => {
          setOwner(null);
        });
    }
  }, [api, locale, selected?.reference, selected?.type]);
  const visible = useMemo(() => {
    const result: GovernedDistributionContextContract[] = [];
    const visit = (parent?: string): void => {
      for (const item of children.get(parent) ?? []) {
        result.push(item);
        if (expanded.has(item.reference)) visit(item.reference);
      }
    };
    visit();
    return result;
  }, [children, expanded]);
  const select = (item: GovernedDistributionContextContract): void => {
    setSelectedRef(item.reference);
    setMode('detail');
    setNotice(undefined);
    setOwner(undefined);
  };
  const onTreeKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    const index = visible.findIndex((item) => item.reference === selectedRef);
    const current = visible[index];
    if (!current) return;
    let target: GovernedDistributionContextContract | undefined;
    if (event.key === 'ArrowDown') target = visible[index + 1];
    if (event.key === 'ArrowUp') target = visible[index - 1];
    if (event.key === 'ArrowRight') {
      if ((children.get(current.reference)?.length ?? 0) > 0 && !expanded.has(current.reference))
        setExpanded(new Set([...expanded, current.reference]));
      else target = children.get(current.reference)?.[0];
    }
    if (event.key === 'ArrowLeft') {
      if (expanded.has(current.reference)) {
        const next = new Set(expanded);
        next.delete(current.reference);
        setExpanded(next);
      } else if (current.parentReference) target = byRef.get(current.parentReference);
    }
    if (target) select(target);
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      const ref = target?.reference ?? current.reference;
      queueMicrotask(() =>
        treeRef.current?.querySelector<HTMLElement>(`[data-reference="${ref}"]`)?.focus(),
      );
    }
  };
  const startForm = (nextMode: 'create' | 'edit', type?: PhysicalType): void => {
    if (nextMode === 'create' && type)
      setForm({
        active: true,
        code: '',
        displayCode: '',
        nameAr: '',
        nameEn: '',
        nameTr: '',
        parentReference: selected?.reference ?? '',
        type,
      });
    else if (selected)
      setForm({
        active: selected.active,
        code: selected.code,
        displayCode: selected.displayCode ?? '',
        nameAr: selected.nameAr,
        nameEn: selected.nameEn,
        nameTr: selected.nameTr,
        parentReference: selected.parentReference ?? '',
        type: selected.type as PhysicalType,
      });
    setNotice(undefined);
    setMode(nextMode);
  };
  const payload = (active: boolean, item = form): Record<string, unknown> => ({
    active,
    code: item.code,
    ...(item.displayCode ? { displayCode: item.displayCode } : {}),
    ...(mode === 'edit' ? { expectedVersion: selected?.version } : {}),
    nameAr: item.nameAr,
    nameEn: item.nameEn,
    nameTr: item.nameTr,
    ...(item.parentReference ? { parentReference: item.parentReference } : {}),
    type: item.type,
  });
  const mutate = (active = form.active): void => {
    void api
      .saveOrganizationContext(payload(active), mode === 'edit' ? selected?.reference : undefined)
      .then(() => {
        setMode('detail');
        load();
      })
      .catch((error: unknown) => {
        setNotice(safeError(error, locale, messages.error));
      });
  };
  const lifecycle = (active: boolean): void => {
    if (!selected) return;
    const item = {
      active: selected.active,
      code: selected.code,
      displayCode: selected.displayCode ?? '',
      nameAr: selected.nameAr,
      nameEn: selected.nameEn,
      nameTr: selected.nameTr,
      parentReference: selected.parentReference ?? '',
      type: selected.type as PhysicalType,
    };
    void api
      .saveOrganizationContext(
        { ...payload(active, item), expectedVersion: selected.version },
        selected.reference,
      )
      .then(load)
      .catch((error: unknown) => {
        setNotice(safeError(error, locale, messages.error));
      });
  };
  const renderTree = (parent?: string, level = 1): ReactElement[] =>
    (children.get(parent) ?? []).map((item) => {
      const hasChildren = (children.get(item.reference)?.length ?? 0) > 0;
      const open = expanded.has(item.reference);
      return (
        <li key={item.reference} role="none">
          <div
            className="context-tree-row"
            style={{ paddingInlineStart: `${String((level - 1) * 1.1)}rem` }}
          >
            {hasChildren ? (
              <button
                aria-expanded={open}
                aria-label={itemLabel(item)}
                className="tree-disclosure"
                onClick={() => {
                  const next = new Set(expanded);
                  if (open) next.delete(item.reference);
                  else next.add(item.reference);
                  setExpanded(next);
                }}
                tabIndex={-1}
                type="button"
              >
                {open ? '−' : '+'}
              </button>
            ) : (
              <span className="tree-spacer" />
            )}
            <button
              aria-current={selectedRef === item.reference ? 'true' : undefined}
              aria-selected={selectedRef === item.reference}
              className="context-tree-node"
              data-reference={item.reference}
              onClick={() => {
                select(item);
              }}
              role="treeitem"
              tabIndex={selectedRef === item.reference ? 0 : -1}
              type="button"
            >
              <span>
                <strong>{itemLabel(item)}</strong>
                <small>{labels[locale][item.type]}</small>
              </span>
              <span className={item.active ? 'status-pill' : 'status-pill status-archived'}>
                {item.active ? t.active : t.inactive}
              </span>
            </button>
          </div>
          {hasChildren && open ? (
            <ul role="group">{renderTree(item.reference, level + 1)}</ul>
          ) : null}
        </li>
      );
    });
  const validParents = items.filter(
    (item) =>
      item.active &&
      parentTypes[form.type]?.includes(item.type as PhysicalType) &&
      item.reference !== selected?.reference,
  );
  const ownerOptions = items.filter(
    (item) =>
      item.active &&
      ['DEPARTMENT', 'CLINIC', 'UNIT'].includes(item.type) &&
      `${item.label} ${item.code} ${item.type}`
        .toLocaleLowerCase(locale)
        .includes(ownerQuery.toLocaleLowerCase(locale)),
  );
  const newPath = form.parentReference
    ? `${byRef.get(form.parentReference)?.path ?? '—'} / ${form.displayCode || form.nameEn || form.code}`
    : '—';
  return (
    <div className="context-admin">
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / {t.title}</p>
          <h1>{t.title}</h1>
          <p>
            {t.physical} ≠ {t.owner}
          </p>
        </div>
      </div>
      <div className={`context-workspace${selected ? ' has-selection' : ''}`}>
        <Surface className="context-hierarchy-pane">
          <h2>{t.physical}</h2>
          {state === 'loading' ? (
            <LoadingIndicator label={t.loading} />
          ) : state === 'error' ? (
            <p role="alert">{messages.error}</p>
          ) : physical.length === 0 ? (
            <div className="context-empty-state">
              <p>{t.emptyHospital}</p>
              <Button
                onClick={() => {
                  startForm('create', 'HOSPITAL');
                }}
              >
                {t.addHospital}
              </Button>
            </div>
          ) : (
            <div onKeyDown={onTreeKey} ref={treeRef}>
              <ul className="context-tree" role="tree">
                {renderTree()}
              </ul>
            </div>
          )}
        </Surface>
        <Surface className="context-detail-pane">
          <button
            className="context-mobile-back"
            onClick={() => {
              setSelectedRef(undefined);
            }}
            type="button"
          >
            ← {t.back}
          </button>
          {mode === 'create' || (mode === 'edit' && selected) ? (
            <>
              <h2>
                {mode === 'create'
                  ? `${t.add} ${labels[locale][form.type]}`
                  : `${t.edit}: ${selected ? itemLabel(selected) : ''}`}
              </h2>
              <form
                className="editor-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  mutate();
                }}
              >
                <label>
                  {t.type}
                  <input disabled value={labels[locale][form.type]} />
                </label>
                <label>
                  {t.machine}
                  <input
                    disabled={mode === 'edit'}
                    pattern="[a-z][a-z0-9_]{2,79}"
                    required
                    value={form.code}
                    onChange={(event) => {
                      setForm({ ...form, code: event.target.value });
                    }}
                  />
                  <small>{t.machineHelp}</small>
                </label>
                <label>
                  {t.display}
                  <input
                    maxLength={80}
                    value={form.displayCode}
                    onChange={(event) => {
                      setForm({ ...form, displayCode: event.target.value });
                    }}
                  />
                </label>
                {form.type === 'HOSPITAL' ? null : (
                  <label>
                    {t.parent}
                    {mode === 'create' ? (
                      <input disabled value={byRef.get(form.parentReference)?.path ?? ''} />
                    ) : (
                      <select
                        required
                        value={form.parentReference}
                        onChange={(event) => {
                          setForm({ ...form, parentReference: event.target.value });
                        }}
                      >
                        <option value="">—</option>
                        {validParents.map((item) => (
                          <option key={item.reference} value={item.reference}>
                            {item.path}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                )}
                {mode === 'edit' &&
                selected &&
                selected.parentReference !== form.parentReference ? (
                  <div className="reparent-preview">
                    <p>
                      <strong>{t.oldPath}</strong>
                      <br />
                      {selected.path}
                    </p>
                    <p>
                      <strong>{t.newPath}</strong>
                      <br />
                      {newPath}
                    </p>
                  </div>
                ) : null}
                <label>
                  {t.trName}
                  <input
                    required
                    value={form.nameTr}
                    onChange={(event) => {
                      setForm({ ...form, nameTr: event.target.value });
                    }}
                  />
                </label>
                <label>
                  {t.arName}
                  <input
                    dir="rtl"
                    required
                    value={form.nameAr}
                    onChange={(event) => {
                      setForm({ ...form, nameAr: event.target.value });
                    }}
                  />
                </label>
                <label>
                  {t.enName}
                  <input
                    required
                    value={form.nameEn}
                    onChange={(event) => {
                      setForm({ ...form, nameEn: event.target.value });
                    }}
                  />
                </label>
                {notice ? (
                  <p className="error-banner" role="alert">
                    {notice}
                  </p>
                ) : null}
                <div className="context-actions">
                  <Button type="submit">{mode === 'create' ? t.create : t.save}</Button>
                  <Button
                    className="secondary-button"
                    onClick={() => {
                      setMode('detail');
                    }}
                  >
                    {t.cancel}
                  </Button>
                </div>
              </form>
            </>
          ) : !selected ? (
            <p>{t.choose}</p>
          ) : mode === 'owner' ? (
            <>
              <h2>{t.selectOwner}</h2>
              <label className="owner-search">
                {t.searchOwner}
                <input
                  type="search"
                  value={ownerQuery}
                  onChange={(event) => {
                    setOwnerQuery(event.target.value);
                  }}
                />
              </label>
              <div className="owner-options">
                {ownerOptions.map((item) => (
                  <button
                    aria-pressed={ownerRef === item.reference}
                    key={item.reference}
                    onClick={() => {
                      setOwnerRef(item.reference);
                    }}
                    type="button"
                  >
                    <strong>{item.label}</strong>
                    <span>
                      {labels[locale][item.type]} · {item.code}
                    </span>
                  </button>
                ))}
              </div>
              <label className="owner-search">
                {t.reason}
                <input
                  maxLength={200}
                  required
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                  }}
                />
              </label>
              {notice ? (
                <p className="error-banner" role="alert">
                  {notice}
                </p>
              ) : null}
              <div className="context-actions">
                <Button
                  disabled={!ownerRef}
                  onClick={() => {
                    void api
                      .assignRoomOwner(selected.reference, {
                        effectiveFrom: new Date().toISOString(),
                        expectedVersion: selected.version,
                        ownerReference: ownerRef,
                        reason,
                      })
                      .then(load)
                      .catch((error: unknown) => {
                        setNotice(safeError(error, locale, messages.error));
                      });
                  }}
                >
                  {t.changeOwner}
                </Button>
                <Button
                  className="secondary-button"
                  onClick={() => {
                    setMode('detail');
                  }}
                >
                  {t.cancel}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="context-detail-heading">
                <div>
                  <p className="experience-kicker">{labels[locale][selected.type]}</p>
                  <h2>{itemLabel(selected)}</h2>
                </div>
                <span className={selected.active ? 'status-pill' : 'status-pill status-archived'}>
                  {selected.active ? t.active : t.inactive}
                </span>
              </div>
              <dl className="context-facts">
                <div>
                  <dt>{t.display}</dt>
                  <dd>{selected.displayCode ?? '—'}</dd>
                </div>
                <div>
                  <dt>{t.machine}</dt>
                  <dd>
                    <code>{selected.code}</code>
                    <small>{t.machineHelp}</small>
                  </dd>
                </div>
                <div>
                  <dt>{t.type}</dt>
                  <dd>{labels[locale][selected.type]}</dd>
                </div>
                <div>
                  <dt>{t.version}</dt>
                  <dd>{selected.version}</dd>
                </div>
              </dl>
              <section className="context-section">
                <h3>{t.path}</h3>
                <p className="physical-path">{selected.path.split(' / ').join(' → ')}</p>
                {selected.legacyHierarchy ? (
                  <span className="status-pill status-archived">{labels[locale].LOCATION}</span>
                ) : null}
              </section>
              {selected.type === 'ROOM' ? (
                <>
                  <section className="context-section">
                    <h3>{t.owner}</h3>
                    {owner === undefined ? (
                      <LoadingIndicator label={messages.loading} />
                    ) : owner === null ? (
                      <p>{t.noOwner}</p>
                    ) : (
                      <dl className="context-facts">
                        <div>
                          <dt>{t.owner}</dt>
                          <dd>{owner.owner.label}</dd>
                        </div>
                        <div>
                          <dt>{t.ownerType}</dt>
                          <dd>{labels[locale][owner.owner.type]}</dd>
                        </div>
                      </dl>
                    )}
                    <div className="context-actions">
                      <Button
                        onClick={() => {
                          setOwnerRef('');
                          setOwnerQuery('');
                          setMode('owner');
                        }}
                      >
                        {t.changeOwner}
                      </Button>
                      {owner == null ? null : (
                        <Button
                          className="danger-button"
                          onClick={() => {
                            void api
                              .endRoomOwner(selected.reference, {
                                effectiveTo: new Date().toISOString(),
                                expectedVersion: selected.version,
                                reason,
                              })
                              .then(load)
                              .catch((error: unknown) => {
                                setNotice(safeError(error, locale, messages.error));
                              });
                          }}
                        >
                          {t.endOwner}
                        </Button>
                      )}
                    </div>
                  </section>
                  <section className="context-section">
                    <h3>{t.qr}</h3>
                    <span className="status-pill">
                      {selected.qrStatus ? `${selected.qrStatus} QR` : t.noQr}
                    </span>
                    {selected.qrSourceReference ? (
                      <a
                        className="button-link"
                        href={`/${locale}/staff/qr-sources/${selected.qrSourceReference}`}
                      >
                        {t.openQr}
                      </a>
                    ) : null}
                  </section>
                </>
              ) : null}
              {selected.type === 'FLOOR' ? (
                <section
                  className="context-section bulk-provisioning"
                  aria-labelledby="bulk-room-heading"
                >
                  <h3 id="bulk-room-heading">{t.bulkRooms}</h3>
                  <label>
                    {t.roomsInput}
                    <textarea
                      rows={6}
                      value={bulkCodes}
                      onChange={(event) => {
                        setBulkCodes(event.target.value);
                        setBulkPreview(undefined);
                      }}
                    />
                  </label>
                  <div className="context-actions">
                    <Button
                      onClick={() => {
                        void api
                          .bulkRooms(
                            {
                              displayCodes: bulkCodes.split(/\r?\n/u),
                              expectedFloorVersion: selected.version,
                              floorReference: selected.reference,
                            },
                            true,
                          )
                          .then((value) => {
                            setBulkPreview(value);
                          })
                          .catch(() => {
                            setNotice(messages.error);
                          });
                      }}
                    >
                      {t.preview}
                    </Button>
                    <Button
                      disabled={bulkPreview === undefined}
                      onClick={() => {
                        if (window.confirm(t.confirmCreate))
                          void api
                            .bulkRooms(
                              {
                                displayCodes: bulkCodes.split(/\r?\n/u),
                                expectedFloorVersion: selected.version,
                                floorReference: selected.reference,
                              },
                              false,
                            )
                            .then(() => {
                              setBulkCodes('');
                              setBulkPreview(undefined);
                              load();
                            })
                            .catch(() => {
                              setNotice(messages.error);
                            });
                      }}
                    >
                      {t.confirmCreate}
                    </Button>
                  </div>
                  {bulkPreview === undefined ? null : (
                    <pre className="bulk-preview" aria-live="polite">
                      {JSON.stringify(bulkPreview, null, 2)}
                    </pre>
                  )}
                  <h3>{t.provisionQr}</h3>
                  <div className="bulk-room-selection">
                    {items
                      .filter(
                        (item) =>
                          item.type === 'ROOM' && item.parentReference === selected.reference,
                      )
                      .map((room) => (
                        <label key={room.reference}>
                          <input
                            type="checkbox"
                            checked={selectedRooms.has(room.reference)}
                            onChange={(event) => {
                              const next = new Set(selectedRooms);
                              if (event.target.checked) next.add(room.reference);
                              else next.delete(room.reference);
                              setSelectedRooms(next);
                              setQrPreview(undefined);
                            }}
                          />
                          {itemLabel(room)} — {room.qrStatus ?? t.noQr}
                        </label>
                      ))}
                  </div>
                  <label>
                    {t.surveyOptional}
                    <input
                      value={surveyVersionReference}
                      onChange={(event) => {
                        setSurveyVersionReference(event.target.value);
                        setQrPreview(undefined);
                      }}
                    />
                  </label>
                  <div className="context-actions">
                    <Button
                      onClick={() => {
                        setSelectedRooms(
                          new Set(
                            items
                              .filter(
                                (item) =>
                                  item.type === 'ROOM' &&
                                  item.parentReference === selected.reference &&
                                  item.active &&
                                  item.qrStatus === undefined,
                              )
                              .map((item) => item.reference),
                          ),
                        );
                      }}
                    >
                      {t.selectEligible}
                    </Button>
                    <Button
                      disabled={selectedRooms.size === 0}
                      onClick={() => {
                        void api
                          .bulkRoomQr(
                            {
                              roomReferences: [...selectedRooms],
                              ...(surveyVersionReference.trim() === ''
                                ? {}
                                : { surveyVersionReference: surveyVersionReference.trim() }),
                            },
                            true,
                          )
                          .then((value) => {
                            setQrError(undefined);
                            setQrPreview(value);
                          })
                          .catch(() => {
                            setNotice(messages.error);
                          });
                      }}
                    >
                      {t.preview}
                    </Button>
                    <Button
                      disabled={qrPreview === undefined}
                      onClick={() => {
                        if (window.confirm(t.provisionQr)) {
                          setQrError(undefined);
                          void api
                            .bulkRoomQr(
                              {
                                roomReferences: [...selectedRooms],
                                ...(surveyVersionReference.trim() === ''
                                  ? {}
                                  : { surveyVersionReference: surveyVersionReference.trim() }),
                              },
                              false,
                            )
                            .then(() => {
                              window.sessionStorage.removeItem(bulkQrWorkflowStorageKey);
                              setSelectedRooms(new Set());
                              setQrPreview(undefined);
                              load();
                            })
                            .catch((error: unknown) => {
                              if (error instanceof SurveyApiError && error.kind === 'step-up') {
                                window.sessionStorage.setItem(
                                  bulkQrWorkflowStorageKey,
                                  JSON.stringify({
                                    floorReference: selected.reference,
                                    preview: qrPreview,
                                    roomReferences: [...selectedRooms],
                                    surveyVersionReference,
                                  } satisfies StoredBulkQrWorkflow),
                                );
                                setQrError(error);
                              } else if (
                                error instanceof SurveyApiError &&
                                error.kind === 'room-qr-exists'
                              ) {
                                setNotice(t.duplicateQr);
                              } else {
                                setNotice(messages.error);
                              }
                            });
                        }
                      }}
                    >
                      {t.provisionQr}
                    </Button>
                  </div>
                  {qrPreview === undefined ? null : (
                    <pre className="bulk-preview" aria-live="polite">
                      {JSON.stringify(qrPreview, null, 2)}
                    </pre>
                  )}
                  {stepUpComplete ? (
                    <p className="admin-status" role="status">
                      {t.stepUpComplete}
                    </p>
                  ) : null}
                  {qrError instanceof SurveyApiError && qrError.kind === 'step-up' ? (
                    <ProtectedMutationStepUpPanel
                      errorLabel={messages.error}
                      locale={locale}
                      returnPath={`/${locale}/staff/qr-sources/organization`}
                    />
                  ) : null}
                  <section className="context-section" aria-labelledby="room-survey-heading">
                    <h3 id="room-survey-heading">{t.roomSurvey}</h3>
                    <p>{t.workflow}</p>
                    <h4>{t.createOrSelect}</h4>
                    <div className="button-row">
                      <a
                        className="primary-link"
                        href={`/${locale}/staff/surveys/new?roomExperience=1&returnTo=${encodeURIComponent(`/${locale}/staff/qr-sources/organization?floorReference=${selected.reference}`)}`}
                      >
                        {t.createRoomSurvey}
                      </a>
                      <a className="secondary-link" href={`/${locale}/staff/surveys/rooms`}>
                        {t.manageRoomSurveys}
                      </a>
                    </div>
                  </section>
                  <h3>{t.bindSurvey}</h3>
                  <div className="bulk-room-selection">
                    {items
                      .filter(
                        (item) =>
                          item.type === 'ROOM' && item.parentReference === selected.reference,
                      )
                      .map((room) => (
                        <label key={`binding-${room.reference}`}>
                          <input
                            aria-label={t.bindSurvey}
                            type="checkbox"
                            checked={bindingRooms.has(room.reference)}
                            disabled={
                              !room.active ||
                              (room.qrStatus !== 'ACTIVE' && room.qrStatus !== 'SUSPENDED')
                            }
                            onChange={(event) => {
                              const next = new Set(bindingRooms);
                              if (event.target.checked) next.add(room.reference);
                              else next.delete(room.reference);
                              setBindingRooms(next);
                              setBindingPreview(undefined);
                            }}
                          />
                          <span aria-hidden="true">
                            {itemLabel(room)} — {room.qrStatus ?? t.noQr}
                          </span>
                        </label>
                      ))}
                  </div>
                  <label>
                    {t.publishedSurvey}
                    <select
                      value={bindingSurveyVersion}
                      onChange={(event) => {
                        setBindingSurveyVersion(event.target.value);
                        setBindingPreview(undefined);
                      }}
                    >
                      <option value="">—</option>
                      {publishedSurveys.map((survey) => (
                        <option
                          key={survey.reference}
                          value={survey.latestPublishedVersionReference}
                        >
                          {survey.machineCode}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="context-actions">
                    <Button
                      aria-label={`${t.preview} — ${t.bindSurvey}`}
                      disabled={bindingRooms.size === 0 || bindingSurveyVersion === ''}
                      onClick={() => {
                        void api
                          .bulkRoomSurveyBinding(
                            {
                              confirmReplacements: false,
                              roomReferences: [...bindingRooms],
                              surveyVersionReference: bindingSurveyVersion,
                            },
                            true,
                          )
                          .then((value) => {
                            setBindingError(undefined);
                            setBindingPreview(value as BulkRoomSurveyBindingPreview);
                          })
                          .catch(() => {
                            setNotice(messages.error);
                          });
                      }}
                    >
                      {t.preview}
                    </Button>
                    <Button
                      disabled={bindingPreview?.survey !== 'AVAILABLE'}
                      onClick={() => {
                        if (bindingPreview === undefined) return;
                        const replacing = bindingPreview.rows.some(
                          (row) => row.state === 'WILL_REPLACE',
                        );
                        if (replacing && !window.confirm(t.confirmReplacement)) return;
                        setBindingError(undefined);
                        void api
                          .bulkRoomSurveyBinding(
                            {
                              confirmReplacements: replacing,
                              roomReferences: [...bindingRooms],
                              surveyVersionReference: bindingSurveyVersion,
                            },
                            false,
                          )
                          .then(() => {
                            window.sessionStorage.removeItem(bulkSurveyBindingWorkflowStorageKey);
                            setBindingRooms(new Set());
                            setBindingPreview(undefined);
                            load();
                          })
                          .catch((error: unknown) => {
                            if (error instanceof SurveyApiError && error.kind === 'step-up') {
                              window.sessionStorage.setItem(
                                bulkSurveyBindingWorkflowStorageKey,
                                JSON.stringify({
                                  floorReference: selected.reference,
                                  preview: bindingPreview,
                                  roomReferences: [...bindingRooms],
                                  surveyVersionReference: bindingSurveyVersion,
                                } satisfies StoredBulkSurveyBindingWorkflow),
                              );
                              setBindingError(error);
                            } else setNotice(messages.error);
                          });
                      }}
                    >
                      {t.bindSelected}
                    </Button>
                  </div>
                  {bindingPreview === undefined ? null : (
                    <ul className="bulk-preview" aria-live="polite">
                      {bindingPreview.rows.map((row) => (
                        <li key={row.roomReference}>
                          {row.roomLabel} —{' '}
                          {row.state === 'ALREADY_BOUND'
                            ? t.alreadyBound
                            : row.state === 'WILL_REPLACE'
                              ? t.willReplace
                              : row.state}
                          {row.qrSourceReference === undefined ? null : (
                            <a href={`/${locale}/staff/qr-sources/${row.qrSourceReference}`}>
                              {t.openQr}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {bindingError instanceof SurveyApiError && bindingError.kind === 'step-up' ? (
                    <ProtectedMutationStepUpPanel
                      errorLabel={messages.error}
                      locale={locale}
                      returnPath={`/${locale}/staff/qr-sources/organization`}
                    />
                  ) : null}
                </section>
              ) : null}
              {notice ? (
                <p className="error-banner" role="alert">
                  {notice}
                </p>
              ) : null}
              <div className="context-actions">
                <Button
                  onClick={() => {
                    startForm('edit');
                  }}
                >
                  {t.edit}
                </Button>
                {selected.active ? (
                  <Button
                    className="danger-button"
                    onClick={() => {
                      if (window.confirm(t.confirm)) lifecycle(false);
                    }}
                  >
                    {t.deactivate}
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      lifecycle(true);
                    }}
                  >
                    {t.reactivate}
                  </Button>
                )}
              </div>
              {childTypes[selected.type as PhysicalType].length ? (
                <div className="context-create-actions">
                  <h3>{t.add}</h3>
                  {selected.type === 'HOSPITAL' &&
                  (children.get(selected.reference)?.length ?? 0) === 0 ? (
                    <p>{t.emptyBuildings}</p>
                  ) : null}
                  {childTypes[selected.type as PhysicalType].map((type) => (
                    <Button
                      key={type}
                      onClick={() => {
                        startForm('create', type);
                      }}
                    >
                      {t.add} {labels[locale][type]}
                    </Button>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </Surface>
      </div>
    </div>
  );
};
