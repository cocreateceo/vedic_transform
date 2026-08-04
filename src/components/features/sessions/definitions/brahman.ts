// Brahman Connection on the GuidedSessionEngine.
//
// The three-phase silent expansion (expanding → infinite → returning) keeps
// its concentric-rings visual via step renderers in brahman-session.tsx.
// What's new: a contemplative question to arrive with, duration choices
// where the longer sits earn their length through more silence in the
// infinite phase, and an optional closing reflection.

import type { SessionDefinition, SessionStep } from "../engine/types";

const ARRIVAL: SessionStep = {
  id: "arrival",
  title: "Arrive",
  type: "instruction",
  instruction:
    "Sit comfortably and close your eyes. Before the practice begins, ask silently — who is aware of these thoughts? Hold the question lightly; it needs no answer.",
};

const REFLECT: SessionStep = {
  id: "reflect",
  title: "Reflection",
  type: "reflection",
  skippable: true,
  instruction:
    "In a few words, if any come — what remained when everything else dissolved?",
  inputPlaceholder: "Optional — a word or a sentence…",
};

function expanding(durationSeconds: number): SessionStep {
  return {
    id: "expanding",
    title: "Expanding",
    type: "timer",
    durationSeconds,
    cues: [
      {
        id: "exp-start",
        atSeconds: 2,
        text: "With each breath, let the edges of the body soften and spread.",
        tone: "instruction",
      },
    ],
  };
}

function infinite(durationSeconds: number): SessionStep {
  const cues = [
    {
      id: "inf-start",
      atSeconds: 2,
      text: "Rest as the awareness in which everything appears.",
      tone: "transition" as const,
    },
  ];
  if (durationSeconds >= 300) {
    cues.push({
      id: "inf-mid",
      atSeconds: Math.floor(durationSeconds / 2),
      text: "Nothing to hold. Nothing to do.",
      tone: "transition" as const,
    });
  }
  return {
    id: "infinite",
    title: "Infinite",
    type: "silence",
    durationSeconds,
    skippable: true,
    cues,
  };
}

function returning(durationSeconds: number): SessionStep {
  return {
    id: "returning",
    title: "Returning",
    type: "timer",
    durationSeconds,
    cues: [
      {
        id: "ret-start",
        atSeconds: 2,
        text: "Gently gather awareness back to the breath, and the breath back to the body.",
        tone: "transition",
      },
      {
        id: "ret-ground",
        atSeconds: Math.max(5, durationSeconds - 15),
        text: "Feel the weight of the body and the ground beneath you. Open the eyes when ready.",
        tone: "closing",
      },
    ],
  };
}

export const BRAHMAN_SESSION: SessionDefinition = {
  id: "brahman",
  title: "Brahman Connection",
  pillarSlug: "brahman-connection",
  theme: "dark",
  background: "radial-gradient(circle at 50% 50%, #1e1b4b, #050514)",
  defaultDurationId: "5",
  sections: [
    { id: "arrive", label: "Arrive", icon: "lotus", stepIds: ["arrival"] },
    { id: "expand", label: "Expand", icon: "sparkles", stepIds: ["expanding"] },
    { id: "infinite", label: "Infinite", icon: "infinity", stepIds: ["infinite"] },
    { id: "return", label: "Return", icon: "sunrise", stepIds: ["returning"] },
    { id: "reflect", label: "Reflect", icon: "book", stepIds: ["reflect"] },
  ],
  reflectSectionLabel: "Complete",
  completionTitle: "Namaste",
  completionText: "The connection was never absent — only unnoticed.",
  durationVariants: [
    {
      id: "5",
      label: "5 min",
      totalMinutes: 5,
      steps: [ARRIVAL, expanding(60), infinite(180), returning(60), REFLECT],
    },
    {
      id: "10",
      label: "10 min",
      totalMinutes: 10,
      steps: [ARRIVAL, expanding(90), infinite(390), returning(120), REFLECT],
    },
    {
      id: "15",
      label: "15 min",
      totalMinutes: 15,
      steps: [ARRIVAL, expanding(120), infinite(660), returning(120), REFLECT],
    },
  ],
};
