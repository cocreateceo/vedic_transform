// Healing on the GuidedSessionEngine — a gentle self-compassion practice.
//
// Positioning rules baked into every line: this is a reflective wellness
// practice, never medical or mental-health treatment. No diagnosis, no cure
// or repair claims, no trauma-release language, no demand to relax or feel
// better. The user can keep their eyes open, focus on the room instead of
// the body, breathe naturally, skip any section, and complete without
// writing or selecting anything.
//
// Check In and Reflect are optional choice steps whose selections are
// PRIVATE session context only (includeInPayload: false) — they live in the
// user-scoped StoredRun for resume and are purged at the auth boundary;
// they never enter the journal, the generic check-in, analytics, logs,
// transcripts, TTS, or URLs. Healing writes NO journal entry: completion
// submits only the existing generic check-in contract.

import type { SessionDefinition, SessionStep } from "../engine/types";

/** All renderer-facing guidance in one place, so practice copy stays in the
 *  definition layer (testable) and the stage components stay presentational. */
export const HEALING_COPY = {
  settle: {
    focus: "Settle",
    guidance:
      "Find a position that feels supported. Let the surface beneath you hold some of your weight.",
    support:
      "Your shoulders, jaw, and hands do not need to change. Simply notice where support is already present.",
    alternative:
      "Keep your eyes open and notice a steady point in the room whenever that feels more comfortable.",
  },
  breathe: {
    focus: "Breathe",
    guidance:
      "Let the inhale arrive naturally. Allow the exhale to soften without pushing.",
    support:
      "There is no required count. Continue with your ordinary breathing whenever that feels better.",
    optional:
      "Notice the movement of the breath at the nose, ribs, abdomen, or simply in the sound of breathing.",
    naturalLabel: "Continue with natural breathing",
    naturalActive: "Following your own natural rhythm.",
  },
  integrate: {
    focus: "Return to the Moment",
    guidance:
      "Let your breath return fully to its natural rhythm. Notice the support beneath you. Notice the room, the light, and the sounds around you.",
    support: "Move your fingers or shoulders when you are ready.",
  },
} as const;

/** Compassion's five clock-derived presentation segments. Render state only:
 *  they never touch stepIndex, the rail, completion, or the transition lock. */
export const HEALING_COMPASSION_RATIOS = {
  notice: 0.15,
  makeRoom: 0.2,
  respondKindly: 0.3,
  offerSupport: 0.2,
  quietRest: 0.15,
} as const;

export interface CompassionSegment {
  id: "notice" | "makeRoom" | "respondKindly" | "offerSupport" | "quietRest";
  label: string;
  startSeconds: number;
  endSeconds: number;
  guidance: string;
  /** A phrase the user MAY try — displayed as an offer, never auto-selected
   *  or spoken as though it were their own belief. */
  optionalLine?: string;
}

const COMPASSION_CONTENT: Array<
  Pick<CompassionSegment, "id" | "label" | "guidance" | "optionalLine">
> = [
  {
    id: "notice",
    label: "Notice",
    guidance:
      "Bring gentle attention to what feels difficult. There is no need to explain or analyze it.",
  },
  {
    id: "makeRoom",
    label: "Make Room",
    guidance:
      "See whether this experience can be present without taking up the whole moment. The room, your body, and the support beneath you are here too.",
  },
  {
    id: "respondKindly",
    label: "Respond Kindly",
    guidance:
      "Imagine how you might speak to someone you care about in this same moment. Offer yourself the same honesty and patience.",
    optionalLine: "This is difficult, and I do not have to solve everything right now.",
  },
  {
    id: "offerSupport",
    label: "Offer Support",
    guidance:
      "Rest a hand over your chest, abdomen, or simply keep your hands in your lap — whichever feels comfortable. Notice one small form of support you can offer yourself.",
  },
  {
    id: "quietRest",
    label: "Quiet Rest",
    guidance: "Nothing needs to be forced. You do not have to feel better immediately.",
  },
];

/** Integer allocation of the section's exact duration across the five
 *  segments — floor rounding per ratio, remainder assigned to Quiet Rest,
 *  segments contiguous and covering the exact total. */
export function compassionSegments(totalSeconds: number): CompassionSegment[] {
  const floors = {
    notice: Math.floor(totalSeconds * HEALING_COMPASSION_RATIOS.notice),
    makeRoom: Math.floor(totalSeconds * HEALING_COMPASSION_RATIOS.makeRoom),
    respondKindly: Math.floor(totalSeconds * HEALING_COMPASSION_RATIOS.respondKindly),
    offerSupport: Math.floor(totalSeconds * HEALING_COMPASSION_RATIOS.offerSupport),
    quietRest: 0,
  };
  floors.quietRest =
    totalSeconds -
    (floors.notice + floors.makeRoom + floors.respondKindly + floors.offerSupport);
  let cursor = 0;
  return COMPASSION_CONTENT.map((c) => {
    const startSeconds = cursor;
    cursor += floors[c.id];
    return { ...c, startSeconds, endSeconds: cursor };
  });
}

const CHECK_IN: SessionStep = {
  id: "check-in",
  title: "Check In",
  type: "choice",
  includeInPayload: false,
  instruction:
    "What feels most noticeable right now? Choose the closest description only when it feels useful. This is not a diagnosis.",
  options: [
    { id: "tension", label: "Tension" },
    { id: "tiredness", label: "Tiredness" },
    { id: "restlessness", label: "Restlessness" },
    { id: "emotional-heaviness", label: "Emotional heaviness" },
    { id: "uncertainty", label: "Uncertainty" },
    { id: "something-else", label: "Something else" },
  ],
  continueLabel: "Continue",
  skipLabel: "Continue without choosing",
};

const REFLECT: SessionStep = {
  id: "reflect",
  title: "Reflect",
  type: "choice",
  includeInPayload: false,
  instruction:
    "What would be a kind and practical way to support yourself after this practice? A small step is enough — none of these is required.",
  options: [
    { id: "rest-briefly", label: "Rest briefly" },
    { id: "drink-water", label: "Drink some water" },
    { id: "step-outside", label: "Step outside" },
    { id: "stretch-gently", label: "Stretch gently" },
    { id: "talk-with-someone", label: "Talk with someone I trust" },
    { id: "one-small-task", label: "Continue with one small task" },
    { id: "no-action", label: "No action right now" },
  ],
  continueLabel: "Continue",
  skipLabel: "Complete without choosing",
};

/** Timed sections: silence steps (quiet clock, no per-second chatter) with
 *  an early-continue floor and the subdued skip. No requireConfirm — the
 *  full duration auto-advances by the engine's normal convention. */
function timedStep(
  id: string,
  title: string,
  durationSeconds: number,
  minSeconds: number,
): SessionStep {
  return { id, title, type: "silence", durationSeconds, minSeconds, skippable: true };
}

function variantSteps(cfg: {
  settle: [number, number];
  breathe: [number, number];
  compassion: [number, number];
  integrate: [number, number];
}): SessionStep[] {
  return [
    CHECK_IN,
    timedStep("settle", "Settle", ...cfg.settle),
    timedStep("breathe", "Breathe", ...cfg.breathe),
    timedStep("compassion", "Compassion", ...cfg.compassion),
    timedStep("integrate", "Integrate", ...cfg.integrate),
    REFLECT,
  ];
}

export const HEALING_SESSION: SessionDefinition = {
  id: "healing",
  title: "Healing",
  pillarSlug: "healing-meditation",
  defaultDurationId: "standard",
  sealLabel: "Complete Practice",
  completionTitle: "Practice complete",
  completionText:
    "You made space for this moment without demanding that it become different. Carry one small form of support into what comes next.",
  completionChoiceNote: { stepId: "reflect", prefix: "Your next support:" },
  sections: [
    { id: "check-in", label: "Check In", icon: "eye", stepIds: ["check-in"] },
    { id: "settle", label: "Settle", icon: "circle", stepIds: ["settle"] },
    { id: "breathe", label: "Breathe", icon: "wind", stepIds: ["breathe"] },
    {
      id: "compassion",
      label: "Compassion",
      shortLabel: "Kindness",
      icon: "heart",
      stepIds: ["compassion"],
    },
    {
      id: "integrate",
      label: "Integrate",
      shortLabel: "Return",
      icon: "sunrise",
      stepIds: ["integrate"],
    },
    { id: "reflect", label: "Reflect", icon: "target", stepIds: ["reflect"] },
  ],
  reflectSectionLabel: "Complete",
  durationVariants: [
    {
      id: "quick",
      label: "Quick · 5 min",
      totalMinutes: 5,
      steps: variantSteps({
        settle: [45, 15],
        breathe: [60, 20],
        compassion: [120, 45],
        integrate: [45, 15],
      }),
    },
    {
      id: "standard",
      label: "Standard · 10 min",
      totalMinutes: 10,
      steps: variantSteps({
        settle: [60, 20],
        breathe: [90, 30],
        compassion: [300, 90],
        integrate: [90, 30],
      }),
    },
    {
      id: "extended",
      label: "Extended · 20 min",
      totalMinutes: 20,
      steps: variantSteps({
        settle: [120, 30],
        breathe: [180, 45],
        compassion: [600, 120],
        integrate: [180, 45],
      }),
    },
  ],
};
