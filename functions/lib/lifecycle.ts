// Pure decision logic for the lifecycle-email cron: given a user's journey
// state and the set of lifecycle emails already sent to them, decide which
// single email (if any) should go out now. Kept free of AWS/DB imports so it
// is fully unit-testable.

export type LifecycleEmailKey =
  | "welcome"
  | "day3"
  | "day7"
  | "day14"
  | "day21"
  | "day30"
  | "completion"
  | "winback";

export interface LifecycleState {
  /** Whether the user has an active 48-day journey. */
  hasJourney: boolean;
  /** 1-based current journey day; 0 when there is no active journey. */
  journeyDay: number;
  /** Whole days since the user's last check-in; null if they never checked in. */
  daysSinceLastCheckin: number | null;
  /** Lifecycle keys already sent to this user (dedup). */
  alreadySent: ReadonlySet<string>;
}

/** Day → milestone email, ascending. */
const MILESTONES: ReadonlyArray<readonly [number, LifecycleEmailKey]> = [
  [1, "welcome"],
  [3, "day3"],
  [7, "day7"],
  [14, "day14"],
  [21, "day21"],
  [30, "day30"],
  [48, "completion"],
];

/** A lapse of this many days since the last check-in triggers win-back. */
export const WINBACK_DAYS = 3;

/**
 * A milestone email only goes out within this many days of reaching it. This
 * keeps the cron from mailing a backlog: someone on day 40 when email is
 * switched on gets nothing until day 48, not a "welcome" and four catch-ups.
 */
export const MILESTONE_WINDOW_DAYS: Readonly<Record<LifecycleEmailKey, number>> = {
  welcome: 1,
  day3: 2,
  day7: 2,
  day14: 2,
  day21: 2,
  day30: 2,
  completion: 7,
  winback: 0,
};

/**
 * Returns the one lifecycle email to send now, or null. `journeyDay` is the
 * uncapped cycle day (49+ once the 48 days are over).
 *
 * - Win-back takes priority (a lapsing member should be re-engaged, not
 *   congratulated), but only while the cycle is still running.
 * - Otherwise only the latest milestone reached is considered, and only inside
 *   its window, so lower milestones never trickle out one per hour.
 * - Each key is sent at most once; the caller records it in `alreadySent`.
 */
export function decideLifecycleEmail(
  s: LifecycleState,
): LifecycleEmailKey | null {
  if (!s.hasJourney || s.journeyDay < 1) return null;

  if (
    s.journeyDay <= 48 &&
    s.daysSinceLastCheckin !== null &&
    s.daysSinceLastCheckin >= WINBACK_DAYS &&
    !s.alreadySent.has("winback")
  ) {
    return "winback";
  }

  let latest: readonly [number, LifecycleEmailKey] | null = null;
  for (const m of MILESTONES) if (s.journeyDay >= m[0]) latest = m;
  if (!latest) return null;
  const [day, key] = latest;
  if (s.alreadySent.has(key)) return null;
  if (s.journeyDay - day > MILESTONE_WINDOW_DAYS[key]) return null;
  return key;
}
