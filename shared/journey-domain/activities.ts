// The activity registry: what a person can actually do, one row per
// schedulable unit. Pillars are what an activity CREDITS (karma, streak,
// badges), never what it is. Curriculum and the planner reference ids from
// this file only; the `destination` says how the app fulfils an activity.
//
// Durations and credits mirror the session definitions and the bespoke
// practice components. Changing a credit here changes karma for users:
// treat every `pillar` value as a product decision.

import type { PhaseId } from "./phases";
import type { PillarSlug } from "./pillars";

export type DayWindow = "morning" | "daytime" | "evening" | "anytime";

export type ActivityType =
  | "guided"
  | "reflection"
  | "lifestyle"
  | "checkin"
  | "assessment";

export type ActivityDestination =
  | { kind: "session"; practice: string }
  | { kind: "journal"; action: "gratitude" | "intention" }
  | { kind: "route"; href: string }
  | { kind: "inline" };

export type ActivityId =
  | "morning-core"
  | "dinacharya"
  | "breath-reset"
  | "meditation"
  | "healing"
  | "yoga-nidra"
  | "thought-reset"
  | "intention"
  | "gratitude"
  | "gratitude-journal"
  | "movement"
  | "yoga-flow"
  | "fasting-window"
  | "mindful-meal"
  | "sandhya"
  | "brahman"
  | "mantra"
  | "manasic-puja"
  | "manifestation"
  | "sleep-prep"
  | "weekly-reflection"
  | "dosha-quiz";

export interface JourneyActivity {
  id: ActivityId;
  title: string;
  /** The pillar this activity credits. Absent for activities that credit nothing. */
  pillar?: PillarSlug;
  type: ActivityType;
  /** Windows the planner may place it in. `anytime` is always alone. */
  windows: DayWindow[];
  /** Minutes, ascending. A single 0 means untimed. */
  durations: number[];
  destination: ActivityDestination;
  /** Registry-level floor. The curriculum may raise it, never lower it. */
  availableFrom?: { phase?: PhaseId; day?: number };
}

const session = (practice: string): ActivityDestination => ({ kind: "session", practice });

export const ACTIVITIES: readonly JourneyActivity[] = [
  { id: "morning-core", title: "Morning Practice", pillar: "morning-initiation", type: "guided", windows: ["morning"], durations: [6, 12, 20], destination: session("morning-routine") },
  { id: "dinacharya", title: "Dinacharya Checklist", pillar: "morning-initiation", type: "checkin", windows: ["morning"], durations: [5], destination: session("dinacharya") },
  { id: "breath-reset", title: "Breath Reset", pillar: "breathing-meditation", type: "guided", windows: ["anytime"], durations: [3, 6, 10], destination: session("breathing") },
  { id: "meditation", title: "Meditation", pillar: "healing-meditation", type: "guided", windows: ["morning", "evening"], durations: [5, 10, 20], destination: session("meditation") },
  { id: "healing", title: "Healing Practice", pillar: "healing-meditation", type: "guided", windows: ["evening"], durations: [5, 10, 20], destination: session("healing") },
  { id: "yoga-nidra", title: "Yoga Nidra", pillar: "healing-meditation", type: "guided", windows: ["evening"], durations: [10, 20, 30], destination: session("nidra") },
  { id: "thought-reset", title: "Thought Reset", pillar: "thoughts-intention", type: "reflection", windows: ["anytime"], durations: [3, 5, 10], destination: session("thought-reset") },
  { id: "intention", title: "Set an Intention", pillar: "thoughts-intention", type: "reflection", windows: ["morning"], durations: [3], destination: { kind: "journal", action: "intention" } },
  { id: "gratitude", title: "Gratitude Practice", pillar: "gratitude", type: "reflection", windows: ["evening"], durations: [3, 5, 10], destination: session("gratitude-practice") },
  { id: "gratitude-journal", title: "Gratitude Journal", pillar: "gratitude", type: "reflection", windows: ["evening"], durations: [3], destination: { kind: "journal", action: "gratitude" } },
  { id: "movement", title: "Movement", pillar: "movement", type: "guided", windows: ["morning", "daytime"], durations: [15], destination: session("movement") },
  { id: "yoga-flow", title: "Yoga Flow", pillar: "movement", type: "guided", windows: ["morning", "daytime"], durations: [15], destination: session("yoga") },
  { id: "fasting-window", title: "Fasting Window", pillar: "nutrition-fasting", type: "lifestyle", windows: ["daytime"], durations: [0], destination: session("fasting") },
  { id: "mindful-meal", title: "One Mindful Meal", pillar: "nutrition-fasting", type: "lifestyle", windows: ["daytime"], durations: [0], destination: { kind: "inline" } },
  { id: "sandhya", title: "Sandhya", pillar: "sandhya-meditation", type: "guided", windows: ["morning", "evening"], durations: [12], destination: session("sandhya") },
  { id: "brahman", title: "Connection to Brahman", pillar: "brahman-connection", type: "guided", windows: ["evening"], durations: [5, 10, 15], destination: session("brahman") },
  { id: "mantra", title: "Mantra Japa", pillar: "brahman-connection", type: "guided", windows: ["anytime"], durations: [11], destination: session("mantra") },
  { id: "manasic-puja", title: "Manasic Puja", pillar: "brahman-connection", type: "guided", windows: ["morning", "evening"], durations: [5, 10], destination: session("manasic") },
  { id: "manifestation", title: "Manifestation", pillar: "divine-manifestation", type: "reflection", windows: ["morning", "evening"], durations: [7], destination: session("manifestation") },
  { id: "sleep-prep", title: "Sleep Preparation", pillar: "sleep-optimization", type: "guided", windows: ["evening"], durations: [10, 20, 30], destination: session("sleep") },
  { id: "weekly-reflection", title: "Phase Reflection", type: "reflection", windows: ["evening"], durations: [5], destination: { kind: "route", href: "/dashboard" } },
  { id: "dosha-quiz", title: "Dosha Quiz", type: "assessment", windows: ["anytime"], durations: [3], destination: session("dosha") },
];

export const ACTIVITY_IDS: readonly ActivityId[] = ACTIVITIES.map((a) => a.id);

const BY_ID = new Map<string, JourneyActivity>(ACTIVITIES.map((a) => [a.id, a]));
const BY_PRACTICE = new Map<string, JourneyActivity>(
  ACTIVITIES.flatMap((a) =>
    a.destination.kind === "session" ? [[a.destination.practice, a] as const] : [],
  ),
);

export function isActivityId(value: unknown): value is ActivityId {
  return typeof value === "string" && BY_ID.has(value);
}

export function getActivity(id: string): JourneyActivity | undefined {
  return BY_ID.get(id);
}

/** The activity a `?practice=<token>` session fulfils, if any. */
export function activityForPractice(
  token: string | null | undefined,
): JourneyActivity | undefined {
  return token ? BY_PRACTICE.get(token) : undefined;
}
