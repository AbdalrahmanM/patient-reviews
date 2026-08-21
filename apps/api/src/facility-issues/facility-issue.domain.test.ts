import { describe, expect, it } from 'vitest';

import {
  allowedFacilityIssueTransitions,
  normalizePlainText,
  subcategoriesByCategory,
} from './facility-issue.domain';

describe('FacilityIssue domain policy', () => {
  it('keeps a small non-clinical taxonomy with category-specific subtypes', () => {
    expect(subcategoriesByCategory.BATHROOM).toContain('WATER_LEAK');
    expect(subcategoriesByCategory.AIR_CONDITIONING).toContain('NOT_WORKING');
    expect(subcategoriesByCategory.CLEANING).toContain('ROOM_CLEANING');
    expect(Object.keys(subcategoriesByCategory).join(' ')).not.toMatch(
      /pain|bleeding|nurse|doctor|medication|emergency/iu,
    );
  });

  it('allows only the documented forward operational transitions', () => {
    expect(allowedFacilityIssueTransitions.NEW).toEqual(['ACKNOWLEDGED', 'CANCELLED', 'DUPLICATE']);
    expect(allowedFacilityIssueTransitions.IN_PROGRESS).toEqual(['RESOLVED', 'CANCELLED']);
    expect(allowedFacilityIssueTransitions.RESOLVED).toEqual(['CLOSED']);
    expect(allowedFacilityIssueTransitions.CLOSED).toEqual([]);
  });

  it('trims descriptions and normalizes empty input without interpreting HTML', () => {
    expect(normalizePlainText('  leaking under sink  ')).toBe('leaking under sink');
    expect(normalizePlainText('   ')).toBeUndefined();
    expect(normalizePlainText('<script>alert(1)</script>')).toBe('<script>alert(1)</script>');
  });
});
