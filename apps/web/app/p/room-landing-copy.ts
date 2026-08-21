import type { Locale } from '@medar/types';

export interface RoomLandingCopy {
  readonly building: string;
  readonly comingSoon: string;
  readonly emergency: string;
  readonly evaluate: string;
  readonly floor: string;
  readonly heading: string;
  readonly language: string;
  readonly report: string;
  readonly room: string;
  readonly surveyUnavailable: string;
  readonly unavailableBody: string;
  readonly unavailableHeading: string;
}

export const roomLandingCopy: Readonly<Record<Locale, RoomLandingCopy>> = {
  tr: {
    building: 'Bina',
    comingSoon: 'Yakında kullanıma açılacak',
    emergency:
      'Bu hizmet tıbbi acil durumlar veya acil klinik yardım için değildir. Acil tıbbi ihtiyaçlarınız için hemşire çağrı düğmesini kullanın veya hemen hastane personeline başvurun.',
    evaluate: 'Deneyiminizi değerlendirin',
    floor: 'Kat',
    heading: 'Size nasıl yardımcı olabiliriz?',
    language: 'Dil',
    report: 'Odadaki bir sorunu bildirin',
    room: 'Oda',
    surveyUnavailable: 'Değerlendirme şu anda kullanılamıyor',
    unavailableBody: 'Güncel QR kodunu tarayın veya hastane personelinden yardım isteyin.',
    unavailableHeading: 'Bu hizmet noktası kullanılamıyor',
  },
  ar: {
    building: 'المبنى',
    comingSoon: 'سيتوفر قريبًا',
    emergency:
      'هذه الخدمة ليست للطوارئ الطبية أو للمساعدة السريرية العاجلة. للحالات الطبية العاجلة، استخدم زر استدعاء الممرضة أو تواصل فورًا مع موظفي المستشفى.',
    evaluate: 'قيّم تجربتك',
    floor: 'الطابق',
    heading: 'كيف يمكننا مساعدتك؟',
    language: 'اللغة',
    report: 'أبلغ عن مشكلة في الغرفة',
    room: 'الغرفة',
    surveyUnavailable: 'التقييم غير متاح حاليًا',
    unavailableBody: 'امسح رمز QR الحالي أو اطلب المساعدة من موظفي المستشفى.',
    unavailableHeading: 'نقطة الخدمة هذه غير متاحة',
  },
  en: {
    building: 'Building',
    comingSoon: 'Coming soon',
    emergency:
      'This service is not for medical emergencies or urgent clinical assistance. For urgent medical needs, use the nurse call button or contact hospital staff immediately.',
    evaluate: 'Evaluate your experience',
    floor: 'Floor',
    heading: 'How can we help?',
    language: 'Language',
    report: 'Report a room problem',
    room: 'Room',
    surveyUnavailable: 'Evaluation is currently unavailable',
    unavailableBody: 'Scan the current QR code or ask hospital staff for assistance.',
    unavailableHeading: 'This service point is unavailable',
  },
};
