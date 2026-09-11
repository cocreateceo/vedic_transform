// The 48-day curriculum: what is prescribed on day N of phase P, before any
// user profile is applied. Data, not conditionals. The planner (next spec)
// fits this into the user's minutes using the priority semantics below.
//
// Resolution for a day:
//   own     = phase.defaults + introductions reached + specialDays for the day,
//             de-duplicated by (activity, window), highest priority wins
//   carried = for activities the current phase does not mention at all, the
//             entry from the MOST RECENT earlier phase that mentions it (its
//             defaults or its introductions, all fully reached since that
//             phase is past) - so a later phase can demote or drop an
//             activity by naming it, or inherit it by staying silent, and a
//             demotion made by one phase is not undone once that phase ends
//   result  = own + carried

import { getActivity, type ActivityId, type DayWindow } from "./activities";
import { ALL_PHASES, getJourneyPhase, type PhaseId } from "./phases";

export type Priority = "required" | "core" | "recommended" | "optional";

export const PRIORITY_RANK: Record<Priority, number> = {
  required: 0,
  core: 1,
  recommended: 2,
  optional: 3,
};

export interface CurriculumEntry {
  activityId: ActivityId;
  window: DayWindow;
  priority: Priority;
  /** Index into the activity's `durations`; default 0 (shortest). */
  durationIndex?: number;
}

export interface PhaseCurriculum {
  phaseId: PhaseId;
  defaults: CurriculumEntry[];
  introductions: { fromDay: number; entry: CurriculumEntry }[];
  specialDays: { day: number; entries: CurriculumEntry[] }[];
}

const e = (
  activityId: ActivityId,
  window: DayWindow,
  priority: Priority,
  durationIndex?: number,
): CurriculumEntry =>
  durationIndex === undefined
    ? { activityId, window, priority }
    : { activityId, window, priority, durationIndex };

const reflection = (day: number) => ({
  day,
  entries: [e("weekly-reflection", "evening", "core")],
});

export const CURRICULUM: readonly PhaseCurriculum[] = [
  {
    phaseId: "foundation",
    defaults: [
      e("morning-core", "morning", "required"),
      e("sleep-prep", "evening", "core"),
    ],
    introductions: [
      { fromDay: 2, entry: e("breath-reset", "daytime", "core") },
      { fromDay: 3, entry: e("mindful-meal", "daytime", "recommended") },
      { fromDay: 4, entry: e("movement", "daytime", "recommended") },
      { fromDay: 5, entry: e("intention", "morning", "recommended") },
      { fromDay: 6, entry: e("gratitude", "evening", "recommended") },
    ],
    specialDays: [reflection(7)],
  },
  {
    phaseId: "cleansing",
    defaults: [
      e("morning-core", "morning", "required"),
      e("breath-reset", "daytime", "core"),
      e("mindful-meal", "daytime", "core"),
      e("sleep-prep", "evening", "core"),
      e("gratitude", "evening", "recommended"),
      e("movement", "daytime", "recommended"),
    ],
    introductions: [
      { fromDay: 9, entry: e("fasting-window", "daytime", "recommended") },
      { fromDay: 10, entry: e("thought-reset", "daytime", "core") },
      { fromDay: 12, entry: e("meditation", "morning", "recommended", 0) },
    ],
    specialDays: [reflection(15)],
  },
  {
    phaseId: "integration",
    defaults: [
      e("morning-core", "morning", "required"),
      e("thought-reset", "daytime", "core"),
      e("breath-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "recommended"),
    ],
    introductions: [
      { fromDay: 16, entry: e("healing", "evening", "core") },
      { fromDay: 18, entry: e("meditation", "morning", "core", 1) },
      { fromDay: 20, entry: e("yoga-nidra", "evening", "optional") },
    ],
    specialDays: [reflection(23)],
  },
  {
    phaseId: "expansion",
    defaults: [
      e("morning-core", "morning", "required"),
      e("meditation", "morning", "core", 1),
      e("thought-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "recommended"),
      e("healing", "evening", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "recommended"),
    ],
    introductions: [
      { fromDay: 24, entry: e("sandhya", "evening", "core") },
      { fromDay: 27, entry: e("brahman", "evening", "core") },
      { fromDay: 29, entry: e("mantra", "daytime", "optional") },
    ],
    specialDays: [reflection(31)],
  },
  {
    phaseId: "manifestation",
    defaults: [
      e("morning-core", "morning", "required", 1),
      e("sandhya", "evening", "core"),
      e("meditation", "morning", "core", 1),
      e("thought-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "recommended"),
      e("brahman", "evening", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "recommended"),
    ],
    introductions: [
      { fromDay: 32, entry: e("manifestation", "morning", "core") },
      { fromDay: 36, entry: e("manasic-puja", "evening", "optional") },
    ],
    specialDays: [reflection(41)],
  },
  {
    phaseId: "completion",
    defaults: [
      e("morning-core", "morning", "required", 1),
      e("manifestation", "morning", "core"),
      e("meditation", "morning", "core", 2),
      e("thought-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "core"),
      e("sandhya", "evening", "core"),
      e("brahman", "evening", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "core"),
    ],
    introductions: [],
    specialDays: [reflection(48)],
  },
];

const BY_PHASE = new Map<PhaseId, PhaseCurriculum>(CURRICULUM.map((c) => [c.phaseId, c]));

function dedupe(entries: CurriculumEntry[]): CurriculumEntry[] {
  const best = new Map<string, CurriculumEntry>();
  for (const entry of entries) {
    const key = `${entry.activityId}|${entry.window}`;
    const prior = best.get(key);
    if (!prior || PRIORITY_RANK[entry.priority] < PRIORITY_RANK[prior.priority]) {
      best.set(key, entry);
    }
  }
  return Array.from(best.values());
}

/** Prescribed entries for a 1-based journey day. Day 49+ resolves to Completion's defaults. */
export function resolveCurriculum(journeyDay: number): CurriculumEntry[] {
  const day = Number.isFinite(journeyDay) && journeyDay > 0 ? Math.floor(journeyDay) : 1;
  const phase = getJourneyPhase(day);
  const phaseId: PhaseId = phase.id === "completed" ? "completion" : phase.id;
  const current = BY_PHASE.get(phaseId)!;
  const inJourney = phase.id !== "completed";

  const own = dedupe([
    ...current.defaults,
    ...current.introductions.filter((i) => i.fromDay <= day).map((i) => i.entry),
    ...(inJourney
      ? current.specialDays.filter((s) => s.day === day).flatMap((s) => s.entries)
      : []),
  ]);
  const mentioned = new Set(own.map((entry) => entry.activityId));

  const currentOrdinal = ALL_PHASES.find((p) => p.id === phaseId)!.ordinal;
  const carriedByActivity = new Map<ActivityId, CurriculumEntry>();
  const earlier = CURRICULUM.filter(
    (c) => ALL_PHASES.find((p) => p.id === c.phaseId)!.ordinal < currentOrdinal,
  ); // ascending phase order, so later iterations overwrite earlier ones
  for (const c of earlier) {
    const mentions = dedupe([...c.defaults, ...c.introductions.map((i) => i.entry)]);
    for (const entry of mentions) {
      if (!mentioned.has(entry.activityId)) carriedByActivity.set(entry.activityId, entry);
    }
  }
  const carried = Array.from(carriedByActivity.values());

  return [...own, ...carried];
}

/** Days carrying the phase reflection, ascending. */
export function reflectionDays(): number[] {
  return CURRICULUM.flatMap((c) =>
    c.specialDays
      .filter((s) => s.entries.some((entry) => entry.activityId === "weekly-reflection"))
      .map((s) => s.day),
  ).sort((a, b) => a - b);
}

/** Minutes this entry plans for, per its durationIndex. */
export function plannedMinutes(entry: CurriculumEntry): number {
  const durations = getActivity(entry.activityId)?.durations ?? [0];
  return durations[Math.min(entry.durationIndex ?? 0, durations.length - 1)];
}
