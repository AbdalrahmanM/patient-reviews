import { describe, expect, it } from 'vitest';

import {
  defaultLocale,
  getFoundationMessage,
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

  it('maps Arabic to RTL and Turkish/English to LTR', () => {
    expect(getTextDirection('ar')).toBe('rtl');
    expect(getTextDirection('tr')).toBe('ltr');
    expect(getTextDirection('en')).toBe('ltr');
  });

  it('returns localized foundation content', () => {
    expect(getFoundationMessage('tr', 'foundationHeading')).toContain('Medar');
    expect(getFoundationMessage('ar', 'foundationStatus')).toContain('غير إنتاجية');
    expect(getFoundationMessage('en', 'loading')).toBe('Loading');
  });
});
