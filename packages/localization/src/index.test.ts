import { describe, expect, it } from 'vitest';

import {
  defaultLocale,
  getFoundationMessage,
  getStaffAuthenticationMessages,
  getStaffUiMessages,
  getTextDirection,
  isLocale,
  supportedLocales,
} from './index';

describe('localization foundation', () => {
  it('recognizes only supported locales', () => {
    expect(supportedLocales).toEqual(['tr', 'ar', 'en']);
    expect(defaultLocale).toBe('tr');
    expect(isLocale('ar')).toBe(true);
    expect(isLocale('de')).toBe(false);
  });

  it('provides complete localized staff-authentication content', () => {
    expect(getStaffAuthenticationMessages('tr').signInButton).toContain('Microsoft');
    expect(getStaffAuthenticationMessages('ar').accessPendingHeading).toBe('الوصول غير متاح');
    expect(getStaffAuthenticationMessages('en').signedOutHeading).toBe('Signed out');
    expect(getStaffAuthenticationMessages('en').stepUpRequiredHeading).toContain('verification');
    expect(getStaffAuthenticationMessages('tr').reauthenticationRequiredHeading).toContain(
      'oturum',
    );
    expect(getStaffAuthenticationMessages('ar').stepUpFailedHeading).toContain('التحقق');
  });

  it('maps Arabic to RTL and Turkish/English to LTR', () => {
    expect(getTextDirection('ar')).toBe('rtl');
    expect(getTextDirection('tr')).toBe('ltr');
    expect(getTextDirection('en')).toBe('ltr');
  });

  it('provides complete localized staff workspace navigation', () => {
    expect(getStaffUiMessages('en').evaluations).toBe('Evaluations');
    expect(getStaffUiMessages('tr').secureSession).toContain('Güvenli');
    expect(getStaffUiMessages('ar').identity).toContain('الهوية');
  });

  it('returns localized foundation content', () => {
    expect(getFoundationMessage('tr', 'foundationHeading')).toContain('Medar');
    expect(getFoundationMessage('ar', 'foundationStatus')).toContain('غير إنتاجية');
    expect(getFoundationMessage('en', 'loading')).toBe('Loading');
  });
});
