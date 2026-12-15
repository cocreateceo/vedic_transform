// The practice library's catalogue: what each card, filter and setup dialog
// shows. One entry per SESSION_TABS practice (a test keeps them in step).
//
// Engine practices read their steps and durations from their real
// SessionDefinition, so the setup dialog can never promise a step or a
// timing the session doesn't run. Bespoke practices list the steps their
// component actually walks through.

import type { SessionDefinition, SessionDurationVariant } from "../engine/types";
import { resolveSections } from "../engine/section-status";
import { isTimedStep } from "../engine/engine-core";
import { MORNING_SESSION } from "../definitions/morning";
import { MEDITATION_SESSION } from "../definitions/meditation";
import { BREATH_PATTERNS, buildBreathingDefinition } from "../definitions/breathing";
import { SANDHYA_SESSION } from "../definitions/sandhya";
import { BRAHMAN_SESSION } from "../definitions/brahman";
import { SLEEP_SESSION } from "../definitions/sleep";
import { NIDRA_SESSION } from "../definitions/nidra";
import { THOUGHT_RESET_SESSION } from "../definitions/thought-reset";
import { STANDALONE_GRATITUDE_SESSION } from "../definitions/standalone-gratitude";
import { HEALING_SESSION } from "../definitions/healing";

export type PracticeGroup = "Mind" | "Body" | "Spirit" | "Rest";
export const PRACTICE_GROUPS: PracticeGroup[] = ["Mind", "Body", "Spirit", "Rest"];

export interface LibraryStep {
  name: string;
  /** Seconds, 0 when self-paced. */
  seconds: number;
}

export interface LibraryDuration {
  /** The engine variant id, passed as ?duration=. */
  id: string;
  label: string;
  minutes: number;
}

export interface LibraryPractice {
  /** The ?practice= token (SessionTab key or slug). */
  token: string;
  name: string;
  group: PracticeGroup;
  description: string;
  cover: string;
  /** Card badge when the practice has no duration choices. */
  badge?: string;
  /** Second line under the card title, replaces "N steps". */
  detail?: string;
  /** Extra search words. */
  keywords?: string;
  /** Safety or scope note shown in the setup dialog. */
  note?: string;
  /** Engine-backed practices; bespoke ones leave this out. */
  definition?: SessionDefinition;
  /** Steps of a bespoke practice. */
  steps?: LibraryStep[];
}

const cover = (token: string) => `/media/practice-library/${token}.webp`;
export const LIBRARY_HERO_IMAGE = "/media/practice-library/dawn.webp";

const BREATHING_DEFINITION = buildBreathingDefinition(
  BREATH_PATTERNS.find((p) => p.recommended) ?? BREATH_PATTERNS[0],
);

const self = (...names: string[]): LibraryStep[] => names.map((name) => ({ name, seconds: 0 }));

export const LIBRARY_PRACTICES: LibraryPractice[] = [
  {
    token: "meditation",
    name: "Meditation",
    group: "Mind",
    description: "Let the room grow quiet and bring your attention back to the present.",
    cover: cover("meditation"),
    definition: MEDITATION_SESSION,
    keywords: "dhyana stillness calm",
  },
  {
    token: "breathing",
    name: "Breathing",
    group: "Mind",
    description: "Follow a moving lotus through each inhale and exhale. Choose your own rhythm.",
    cover: cover("breathing"),
    definition: BREATHING_DEFINITION,
    keywords: "pranayama breathwork",
    note: "Follow a comfortable pace. Leave out any hold you prefer to skip. If you feel light-headed, stop and breathe normally.",
  },
  {
    token: "yoga",
    name: "Yoga Flow",
    group: "Body",
    description: "Eight poses from Mountain to Savasana. Use a mat and leave room to move. Change sides when prompted.",
    cover: cover("yoga"),
    badge: "8 poses",
    keywords: "asana stretch",
    note: "Stay within a comfortable range. Skip any posture you are unsure about and stop if you feel pain.",
    steps: [
      { name: "Mountain Pose", seconds: 20 },
      { name: "Forward Fold", seconds: 30 },
      { name: "Downward Dog", seconds: 30 },
      { name: "Cobra", seconds: 25 },
      { name: "Warrior II", seconds: 30 },
      { name: "Tree Pose", seconds: 30 },
      { name: "Child’s Pose", seconds: 30 },
      { name: "Corpse Pose", seconds: 45 },
    ],
  },
  {
    token: "sleep",
    name: "Sleep Ritual",
    group: "Rest",
    description: "Prepare your space, ease into a comfortable rhythm and finish in quiet.",
    cover: cover("sleep"),
    definition: SLEEP_SESSION,
    keywords: "night bedtime",
  },
  {
    token: "gratitude-practice",
    name: "Gratitude",
    group: "Mind",
    description: "Collect up to three details you want to remember, as words or quiet thoughts.",
    cover: cover("gratitude-practice"),
    definition: STANDALONE_GRATITUDE_SESSION,
    keywords: "thanks journal",
  },
  {
    token: "sandhya",
    name: "Sandhya",
    group: "Spirit",
    description: "Pause at dawn, noon or dusk for a round of recitation on the mala.",
    cover: cover("sandhya"),
    definition: SANDHYA_SESSION,
    keywords: "gayatri mala dusk dawn",
  },
  {
    token: "mantra",
    name: "Mantra",
    group: "Spirit",
    description: "Choose a sacred sound and count each repetition toward a round of 108.",
    cover: cover("mantra"),
    badge: "Mala counter",
    keywords: "japa om chanting",
    steps: self("Choose your mantra", "Repeat and count", "Round of 108"),
  },
  {
    token: "healing",
    name: "Healing",
    group: "Rest",
    description: "Give yourself a few quiet moments of self-compassion.",
    cover: cover("healing"),
    definition: HEALING_SESSION,
    keywords: "compassion kindness",
  },
  {
    token: "brahman",
    name: "Brahman Connection",
    group: "Spirit",
    description: "Explore the space of awareness through a quiet seated contemplation.",
    cover: cover("brahman"),
    definition: BRAHMAN_SESSION,
    keywords: "awareness oneness",
  },
  {
    token: "movement",
    name: "Movement",
    group: "Body",
    description: "Set your work and recovery intervals, then move through an eight-exercise circuit.",
    cover: cover("movement"),
    badge: "Interval circuit",
    keywords: "exercise workout fitness",
    note: "Stay within a comfortable range. Use the easier variation of any movement and stop if you feel pain.",
    steps: self(
      "Jumping Jacks",
      "Bodyweight Squats",
      "Push-ups",
      "Lunges",
      "Plank",
      "High Knees",
      "Mountain Climbers",
      "Burpees",
    ),
  },
  {
    token: "nidra",
    name: "Yoga Nidra",
    group: "Rest",
    description: "Settle into a supported position and follow a guided body scan.",
    cover: cover("nidra"),
    definition: NIDRA_SESSION,
    keywords: "body scan sleep relaxation",
  },
  {
    token: "manasic",
    name: "Manasic Puja",
    group: "Spirit",
    description: "Create a quiet offering entirely in your imagination.",
    cover: cover("manasic"),
    badge: "5–10 min",
    keywords: "puja offering worship",
    steps: self("Invocation", "The seat", "Water", "Flowers", "Incense", "The lamp", "Food", "Reverence"),
  },
  {
    token: "manifestation",
    name: "Manifestation",
    group: "Mind",
    description: "Write an intention, picture it for one minute and seal it for the day.",
    cover: cover("manifestation"),
    badge: "Self-paced",
    keywords: "sankalpa intention",
    steps: [
      { name: "Write your intention", seconds: 0 },
      { name: "Visualize", seconds: 60 },
      { name: "Seal", seconds: 0 },
    ],
  },
  {
    token: "thought-reset",
    name: "Thought Reset",
    group: "Mind",
    description: "Look at a recurring thought, find another way to say it and choose a next step.",
    cover: cover("thought-reset"),
    definition: THOUGHT_RESET_SESSION,
    keywords: "reframe focus clarity",
  },
  {
    token: "dinacharya",
    name: "Ayurvedic Morning",
    group: "Body",
    description: "A short morning checklist from the Ayurvedic daily routine, at your own pace.",
    cover: cover("dinacharya"),
    badge: "Checklist",
    keywords: "dinacharya routine ayurveda",
    note: "Oil pulling and nasya are optional traditional steps. Mark them only if they are already part of your routine.",
    steps: self(
      "Wake before sunrise",
      "Warm water",
      "Scrape the tongue",
      "Oil pulling",
      "Splash the face & eyes",
      "Nasya",
      "Abhyanga",
    ),
  },
  {
    token: "fasting",
    name: "Fasting Window",
    group: "Body",
    description: "Choose an eating pattern and keep time on your fasting window.",
    cover: cover("fasting"),
    badge: "Fasting timer",
    keywords: "intermittent fasting 16:8",
    note: "Fasting is not right for everyone. Check with your doctor if you are pregnant, diabetic or take regular medication.",
    steps: self("Choose 12:12, 14:10, 16:8 or 18:6", "Start your window", "Break your fast"),
  },
  {
    token: "dosha",
    name: "Dosha Quiz",
    group: "Mind",
    description: "Explore your constitution in eight questions inspired by Ayurvedic tradition.",
    cover: cover("dosha"),
    badge: "8 questions",
    detail: "Self-reflection",
    keywords: "ayurveda vata pitta kapha",
    note: "For personal reflection only. The result is not a medical assessment.",
    steps: self(
      "Body frame",
      "Skin",
      "Appetite",
      "Sleep",
      "Under stress",
      "Mind",
      "Weather",
      "Energy",
    ),
  },
  {
    token: "morning-routine",
    name: "5 AM Morning Routine",
    group: "Body",
    description: "Wake gently, follow your breath and set an intention for the day.",
    cover: cover("morning-routine"),
    definition: MORNING_SESSION,
    keywords: "wake up sunrise dawn",
  },
];

export function libraryPractice(token: string | null | undefined): LibraryPractice | undefined {
  if (!token) return undefined;
  return LIBRARY_PRACTICES.find((p) => p.token === token);
}

/** Cover for an engine definition id (the player's backdrop and journal). */
export function coverForDefinition(definitionId: string): string | undefined {
  return LIBRARY_PRACTICES.find((p) => p.definition?.id === definitionId)?.cover;
}

export function durationsOf(p: LibraryPractice): LibraryDuration[] {
  return (p.definition?.durationVariants ?? []).map((v) => ({
    id: v.id,
    label: v.label,
    minutes: v.totalMinutes,
  }));
}

/** The card badge: a minute range for engine practices, else the badge. */
export function badgeOf(p: LibraryPractice): string {
  const d = durationsOf(p);
  if (d.length === 0) return p.badge ?? "Self-paced";
  const lo = Math.min(...d.map((x) => x.minutes));
  const hi = Math.max(...d.map((x) => x.minutes));
  return lo === hi ? `${fmtMinutes(lo)} min` : `${fmtMinutes(lo)}–${fmtMinutes(hi)} min`;
}

function fmtMinutes(m: number) {
  return Number.isInteger(m) ? String(m) : m.toFixed(1).replace(/\.0$/, "");
}

/** Shortest run in minutes, or null when self-paced (for the duration filter). */
export function shortestMinutes(p: LibraryPractice): number | null {
  const d = durationsOf(p);
  if (d.length) return Math.min(...d.map((x) => x.minutes));
  // Only a minute badge ("5–10 min") is a duration; "8 poses" is a count.
  const m = p.badge?.match(/^(\d+)(?:–\d+)? min$/);
  return m ? Number(m[1]) : null;
}

/** The rail item every engine run ends with (mood after + save). */
export const REFLECT_PLAN_ID = "__reflect";

export interface PlanStep {
  /** Section id, or REFLECT_PLAN_ID for the closing item. */
  id: string;
  name: string;
  /** Summed timed seconds; 0 when self-paced. */
  seconds: number;
}

/** The variant a duration id selects, falling back to the default. */
export function variantOf(def: SessionDefinition, durationId?: string): SessionDurationVariant {
  return (
    def.durationVariants.find((v) => v.id === durationId) ??
    def.durationVariants.find((v) => v.id === def.defaultDurationId) ??
    def.durationVariants[0]
  );
}

/**
 * THE step list of an engine run: one item per phase-rail section plus the
 * closing Reflect/Seal item. The library card ("N steps"), the setup dialog
 * and the running player's "Practice steps" panel all come from this, so
 * they can never count differently.
 */
export function sessionPlan(def: SessionDefinition, variant: SessionDurationVariant): PlanStep[] {
  const sections = resolveSections(variant.sections ?? def.sections, variant.steps);
  const plan = sections.map((sec) => ({
    id: sec.id,
    name: sec.label,
    seconds: sec.presentStepIds.reduce(
      (sum, id) => sum + (variant.steps.find((s) => s.id === id)?.durationSeconds ?? 0),
      0,
    ),
  }));
  plan.push({ id: REFLECT_PLAN_ID, name: def.reflectSectionLabel ?? "Reflect", seconds: 0 });
  return plan;
}

/**
 * The steps shown for a practice at a duration: the engine's session plan,
 * or the bespoke list.
 */
export function stepsOf(p: LibraryPractice, durationId?: string): LibraryStep[] {
  const def = p.definition;
  if (!def) return p.steps ?? [];
  return sessionPlan(def, variantOf(def, durationId)).map(({ name, seconds }) => ({ name, seconds }));
}

/** Seconds of clock-driven steps in a variant, and whether that's all of it. */
export function variantTiming(variant: SessionDurationVariant): { timedSeconds: number; allTimed: boolean } {
  return {
    timedSeconds: variant.steps.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0),
    allTimed: variant.steps.every(isTimedStep),
  };
}

/** `m:ss` (hours fold into minutes: 75:00). */
export function formatClockShort(n: number): string {
  const s = Math.max(0, Math.round(n));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Honest time label. Only clock-driven steps have a known length; when some
 * steps are self-paced, say so instead of implying the run ends in N minutes.
 *   all timed:  "5:00 remaining"   (running)  /  "12:00 timed"
 *   mixed:      "5:00 timed · rest self-paced"
 *   none timed: "Self-paced"
 */
export function timingLabel(
  timedSeconds: number,
  allTimed: boolean,
  running: boolean,
  /** Whether the variant has any timed step (a finished clock still does). */
  hasTimed: boolean = timedSeconds > 0,
): string {
  if (!hasTimed) return "Self-paced";
  const clock = formatClockShort(timedSeconds);
  if (allTimed) return running ? `${clock} remaining` : `${clock} timed`;
  return `${clock} timed · rest self-paced`;
}

/** The setup dialog's one-line timing summary, or null for bespoke practices. */
export function timingSummaryOf(p: LibraryPractice, durationId?: string): string | null {
  if (!p.definition) return null;
  const { timedSeconds, allTimed } = variantTiming(variantOf(p.definition, durationId));
  return timingLabel(timedSeconds, allTimed, false);
}

export function defaultDurationOf(p: LibraryPractice): string | undefined {
  return p.definition?.defaultDurationId;
}

/** Which pillar a practice records against, for "done today" and the journal. */
export function pillarOf(p: LibraryPractice): string | undefined {
  return p.definition?.pillarSlug;
}

export function formatSeconds(n: number): string {
  const s = Math.max(0, Math.round(n));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
