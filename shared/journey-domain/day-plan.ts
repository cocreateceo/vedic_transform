// The routine for one journey day, built from the proposed plan
// (plan-data.ts). Mirrors the prototype's dayPlan(): five regular slots
// (waking, morning, movement break, evening, bedtime); the day's focus
// lesson replaces the slot of the same kind, or is added as a "Daily focus"
// slot when the practice has no regular slot.

import { getActivity, type ActivityId, type DayWindow } from "./activities";
import { makeOccurrenceId } from "./occurrence";
import { TOTAL_JOURNEY_DAYS } from "./journey-day";
import {
  MOVEMENT_CHOICES,
  MOVEMENT_PURPOSE,
  PLAN_CUES,
  PLAN_DAYS,
  PLAN_LESSONS,
  PLAN_PRACTICE_ACTIVITY,
  PLAN_PRACTICE_TOKEN,
  PRACTICE_REASONS,
  YOGA_PURPOSE,
  type PlanPracticeId,
} from "./plan-data";

export interface DaySlot {
  /** Stable within a day: `${day}:${kind}`. */
  slotId: string;
  /** "Upon waking", "Morning", "Movement break", "Daily focus"... */
  label: string;
  practice: PlanPracticeId;
  /** The app's ?practice= token. */
  token: string;
  activityId: ActivityId;
  window: DayWindow;
  occurrenceId: string;
  lessonIndex: number;
  lesson: string;
  /** What to do, in one or two sentences. */
  cue: string;
  why: string;
  focus: boolean;
  optional: boolean;
}

export interface PlanDay {
  day: number;
  theme: string;
  /** Why the focus lesson sits on this day. */
  why: string;
  focus: DaySlot;
  slots: DaySlot[];
}

type Kind = "waking" | "morning" | "movement" | "evening" | "bedtime" | "focus";

const REGULAR: { kind: Kind; label: string; practice: PlanPracticeId; lesson: number; why: string }[] = [
  { kind: "waking", label: "Upon waking", practice: "morning", lesson: 0, why: "Start with a repeatable cue. Sit up at your own waking time and let your hands rest." },
  { kind: "morning", label: "Morning", practice: "meditation", lesson: 1, why: "Return to the same point of attention each morning. Even one natural breath is a chance to practise returning." },
  { kind: "movement", label: "Movement break", practice: "yoga", lesson: 0, why: "Come back to steady footing each day. Notice how standing feels today, or rest in a supported seat." },
  { kind: "evening", label: "Evening", practice: "gratitude", lesson: 2, why: "Choose one moment each evening. Specific details make it easier to see what you value over time." },
  { kind: "bedtime", label: "Bedtime", practice: "sleep", lesson: 0, why: "Repeat a quiet closing cue so you have a clear point to set the day aside." },
];

/** Which regular slot a focus practice replaces; absent = added as Daily focus. */
const SLOT_FOR: Partial<Record<PlanPracticeId, number>> = {
  morning: 0, dinacharya: 0, meditation: 1, breathing: 1, yoga: 2, movement: 2, gratitude: 3, sleep: 4, nidra: 4,
};

const WINDOW_FOR: Record<Kind, DayWindow> = {
  waking: "morning", morning: "morning", movement: "daytime", evening: "evening", bedtime: "evening", focus: "anytime",
};

/** Clamp to 1..48 (the plan has no day 0 or 49). */
export function planDayNumber(day: number): number {
  if (!Number.isFinite(day)) return 1;
  return Math.min(TOTAL_JOURNEY_DAYS, Math.max(1, Math.floor(day)));
}

export function lessonName(practice: PlanPracticeId, index: number): string {
  const names = PLAN_LESSONS[practice];
  return names[index] ?? names[0];
}

/** Why a given lesson matters (yoga and movement have per-step purposes). */
export function lessonPurpose(practice: PlanPracticeId, index: number): string {
  if (practice === "yoga") return YOGA_PURPOSE[index] ?? PRACTICE_REASONS.yoga;
  if (practice === "movement") {
    return index % 2
      ? "Rest gives you time to check how you feel and decide whether to continue."
      : MOVEMENT_PURPOSE[(index / 2) % 8] ?? PRACTICE_REASONS.movement;
  }
  return PRACTICE_REASONS[practice];
}

/** A window the activity accepts: the slot's own, else its first allowed. */
function windowFor(activityId: ActivityId, preferred: DayWindow): DayWindow {
  const allowed = getActivity(activityId)?.windows ?? ["anytime"];
  if (allowed.includes("anytime")) return "anytime";
  return allowed.includes(preferred) ? preferred : allowed[0];
}

function slot(
  day: number,
  kind: Kind,
  label: string,
  practice: PlanPracticeId,
  lessonIndex: number,
  why: string,
  focus: boolean,
  optional: boolean,
): DaySlot {
  const activityId = PLAN_PRACTICE_ACTIVITY[practice];
  const window = windowFor(activityId, WINDOW_FOR[kind]);
  return {
    slotId: `${day}:${kind}`,
    label,
    practice,
    token: PLAN_PRACTICE_TOKEN[practice],
    activityId,
    window,
    occurrenceId: makeOccurrenceId(day, window, activityId),
    lessonIndex,
    lesson: lessonName(practice, lessonIndex),
    cue: PLAN_CUES[practice][lessonIndex] ?? PLAN_CUES[practice][0],
    why,
    focus,
    optional,
  };
}

export function planDay(dayInput: number): PlanDay {
  const day = planDayNumber(dayInput);
  const entry = PLAN_DAYS[day - 1];
  const rows = REGULAR.map((r) => ({ ...r, optional: false }));
  const choice = MOVEMENT_CHOICES[day];
  if (choice) {
    rows[2] = { kind: "movement", label: "Optional movement", practice: "movement", lesson: choice.lesson, why: choice.why, optional: true };
  }

  const at = SLOT_FOR[entry.practice];
  const focusKind: Kind = at === undefined ? "focus" : rows[at].kind;
  const focusLabel = at === undefined ? "Daily focus" : rows[at].label;
  const focus = slot(day, focusKind, focusLabel, entry.practice, entry.lesson, entry.why, true, false);

  const slots = rows.map((r) => slot(day, r.kind, r.label, r.practice, r.lesson, r.why, false, r.optional));
  if (at === undefined) slots.splice(3, 0, focus);
  else slots.splice(at, 1, focus);

  return { day, theme: entry.theme, why: entry.why, focus, slots };
}

/** Core (non-optional) slots a day needs for its check on the map. */
export function coreSlots(plan: PlanDay): DaySlot[] {
  return plan.slots.filter((s) => !s.optional);
}

/**
 * Whether a slot is done, given ledger completions. A completion counts when
 * it names the slot's occurrence, or - for a session started outside the plan
 * - the same activity on the same journey day.
 */
export function slotDone(
  s: DaySlot,
  day: number,
  completions: readonly { occurrenceId: string; activityId: string; journeyDay: number }[],
): boolean {
  return completions.some(
    (c) => c.occurrenceId === s.occurrenceId || (c.activityId === s.activityId && c.journeyDay === day),
  );
}
