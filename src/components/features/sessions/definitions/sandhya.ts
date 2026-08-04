// Sandhya on the GuidedSessionEngine.
//
// The tap-driven 108-bead Gayatri mala (see ../sandhya-mala.tsx) is the heart
// and survives untouched as a custom step. The engine wraps it in what the
// bespoke version lacked: a settling breath before the japa and a quiet
// reflection after, so the mantra lands in a still mind instead of starting
// cold. One variant — a full mala is a full mala.

import type { SessionDefinition } from "../engine/types";

export const SANDHYA_SESSION: SessionDefinition = {
  id: "sandhya",
  title: "Sandhya",
  pillarSlug: "sandhya-meditation",
  theme: "dark",
  background: "linear-gradient(135deg, #5B2C6F, #E67E22)",
  defaultDurationId: "full",
  sections: [
    { id: "prepare", label: "Prepare", icon: "sunrise", stepIds: ["arrival"] },
    { id: "center", label: "Center", icon: "wind", stepIds: ["settle"] },
    { id: "mantra", label: "Mantra", icon: "music", stepIds: ["mala"], canRevisit: false },
    { id: "silence", label: "Silence", icon: "moon", stepIds: ["reflect"] },
  ],
  reflectSectionLabel: "Close",
  completionTitle: "Sandhya complete",
  completionText: "The juncture is honoured. Carry its steadiness into the day.",
  durationVariants: [
    {
      id: "full",
      label: "Full mala · 108",
      totalMinutes: 12,
      steps: [
        {
          id: "arrival",
          title: "Take Your Seat",
          type: "instruction",
          instruction:
            "Sit facing the direction of your juncture — east at dawn, north at noon, west at dusk. Spine tall, eyes soft. If you have water, a small sip to begin.",
        },
        {
          id: "settle",
          title: "Settle the Breath",
          type: "timer",
          durationSeconds: 60,
          skippable: true,
          cues: [
            {
              id: "settle-start",
              atSeconds: 2,
              text: "Close the eyes. Take three slow breaths, letting each exhale be longer than the inhale.",
              tone: "instruction",
            },
            {
              id: "settle-brow",
              atSeconds: 35,
              text: "Bring gentle attention to the space between the brows, and keep it there through the japa.",
              tone: "instruction",
            },
          ],
        },
        {
          id: "mala",
          title: "Gayatri Japa",
          type: "custom",
        },
        {
          id: "reflect",
          title: "Sit With the Vibration",
          type: "silence",
          durationSeconds: 60,
          skippable: true,
          cues: [
            {
              id: "reflect-still",
              atSeconds: 2,
              text: "Let the mantra go. Sit quietly with the vibration it leaves behind.",
              tone: "closing",
            },
          ],
        },
      ],
    },
  ],
};
