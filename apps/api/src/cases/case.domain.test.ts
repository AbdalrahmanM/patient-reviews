import { describe, expect, it } from 'vitest';

import {
  canTransition,
  dailyBatchEligibleAt,
  priorityForRatings,
  reportingDateForInstant,
  reportingDayBounds,
  validateTransitionEvidence,
} from './case.domain';

describe('Phase 5B case governance', () => {
  it('uses the exact low-rating threshold and lowest-rating priority', () => {
    expect(priorityForRatings([4, 5])).toBeUndefined();
    expect(priorityForRatings([3])).toBe('MEDIUM');
    expect(priorityForRatings([3, 2])).toBe('HIGH');
    expect(priorityForRatings([3, 1, 2])).toBe('CRITICAL');
  });
  it('enforces only approved lifecycle edges and close/reopen evidence', () => {
    expect(canTransition('NEW', 'IN_REVIEW')).toBe(true);
    expect(canTransition('NEW', 'CLOSED')).toBe(false);
    expect(validateTransitionEvidence('RESOLVED', 'CLOSED')).toBe(false);
    expect(validateTransitionEvidence('RESOLVED', 'CLOSED', 'resolved safely')).toBe(true);
    expect(validateTransitionEvidence('CLOSED', 'REOPENED', 'new evidence')).toBe(true);
  });
  it('uses Europe/Istanbul calendar days and 00:05 next-day eligibility', () => {
    expect(reportingDateForInstant(new Date('2026-08-08T21:30:00.000Z'))).toBe('2026-08-09');
    const bounds = reportingDayBounds('2026-08-09');
    expect(bounds.start.toISOString()).toBe('2026-08-08T21:00:00.000Z');
    expect(bounds.end.toISOString()).toBe('2026-08-09T20:59:59.999Z');
    expect(dailyBatchEligibleAt('2026-08-09').toISOString()).toBe('2026-08-09T21:05:00.000Z');
  });
});
