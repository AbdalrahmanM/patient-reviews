import type { CasePriority, CaseStatus } from '@medar/types';

export const LOW_RATING_THRESHOLD = 3;
export const BUSINESS_TIME_ZONE = 'Europe/Istanbul';

const transitions: Readonly<Record<CaseStatus, readonly CaseStatus[]>> = {
  NEW: ['IN_REVIEW'],
  IN_REVIEW: ['CONTACT_PENDING', 'RESOLVED'],
  CONTACT_PENDING: ['CONTACTED'],
  CONTACTED: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_REVIEW'],
  CLOSED: ['REOPENED'],
  REOPENED: ['IN_REVIEW'],
};

export const priorityForRatings = (ratings: readonly number[]): CasePriority | undefined => {
  const triggering = ratings.filter((rating) => rating <= LOW_RATING_THRESHOLD);
  if (triggering.length === 0) return undefined;
  const minimum = Math.min(...triggering);
  if (minimum < 1) throw new Error('UNSUPPORTED_RATING');
  return minimum === 1 ? 'CRITICAL' : minimum === 2 ? 'HIGH' : 'MEDIUM';
};

export const canTransition = (from: CaseStatus, to: CaseStatus): boolean =>
  transitions[from].some((candidate) => candidate === to);

export const validateTransitionEvidence = (
  from: CaseStatus,
  to: CaseStatus,
  reason?: string,
): boolean => {
  if (!canTransition(from, to)) return false;
  if ((to === 'CLOSED' || to === 'REOPENED') && (reason?.trim().length ?? 0) === 0) return false;
  return true;
};

const parts = (instant: Date): Record<string, number> =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      minute: '2-digit',
      month: '2-digit',
      second: '2-digit',
      timeZone: BUSINESS_TIME_ZONE,
      year: 'numeric',
    })
      .formatToParts(instant)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );

const zonedInstant = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date => {
  let candidate = Date.UTC(year, month - 1, day, hour, minute);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const actual = parts(new Date(candidate));
    const represented = Date.UTC(
      actual['year'] ?? year,
      (actual['month'] ?? month) - 1,
      actual['day'] ?? day,
      (actual['hour'] ?? hour) % 24,
      actual['minute'] ?? minute,
    );
    const wanted = Date.UTC(year, month - 1, day, hour, minute);
    candidate += wanted - represented;
  }
  return new Date(candidate);
};

export const reportingDateForInstant = (instant: Date): string => {
  const value = parts(instant);
  return `${String(value['year']).padStart(4, '0')}-${String(value['month']).padStart(2, '0')}-${String(value['day']).padStart(2, '0')}`;
};

export const reportingDayBounds = (
  reportingDate: string,
): { readonly start: Date; readonly end: Date } => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reportingDate);
  if (match === null) throw new Error('INVALID_REPORTING_DATE');
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const start = zonedInstant(year, month, day, 0, 0);
  const nextUtc = new Date(Date.UTC(year, month - 1, day + 1));
  const endExclusive = zonedInstant(
    nextUtc.getUTCFullYear(),
    nextUtc.getUTCMonth() + 1,
    nextUtc.getUTCDate(),
    0,
    0,
  );
  return { start, end: new Date(endExclusive.getTime() - 1) };
};

export const dailyBatchEligibleAt = (reportingDate: string): Date => {
  const bounds = reportingDayBounds(reportingDate);
  return new Date(bounds.end.getTime() + 1 + 5 * 60_000);
};
