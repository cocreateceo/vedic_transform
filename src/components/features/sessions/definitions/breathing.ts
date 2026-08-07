// Breathing on the GuidedSessionEngine — pattern catalog + definition builder.
//
// Four launch patterns, gentlest first. The recommended default has NO
// breath hold; holds are something a user opts into, never a prerequisite.
// A definition is BUILT from (pattern × duration): arrival settling, an
// exact whole number of cycles (never ending mid-breath — see
// planBreathing), and a closing that absorbs the remainder so the stated
// total stays true.
//
// Phase voice reuses the three recorded clips; richer reminder lines are
// caption-first until their audio is generated (scripts in the trainer).

import type { SessionDefinition } from "../engine/types";
import {
  cycleSeconds,
  planBreathing,
  type TrainerPattern,
} from "../engine/breath-frame";

const INHALE = {
  name: "inhale" as const,
  label: "Inhale",
  instruction: "Breathe in gently",
  audioSrc: "/audio/breathing/inhale.mp3",
  fromOpenness: 0,
  toOpenness: 1,
};
const EXHALE = {
  name: "exhale" as const,
  label: "Exhale",
  instruction: "Release slowly",
  audioSrc: "/audio/breathing/exhale.mp3",
  fromOpenness: 1,
  toOpenness: 0,
};
const HOLD_IN = {
  name: "holdAfterInhale" as const,
  label: "Hold softly",
  instruction: "No strain",
  audioSrc: "/audio/breathing/hold-softly.mp3",
  fromOpenness: 1,
  toOpenness: 1,
};
const HOLD_OUT = {
  name: "holdAfterExhale" as const,
  label: "Rest",
  instruction: "Stay easy",
  audioSrc: "/audio/breathing/hold-softly.mp3",
  fromOpenness: 0,
  toOpenness: 0,
};

export const BREATH_PATTERNS: TrainerPattern[] = [
  {
    id: "gentle-calm-4-6",
    title: "Gentle Calm",
    timing: "4 — 6",
    description: "An easy inhale followed by a slightly longer, smooth exhale.",
    purpose: "calm",
    difficulty: "beginner",
    recommended: true,
    phases: [
      { ...INHALE, durationSeconds: 4 },
      { ...EXHALE, durationSeconds: 6 },
    ],
  },
  {
    id: "calm-4-2-6",
    title: "Calm with Gentle Hold",
    timing: "4 — 2 — 6",
    description: "A comfortable inhale, a short soft pause, and a longer exhale.",
    purpose: "calm",
    difficulty: "beginner",
    holdsOptional: true,
    phases: [
      { ...INHALE, durationSeconds: 4 },
      { ...HOLD_IN, durationSeconds: 2 },
      { ...EXHALE, durationSeconds: 6 },
    ],
  },
  {
    id: "balanced-4-2-4-2",
    title: "Balanced Focus",
    timing: "4 — 2 — 4 — 2",
    description: "An even rhythm with soft pauses — steady attention.",
    purpose: "focus",
    difficulty: "beginner",
    holdsOptional: true,
    phases: [
      { ...INHALE, durationSeconds: 4 },
      { ...HOLD_IN, durationSeconds: 2 },
      { ...EXHALE, durationSeconds: 4 },
      { ...HOLD_OUT, durationSeconds: 2 },
    ],
  },
  {
    id: "box-4-4-4-4",
    title: "Box Breathing",
    timing: "4 — 4 — 4 — 4",
    description: "Equal phases for structured focus. Advanced — build up to it.",
    purpose: "focus",
    difficulty: "advanced",
    holdsOptional: true,
    phases: [
      { ...INHALE, durationSeconds: 4 },
      { ...HOLD_IN, durationSeconds: 4 },
      { ...EXHALE, durationSeconds: 4 },
      { ...HOLD_OUT, durationSeconds: 4 },
    ],
  },
];

export const SAFETY_COPY =
  "Keep the breath comfortable. Skip breath holds whenever they feel unpleasant. Stop and return to normal breathing if you feel dizzy, breathless, tingling, panicky, or unwell. Practice while seated or lying safely — not while driving or in water.";

export const PREPARATION_COPY =
  "Sit comfortably with your spine naturally upright. Relax your jaw and shoulders. Let your lower ribs and abdomen move gently as you breathe. Do not force a large breath.";

const DURATIONS = [
  { id: "3", label: "3 min", totalSeconds: 180, intro: 20, closing: 20 },
  { id: "6", label: "6 min", totalSeconds: 360, intro: 30, closing: 25 },
  { id: "10", label: "10 min", totalSeconds: 600, intro: 40, closing: 30 },
];

/** The per-variant cycle plans, keyed by variant id — the trainer needs the
 *  same numbers the definition was built from. */
export function breathingPlans(pattern: TrainerPattern) {
  return Object.fromEntries(
    DURATIONS.map((d) => [
      d.id,
      planBreathing(d.totalSeconds, pattern, d.intro, d.closing),
    ]),
  );
}

export function buildBreathingDefinition(
  pattern: TrainerPattern,
): SessionDefinition {
  return {
    id: "breathing",
    title: "Breathing",
    pillarSlug: "breathing-meditation",
    defaultDurationId: "6",
    // Pattern/duration/guidance choice ("Prepare"/"Learn") happens on the
    // engine's preparing screen before the run, so the rail begins at
    // Settle. Repeating inhale/hold/exhale phases stay inside the trainer —
    // the rail holds on Guided Cycles for the whole practice window.
    sections: [
      { id: "settle", label: "Settle", icon: "activity", stepIds: ["arrival"] },
      { id: "guided-cycles", label: "Guided Cycles", shortLabel: "Practice", icon: "wind", stepIds: ["cycles"], canRevisit: false },
      { id: "natural-breath", label: "Natural Breath", shortLabel: "Integrate", icon: "lotus", stepIds: ["closing"] },
    ],
    completionTitle: "Well done",
    completionText:
      "Notice your face, shoulders, chest, and abdomen. Observe any change without needing to judge it.",
    durationVariants: DURATIONS.map((d) => {
      const plan = planBreathing(d.totalSeconds, pattern, d.intro, d.closing);
      return {
        id: d.id,
        label: d.label,
        totalMinutes: d.totalSeconds / 60,
        steps: [
          {
            id: "arrival",
            title: "Settle",
            type: "timer" as const,
            durationSeconds: plan.introductionSeconds,
            cues: [
              {
                id: "arr-posture",
                atSeconds: 1,
                audioSrc: "/audio/breathing/intro.mp3",
                text: PREPARATION_COPY,
                tone: "instruction" as const,
              },
              {
                id: "arr-natural",
                atSeconds: Math.max(8, plan.introductionSeconds - 10),
                text: "Before changing the breath, notice two easy natural breaths.",
                tone: "instruction" as const,
              },
            ],
          },
          {
            id: "cycles",
            title: `${pattern.title} · ${plan.cycleCount} cycles`,
            type: "breathing" as const,
            durationSeconds: plan.practiceSeconds,
            breath: {
              inhaleSeconds: pattern.phases[0].durationSeconds,
              exhaleSeconds:
                pattern.phases.find((p) => p.name === "exhale")?.durationSeconds ?? 6,
            },
          },
          {
            id: "closing",
            title: "Return",
            type: "timer" as const,
            durationSeconds: plan.closingSeconds,
            cues: [
              {
                id: "close-natural",
                atSeconds: 1,
                text: "Release the pattern now. Let your breath return to its natural rhythm.",
                tone: "closing" as const,
              },
              {
                id: "close-aware",
                atSeconds: Math.max(6, plan.closingSeconds - 12),
                text: "Notice your face, shoulders, chest, and abdomen.",
                tone: "closing" as const,
              },
            ],
          },
        ],
      };
    }),
  };
}

export { cycleSeconds };
