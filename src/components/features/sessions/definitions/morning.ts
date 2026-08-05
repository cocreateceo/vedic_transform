// Morning Routine on the GuidedSessionEngine — the original reference
// session, re-homed without losing what made it the reference: its six
// activities, its recorded voice for every step, and its journal saves.
//
// The six activities map 1:1 to rail sections (Wake Up → Hydrate →
// Breathwork → Awareness → Gratitude → Manifestation, with Manifestation
// spanning the intention input and the visualization timer). Variants
// scale only the timed portions — quick mornings shorten the breathwork,
// extended mornings deepen it.

import type { SessionDefinition, SessionStep } from "../engine/types";
import type { TrainerPattern } from "../engine/breath-frame";

// Morning Centering — one safe rhythm (4 · 2 · 6), holds removable. The
// standalone Breathing session offers pattern choice; the routine does not.
export const MORNING_CENTERING: TrainerPattern = {
  id: "morning-centering-4-2-6",
  title: "Morning Centering",
  timing: "4 — 2 — 6",
  description: "A gentle inhale, a soft pause, and a longer exhale.",
  purpose: "calm",
  difficulty: "beginner",
  holdsOptional: true,
  phases: [
    { name: "inhale", durationSeconds: 4, label: "Inhale", instruction: "Breathe in gently", audioSrc: "/audio/breathing/inhale.mp3", fromOpenness: 0, toOpenness: 1 },
    { name: "holdAfterInhale", durationSeconds: 2, label: "Hold softly", instruction: "No strain — exhale sooner whenever you need", audioSrc: "/audio/breathing/hold.mp3", fromOpenness: 1, toOpenness: 1 },
    { name: "exhale", durationSeconds: 6, label: "Exhale", instruction: "Release slowly", audioSrc: "/audio/breathing/exhale.mp3", fromOpenness: 1, toOpenness: 0 },
  ],
};

/** Bookends per variant duration: totals stay exactly 90/120/240 while the
 *  cycle window always holds whole 12-second cycles (6, 8, 18). */
export function breathworkBookends(durationSeconds: number): {
  prep: number;
  closing: number;
} {
  return durationSeconds === 90 ? { prep: 9, closing: 9 } : { prep: 12, closing: 12 };
}

// One shared Wake Up across all variants — an arrival, not a task: one
// breath, one affirmation, one tap. Copy stays matched to the recorded
// wake.mp3; regenerate the clip before rewording.
const WAKE: SessionStep = {
  id: "wake",
  title: "Wake Up",
  type: "instruction",
  affirmation: "I am awake and present.",
  instruction: "Take a deep breath. Feel the gift of a new day.",
  continueLabel: "I Am Present",
  layout: "split",
  enterAudioSrc: "/audio/morning/wake.mp3",
  enterAudioTranscript:
    "I am awake and present. Take a deep breath. Feel the gift of a new day.",
};

// One shared Hydrate across all variants — an untimed real-world action:
// reach for water, drink at your own pace, confirm, continue. No timer, no
// amount selector (none has ever been persisted — adding one would need an
// explicit check-in schema change first), and a respectful skip path for
// anyone without water nearby.
const HYDRATE: SessionStep = {
  id: "hydrate",
  title: "Hydrate",
  type: "instruction",
  instruction:
    "Drink a full glass of water to rehydrate your body after sleep. Take a few unhurried sips — notice the temperature, and this simple act of care.",
  layout: "split",
  continueLabel: "I Drank My Water",
  skippable: true,
  skipLabel: "Skip for now",
  enterAudioSrc: "/audio/morning/hydrate.mp3",
  // Best-effort transcript from the original recording script; verify
  // word-for-word against hydrate.mp3 before regenerating either side.
  enterAudioTranscript:
    "Drink a full glass of water to rehydrate your body after sleep. This kickstarts your metabolism and clears your mind.",
};

function breathwork(durationSeconds: number): SessionStep {
  return {
    id: "breathwork",
    title: "Breathwork",
    type: "breathing",
    durationSeconds,
    skippable: true,
    // The clock completes, then the user confirms — never yanked out of
    // the closing breath mid-moment.
    requireConfirm: true,
    continueLabel: "I Am Centered",
    enterAudioSrc: "/audio/morning/breathwork.mp3",
    // Authored once — not the same phase line repeated per cycle.
    enterAudioTranscript:
      "Sit comfortably and let your shoulders soften. This pattern repeats: inhale gently for four seconds, hold softly for two, exhale slowly for six. Keep the breath comfortable — skip the hold whenever needed. At the end, release the count and return to your natural breath.",
  };
}

// Awareness focus segments — presentation state inside ONE engine step.
// Never rail sections, never engine navigation. Proportional to the
// variant's total (longer variants add silence, not speech); integer
// rounding remainder lands in Integrate so the total stays exact.
export interface AwarenessSegment {
  id: string;
  label: string;
  text: string;
  atSeconds: number;
  durationSeconds: number;
}

const AWARENESS_SCRIPT = [
  { id: "arrive", label: "Arrive", ratio: 0.1, text: "Let your breath return to its natural rhythm. Notice this moment without trying to change it." },
  { id: "body", label: "Body", ratio: 0.2, text: "Notice where your body meets the surface beneath you. Let your jaw and shoulders be as they are." },
  { id: "breath", label: "Breath", ratio: 0.17, text: "Notice one natural inhale and one natural exhale. There is no need to control the rhythm." },
  { id: "senses", label: "Senses", ratio: 0.17, text: "Notice the nearest sound. Then allow your awareness to include a sound farther away." },
  { id: "mind", label: "Mind", ratio: 0.21, text: "Notice the thought, feeling, or quality of energy that is present. Nothing needs to be fixed." },
  { id: "integrate", label: "This Moment", ratio: 0.15, text: "Body, breath, surroundings, and mind are all part of this moment. Carry this awareness gently into your morning." },
];

export function awarenessSegments(totalSeconds: number): AwarenessSegment[] {
  let at = 0;
  return AWARENESS_SCRIPT.map((s, i) => {
    const isLast = i === AWARENESS_SCRIPT.length - 1;
    const duration = isLast
      ? totalSeconds - at
      : Math.floor(totalSeconds * s.ratio);
    const seg = { id: s.id, label: s.label, text: s.text, atSeconds: at, durationSeconds: duration };
    at += duration;
    return seg;
  });
}

function awareness(durationSeconds: number): SessionStep {
  return {
    id: "awareness",
    title: "Awareness",
    type: "silence",
    durationSeconds,
    skippable: true,
    requireConfirm: true,
    continueLabel: "I Am Aware",
    instruction:
      "Keep your eyes softly open or closed — whichever feels more comfortable. You may rest your attention on the room, the light, or the sounds around you.",
    enterAudioTranscript:
      "Let your breath return to its natural rhythm. Notice where your body meets the surface beneath you. Notice one natural inhale and one natural exhale without controlling the rhythm. Notice the nearest sound, then a sound farther away. Notice the thought, feeling, or quality of energy that is present — nothing needs to be fixed. Body, breath, surroundings, and mind are all part of this moment. Carry this awareness gently into your morning.",
    cues: [
      {
        id: "aw-start",
        atSeconds: 1,
        audioSrc: "/audio/morning/awareness.mp3",
        text: "Be still. Be present.",
        tone: "instruction",
      },
    ],
  };
}

// One shared Gratitude across variants — a private reflection, never a
// forced positivity exercise. Saved at Seal (the existing architecture),
// so the copy says so truthfully. Drafts survive refresh via StoredRun
// but are journaled only through an explicit save.
const GRATITUDE: SessionStep = {
  id: "gratitude",
  title: "Gratitude",
  type: "input",
  instruction:
    "What is one thing you genuinely appreciate right now? It can be small, ordinary, or unfinished — one honest sentence is enough. Added to your journal when you seal the routine.",
  enterAudioSrc: "/audio/morning/gratitude.mp3",
  enterAudioTranscript:
    "Bring to mind one person, moment, or simple support you appreciate. Notice why it matters to you. When you are ready, write a few words. One honest sentence is enough.",
  continueLabel: "Save My Gratitude",
  journalField: "gratitude",
  inputPlaceholder: "I appreciate…",
  skippable: true,
  skipLabel: "Skip for now",
};

// Intention: how you want to show up — within your influence, never a
// promised outcome. Skipping here skips the whole Manifestation section.
const INTENTION: SessionStep = {
  id: "intention",
  title: "Set Your Intention",
  type: "input",
  instruction:
    "How do you want to show up today? Choose something within your influence — one clear sentence is enough. Added to your journal when you seal the routine.",
  enterAudioSrc: "/audio/morning/manifestation.mp3",
  // Best-effort transcript of the existing recording — ear-check pending,
  // alongside hydrate.mp3 and gratitude.mp3.
  enterAudioTranscript: "Visualize your goal. Feel it as already real.",
  continueLabel: "Set My Intention",
  journalField: "intention",
  inputPlaceholder: "Today, I intend to…",
  skippable: true,
  skipLabel: "Skip Manifestation",
  skipScope: "section",
  // A visualization belongs to the intention it rehearsed: committing a
  // CHANGED intention resets it; an unchanged save resets nothing.
  invalidatesOnChange: ["visualize"],
  invalidateAnnouncement:
    "Intention updated. Repeat the visualization for this intention.",
};

// Visualization focus segments — presentation only, proportional to the
// variant's duration, remainder to Return.
export function visualizationSegments(totalSeconds: number): AwarenessSegment[] {
  const script = [
    { id: "arrive", label: "Arrive", ratio: 0.12, text: "Read your intention quietly. Let the words settle without forcing an image." },
    { id: "real-moment", label: "A Real Moment", ratio: 0.25, text: "Picture one ordinary moment today when this intention may matter." },
    { id: "how-you-act", label: "How You Show Up", ratio: 0.2, text: "Notice your posture, tone, pace, and attention in that moment." },
    { id: "first-step", label: "First Step", ratio: 0.25, text: "See yourself taking the smallest useful action within your control." },
    { id: "return", label: "Return", ratio: 0.18, text: "Let the image go. Keep the intention and the next step. You do not need to control every outcome." },
  ];
  let at = 0;
  return script.map((s, i) => {
    const isLast = i === script.length - 1;
    const duration = isLast ? totalSeconds - at : Math.floor(totalSeconds * s.ratio);
    const seg = { id: s.id, label: s.label, text: s.text, atSeconds: at, durationSeconds: duration };
    at += duration;
    return seg;
  });
}

function visualize(durationSeconds: number): SessionStep {
  return {
    id: "visualize",
    title: "Guided Visualization",
    type: "timer",
    durationSeconds,
    skippable: true,
    requireConfirm: true,
    continueLabel: "Carry This Intention",
    requiresStepId: "intention",
    enterAudioTranscript:
      "Read your intention quietly — let the words settle without forcing an image. Picture one ordinary moment today when this intention may matter. Notice your posture, tone, pace, and attention. See yourself taking the smallest useful action within your control. Then let the image go: keep the intention and the next step. You do not need to control every outcome.",
  };
}

const SECTIONS = [
  { id: "wake", label: "Wake Up", shortLabel: "Wake", icon: "sunrise" as const, stepIds: ["wake"] },
  { id: "hydrate", label: "Hydrate", icon: "water" as const, stepIds: ["hydrate"] },
  { id: "breathwork", label: "Breathwork", shortLabel: "Breathe", icon: "wind" as const, stepIds: ["breathwork"] },
  { id: "awareness", label: "Awareness", shortLabel: "Aware", icon: "eye" as const, stepIds: ["awareness"] },
  { id: "gratitude", label: "Gratitude", icon: "heart" as const, stepIds: ["gratitude"] },
  { id: "manifestation", label: "Manifestation", shortLabel: "Manifest", icon: "target" as const, stepIds: ["intention", "visualize"] },
];

export const MORNING_SESSION: SessionDefinition = {
  id: "morning-routine",
  title: "Morning Routine",
  pillarSlug: "morning-initiation",
  ambience: "om",
  defaultDurationId: "12",
  sections: SECTIONS,
  reflectSectionLabel: "Seal",
  completionAudioSrc: "/audio/morning/complete.mp3",
  completionTitle: "Morning Routine Complete!",
  completionText:
    "You have set a powerful intention for your day. Carry this energy with you in everything you do.",
  durationVariants: [
    {
      id: "6",
      label: "Quick · 6 min",
      totalMinutes: 6,
      steps: [WAKE, HYDRATE, breathwork(90), awareness(45), GRATITUDE, INTENTION, visualize(60)],
    },
    {
      id: "12",
      label: "Standard · 12 min",
      totalMinutes: 12,
      steps: [WAKE, HYDRATE, breathwork(120), awareness(60), GRATITUDE, INTENTION, visualize(120)],
    },
    {
      id: "20",
      label: "Extended · 20 min",
      totalMinutes: 20,
      steps: [WAKE, HYDRATE, breathwork(240), awareness(120), GRATITUDE, INTENTION, visualize(180)],
    },
  ],
};
