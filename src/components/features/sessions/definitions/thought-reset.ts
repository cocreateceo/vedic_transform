// Thought Reset on the GuidedSessionEngine — notice a thought, see what's
// underneath it, observe it as a mental event, reframe it in the user's OWN
// words (never rewritten by software), choose one small action, save.
//
// Tone rules baked into every line: no diagnosing, no invalidating ("this
// thought is false"), no forced positivity. The user owns the wording.
// Private text (original thought, reframe, action) lives only in the
// session UI and the journal payload.

import type { SessionDefinition, SessionStep } from "../engine/types";

const CAPTURE: SessionStep = {
  id: "capture",
  title: "Capture",
  type: "input",
  journalField: "thoughtOriginal",
  requireText: true,
  instruction:
    "What thought is taking up your attention right now? Write it as it appears — you do not need to make it sound reasonable or positive.",
  inputPlaceholder: "The thought I am noticing is…",
};

const IDENTIFY: SessionStep = {
  id: "identify",
  title: "Identify",
  type: "instruction",
  instruction:
    "What seems to be underneath this thought? Choose the closest description, or continue without selecting one.",
};

function observe(durationSeconds: number, minSeconds: number): SessionStep {
  return {
    id: "observe",
    title: "Observe",
    type: "silence",
    durationSeconds,
    minSeconds,
    requireConfirm: true,
    continueLabel: "Continue",
    skippable: true,
    instruction:
      "Notice the thought as a mental event. You do not have to argue with it, follow it, or make it disappear.",
    cues: [
      {
        id: "ob-room",
        atSeconds: Math.floor(durationSeconds / 2),
        text: "You may return your attention to the room or the sounds around you whenever internal focus feels uncomfortable.",
        tone: "encouragement",
      },
    ],
  };
}

const REFRAME: SessionStep = {
  id: "reframe",
  title: "Reframe",
  type: "input",
  journalField: "thoughtReframe",
  requireText: true,
  instruction:
    "What is a more balanced and useful way to describe this situation? A balanced statement can acknowledge what is difficult without treating the worst outcome as certain.",
  inputPlaceholder: "A more balanced way to see this is…",
};

const ACT: SessionStep = {
  id: "act",
  title: "Act",
  type: "input",
  journalField: "thoughtAction",
  instruction: "What is one small action within your control?",
  inputPlaceholder: "My next useful step is…",
  skippable: true,
  skipLabel: "Save without an action",
};

export const THOUGHT_RESET_SESSION: SessionDefinition = {
  id: "thought-reset",
  title: "Thought Reset",
  pillarSlug: "thoughts-intention",
  defaultDurationId: "5",
  sections: [
    { id: "capture", label: "Capture", icon: "circle", stepIds: ["capture"] },
    { id: "identify", label: "Identify", icon: "eye", stepIds: ["identify"] },
    { id: "observe", label: "Observe", icon: "moon", stepIds: ["observe"] },
    { id: "reframe", label: "Reframe", icon: "sparkles", stepIds: ["reframe"] },
    { id: "act", label: "Act", icon: "target", stepIds: ["act"] },
  ],
  reflectSectionLabel: "Save",
  sealLabel: "Save My Reset",
  completeWithoutSaveLabel: "Continue without saving",
  completionTitle: "Thought Reset complete",
  completionText:
    "You named the thought, found steadier wording, and chose a next step. That is the whole practice.",
  durationVariants: [
    {
      id: "3",
      label: "Quick · 3 min",
      totalMinutes: 3,
      steps: [CAPTURE, IDENTIFY, observe(25, 12), REFRAME, ACT],
    },
    {
      id: "5",
      label: "Standard · 5 min",
      totalMinutes: 5,
      steps: [CAPTURE, IDENTIFY, observe(50, 20), REFRAME, ACT],
    },
    {
      id: "10",
      label: "Extended · 10 min",
      totalMinutes: 10,
      steps: [CAPTURE, IDENTIFY, observe(100, 30), REFRAME, ACT],
    },
  ],
};
