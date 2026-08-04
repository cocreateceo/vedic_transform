// Yoga Nidra on the GuidedSessionEngine.
//
// The guided scripts are the ones the bespoke NidraPractice used, re-homed
// into the traditional arc: preparation → sankalpa → rotation of awareness →
// breath awareness → integration → return. Longer variants deepen the
// rotation and integration; every variant keeps a coherent beginning,
// middle, and return. Cues are caption-first until their audio is generated.

import type { SessionCue, SessionDefinition, SessionStep } from "../engine/types";

const PREPARE: SessionStep = {
  id: "prepare",
  title: "Preparation",
  type: "instruction",
  instruction:
    "Lie on your back with your arms a little away from the body, palms up. Let the feet fall open. Cover yourself if you might get cold — the body cools as it stills.",
};

const SANKALPA: SessionStep = {
  id: "sankalpa",
  title: "Sankalpa",
  type: "instruction",
  instruction:
    "Silently form your sankalpa — one short, positive resolve in the present tense. Repeat it to yourself three times, with feeling. It stays private to you.",
};

function rotation(durationSeconds: number): SessionStep {
  // Spread the classic rotation script across whatever time the variant
  // allows — same words, more space between them in longer variants.
  const script = [
    "Settle onto your back. Let the whole body be heavy, still, and supported.",
    "Bring attention to the right hand — each finger, the palm, the back of the hand.",
    "The right arm — wrist, forearm, elbow, shoulder. Let it dissolve.",
    "The left hand — each finger, the palm, the back of the hand.",
    "The left arm — wrist, forearm, elbow, shoulder. Let it dissolve.",
    "Both legs — feet, calves, knees, thighs growing heavy.",
    "The torso — the belly rising and falling, the chest, the back.",
    "The face — jaw, lips, eyes, forehead all softening.",
  ];
  const gap = Math.floor((durationSeconds - 20) / script.length);
  const cues: SessionCue[] = script.map((text, i) => ({
    id: `rot-${i}`,
    atSeconds: 2 + i * gap,
    text,
    tone: "instruction",
  }));
  return {
    id: "rotation",
    title: "Rotation of Awareness",
    type: "silence",
    durationSeconds,
    skippable: true,
    cues,
  };
}

function breathAwareness(durationSeconds: number): SessionStep {
  return {
    id: "breath",
    title: "Breath Awareness",
    type: "silence",
    durationSeconds,
    skippable: true,
    cues: [
      {
        id: "breath-start",
        atSeconds: 2,
        text: "Become aware of the natural breath, without changing it.",
        tone: "instruction",
      },
      {
        id: "breath-count",
        atSeconds: Math.floor(durationSeconds / 2),
        text: "Begin to count the breaths backwards, silently — each exhale, one number down.",
        tone: "instruction",
      },
    ],
  };
}

function integration(durationSeconds: number): SessionStep {
  return {
    id: "integration",
    title: "Quiet Integration",
    type: "silence",
    durationSeconds,
    skippable: true,
    cues: [
      {
        id: "int-whole",
        atSeconds: 2,
        text: "The whole body at once — heavy, still, completely at rest.",
        tone: "transition",
      },
      {
        id: "int-space",
        atSeconds: Math.floor(durationSeconds / 2),
        text: "Rest in the quiet space behind the closed eyes.",
        tone: "encouragement",
      },
    ],
  };
}

function returnStep(durationSeconds: number): SessionStep {
  return {
    id: "return",
    title: "Gradual Return",
    type: "timer",
    durationSeconds,
    cues: [
      {
        id: "ret-breath",
        atSeconds: 2,
        text: "Gently sense the breath again, and the body returning.",
        tone: "transition",
      },
      {
        id: "ret-move",
        atSeconds: Math.floor(durationSeconds / 2),
        text: "Deepen the breath; small movements in the fingers and toes.",
        tone: "transition",
      },
      {
        id: "ret-open",
        atSeconds: durationSeconds - 15,
        text: "Recall your sankalpa once more. When you are ready, open the eyes. The practice is complete.",
        tone: "closing",
      },
    ],
  };
}

export const NIDRA_SESSION: SessionDefinition = {
  id: "nidra",
  title: "Yoga Nidra",
  pillarSlug: "healing-meditation",
  theme: "dark",
  background: "radial-gradient(circle at 50% 40%, #1e1b4b, #050514)",
  defaultDurationId: "20",
  sections: [
    { id: "prepare", label: "Prepare", icon: "moon", stepIds: ["prepare"] },
    { id: "sankalpa", label: "Sankalpa", icon: "target", stepIds: ["sankalpa"] },
    { id: "body-scan", label: "Body Scan", shortLabel: "Scan", icon: "activity", stepIds: ["rotation"] },
    { id: "breath", label: "Breath", icon: "wind", stepIds: ["breath"] },
    { id: "integration", label: "Integration", shortLabel: "Rest", icon: "infinity", stepIds: ["integration"] },
    { id: "return", label: "Return", icon: "sunrise", stepIds: ["return"] },
  ],
  completionTitle: "Rest complete",
  completionText: "Take your time returning. There is no hurry.",
  durationVariants: [
    {
      id: "10",
      label: "10 min",
      totalMinutes: 10,
      steps: [PREPARE, SANKALPA, rotation(300), breathAwareness(90), integration(120), returnStep(90)],
    },
    {
      id: "20",
      label: "20 min",
      totalMinutes: 20,
      steps: [PREPARE, SANKALPA, rotation(480), breathAwareness(180), integration(420), returnStep(120)],
    },
    {
      id: "30",
      label: "30 min",
      totalMinutes: 30,
      steps: [PREPARE, SANKALPA, rotation(600), breathAwareness(240), integration(840), returnStep(120)],
    },
  ],
};
