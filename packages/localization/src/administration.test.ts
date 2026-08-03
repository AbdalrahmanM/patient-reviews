import { describe, expect, it } from 'vitest';

import { getAdministrationMessages } from './administration';

describe('administration localization', () => {
  it.each(['tr', 'ar', 'en'] as const)('has a complete deterministic %s dictionary', (locale) => {
    const values: readonly string[] = Object.values(getAdministrationMessages(locale));
    expect(values.length).toBeGreaterThan(70);
    expect(values.every((value) => value.trim().length > 0)).toBe(true);
  });

  it('preserves security machine codes while localizing explanations', () => {
    expect(getAdministrationMessages('ar').lastSuperAdmin).toContain('SUPER_ADMIN');
    expect(getAdministrationMessages('tr').doctorEligibilityExplanation).toContain(
      'doctor_response.read',
    );
  });
});
