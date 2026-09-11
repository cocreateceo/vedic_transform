// Journey-day arithmetic. One definition for the app and the Lambdas.
//
// Day 1 is the start date. Days are UTC calendar boundaries, matching the
// `checkinDate` keys already stored in DailyCheckins. Local-timezone day
// boundaries are a known limitation, deliberately not fixed here.

export const TOTAL_JOURNEY_DAYS = 48;
export const DAY_MS = 86_400_000;

function startMs(startDate: string | Date | null | undefined): number | null {
  if (!startDate) return null;
  const ms =
    startDate instanceof Date ? startDate.getTime() : new Date(startDate).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Uncapped, 1-based journey day at `now`. Returns 0 when there is no valid
 * start date, when `now` is invalid, or when `now` is before the start.
 */
export function journeyDayFor(
  startDate: string | Date | null | undefined,
  now: Date,
): number {
  const s = startMs(startDate);
  const n = now.getTime();
  if (s === null || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor((n - s) / DAY_MS) + 1);
}

/** Journey day capped at 48, for display and phase lookups. */
export function displayJourneyDay(
  startDate: string | Date | null | undefined,
  now: Date,
): number {
  return Math.min(journeyDayFor(startDate, now), TOTAL_JOURNEY_DAYS);
}

/** UTC calendar key, `YYYY-MM-DD`, matching DailyCheckins.checkinDate. */
export function dateKeyFor(now: Date): string {
  return now.toISOString().slice(0, 10);
}
