// Sleep wind-down on the GuidedSessionEngine.
//
// The seven-item evening ritual from the bespoke SleepPractice survives as a
// checklist step, then the practice becomes what the checklist only pointed
// at: slow breathing, physical release, and a progressive relaxation whose
// voice grows less frequent as sleep approaches. Dark theme, gentle
// completion — no bright celebration at bedtime.
//
// Deliberately not carried over: the bed/wake time picker (it only computed
// an hours figure); it can return as a proper sleep-schedule feature later.

import type { SessionDefinition, SessionStep } from "../engine/types";

const RITUAL: SessionStep = {
  id: "ritual",
  title: "Evening Ritual",
  type: "checklist",
  instruction: "Tick each item as you prepare the body and the room for rest.",
  skippable: true,
  items: [
    { label: "Screens off", detail: "Phones, TVs, laptops — at least 60 min before bed." },
    { label: "Warm milk + nutmeg", detail: "A teaspoon of ghee + a pinch of nutmeg in warm milk." },
    { label: "Dim the lights", detail: "Candle or salt lamp only after 9 PM." },
    { label: "Foot massage", detail: "2-min self-massage with warm sesame oil." },
    { label: "Gratitude journal", detail: "Three things from today. Close the book." },
    { label: "Prepare the bed", detail: "Cool, dark, quiet. Tomorrow's worries stay outside." },
    { label: "Right-side sleep", detail: "Lie on your right side first — opens the lunar nadi." },
  ],
};

function slowBreathing(durationSeconds: number): SessionStep {
  return {
    id: "breathing",
    title: "Slow Breathing",
    type: "breathing",
    durationSeconds,
    skippable: true,
    breath: { inhaleSeconds: 4, exhaleSeconds: 6 },
    cues: [
      {
        id: "br-start",
        atSeconds: 2,
        text: "Breathe in for four… out for six. The long exhale tells the body it is safe to rest.",
        tone: "instruction",
      },
    ],
  };
}

function release(durationSeconds: number): SessionStep {
  return {
    id: "release",
    title: "Release",
    type: "timer",
    durationSeconds,
    skippable: true,
    cues: [
      {
        id: "rel-jaw",
        atSeconds: 2,
        text: "Unclench the jaw. Let the tongue rest soft in the mouth.",
        tone: "instruction",
      },
      {
        id: "rel-shoulders",
        atSeconds: Math.floor(durationSeconds * 0.45),
        text: "Drop the shoulders away from the ears. Let the arms grow heavy.",
        tone: "instruction",
      },
      {
        id: "rel-eyes",
        atSeconds: Math.floor(durationSeconds * 0.8),
        text: "Soften the eyes behind closed lids.",
        tone: "instruction",
      },
    ],
  };
}

function relaxation(durationSeconds: number): SessionStep {
  // The voice thins out on purpose: cues cluster early, then leave longer
  // and longer silence as sleep approaches.
  return {
    id: "relaxation",
    title: "Body Relaxation",
    type: "silence",
    durationSeconds,
    skippable: true,
    cues: [
      {
        id: "rex-feet",
        atSeconds: 5,
        text: "Feel the feet grow warm and heavy.",
        tone: "instruction",
      },
      {
        id: "rex-legs",
        atSeconds: Math.floor(durationSeconds * 0.2),
        text: "The heaviness rises through the legs… the hips… the belly.",
        tone: "instruction",
      },
      {
        id: "rex-sink",
        atSeconds: Math.floor(durationSeconds * 0.5),
        text: "Let the whole body sink into the bed.",
        tone: "encouragement",
      },
    ],
  };
}

function goodnight(durationSeconds: number): SessionStep {
  return {
    id: "goodnight",
    title: "Goodnight",
    type: "transition",
    durationSeconds,
    cues: [
      {
        id: "gn",
        atSeconds: 2,
        text: "Rest now. If you're still awake at the end, simply stay as you are and let sleep come.",
        tone: "closing",
      },
    ],
  };
}

export const SLEEP_SESSION: SessionDefinition = {
  id: "sleep",
  title: "Sleep Wind-Down",
  pillarSlug: "sleep-optimization",
  theme: "dark",
  background: "linear-gradient(180deg, #1e1b4b 0%, #050514 100%)",
  defaultDurationId: "10",
  sections: [
    { id: "prepare", label: "Prepare", icon: "book", stepIds: ["ritual"] },
    { id: "breathe", label: "Breathe", icon: "wind", stepIds: ["breathing"] },
    { id: "release", label: "Release Body", shortLabel: "Release", icon: "activity", stepIds: ["release"] },
    { id: "drift", label: "Drift", icon: "moon", stepIds: ["relaxation"] },
    { id: "rest", label: "Rest", icon: "moon", stepIds: ["goodnight"], canRevisit: false },
  ],
  reflectSectionLabel: "Seal",
  completionTitle: "Sleep well",
  completionText: "The day is complete. Seal the session and put the screen away.",
  durationVariants: [
    {
      id: "10",
      label: "10 min",
      totalMinutes: 10,
      steps: [RITUAL, slowBreathing(180), release(120), relaxation(270), goodnight(30)],
    },
    {
      id: "20",
      label: "20 min",
      totalMinutes: 20,
      steps: [RITUAL, slowBreathing(300), release(180), relaxation(660), goodnight(60)],
    },
    {
      id: "30",
      label: "30 min",
      totalMinutes: 30,
      steps: [RITUAL, slowBreathing(360), release(240), relaxation(1140), goodnight(60)],
    },
  ],
};
