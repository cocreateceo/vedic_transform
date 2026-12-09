// Completion and certificate rules for one 48-day cycle. One definition for
// the Lambdas (which decide) and the app (which only displays the decision).
//
// A certificate certifies practice, not elapsed time: before this rule the
// Reports page unlocked "Print Certificate" on calendar day 48 for anyone,
// including a member who never checked in once.

import { DAY_MS, TOTAL_JOURNEY_DAYS, journeyDayFor } from "./journey-day";

/** Practice on at least three days in four (36 of 48) earns the certificate. */
export const CERTIFICATE_MIN_PRACTICE_DAYS = 36;

export type CertificateState =
  | { status: "in-progress"; daysLeft: number }
  | { status: "eligible" }
  | { status: "not-earned"; practicedDays: number; needed: number };

export interface CycleSummary {
  /** Uncapped 1-based day; 49+ means the cycle has ended. */
  cycleDay: number;
  /** Distinct days 1..48 with at least one check-in. */
  practicedDays: number;
  /** `YYYY-MM-DD` of day 48. */
  lastDay: string;
  finished: boolean;
  certificate: CertificateState;
}

export function summarizeCycle(
  startDate: string,
  checkinDates: readonly string[],
  now: Date,
): CycleSummary {
  const startMs = Date.parse(startDate);
  const firstKey = new Date(startMs).toISOString().slice(0, 10);
  const lastDay = new Date(startMs + (TOTAL_JOURNEY_DAYS - 1) * DAY_MS)
    .toISOString()
    .slice(0, 10);
  const practiced = new Set(
    checkinDates.filter((d) => d && d >= firstKey && d <= lastDay),
  );
  const cycleDay = journeyDayFor(startDate, now);
  const practicedDays = practiced.size;

  let certificate: CertificateState;
  if (cycleDay < TOTAL_JOURNEY_DAYS) {
    certificate = { status: "in-progress", daysLeft: TOTAL_JOURNEY_DAYS - cycleDay + 1 };
  } else if (practicedDays >= CERTIFICATE_MIN_PRACTICE_DAYS) {
    certificate = { status: "eligible" };
  } else {
    certificate = {
      status: "not-earned",
      practicedDays,
      needed: CERTIFICATE_MIN_PRACTICE_DAYS,
    };
  }

  return {
    cycleDay,
    practicedDays,
    lastDay,
    finished: cycleDay > TOTAL_JOURNEY_DAYS,
    certificate,
  };
}

/** A new cycle may start when there is none, or the current one has ended. */
export function canStartNewCycle(
  active: { startDate: string } | null | undefined,
  now: Date,
): boolean {
  if (!active) return true;
  return journeyDayFor(active.startDate, now) > TOTAL_JOURNEY_DAYS;
}
