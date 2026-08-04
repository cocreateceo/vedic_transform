// Meditation on the GuidedSessionEngine — the engine's proving ground.
//
// Structure follows the classic arc: arrival → breath anchoring → body
// awareness → open awareness (silence) → closing. Longer variants earn their
// length through longer silence, not proportionally more talking.
//
// Voice audio: the four /audio/meditation/*.mp3 files already recorded with
// the project voice are reused where the script matches. Cues without an
// audioSrc render as synchronized captions until their audio is generated —
// the scripts below are the exact lines to record.

import type { SessionDefinition } from "../engine/types";

const ARRIVAL = {
  id: "arrival",
  title: "Arrive",
  type: "instruction" as const,
  instruction:
    "Sit comfortably with your spine tall and shoulders soft. Rest your hands in your lap. Close your eyes, or lower your gaze.",
};

export const MEDITATION_SESSION: SessionDefinition = {
  id: "meditation",
  title: "Meditation",
  pillarSlug: "healing-meditation",
  ambience: "drone",
  defaultDurationId: "10",
  sections: [
    { id: "arrive", label: "Arrive", icon: "lotus", stepIds: ["arrival"] },
    { id: "breath", label: "Breath", icon: "wind", stepIds: ["anchor"] },
    { id: "body", label: "Body Awareness", shortLabel: "Body", icon: "eye", stepIds: ["body"] },
    { id: "open", label: "Open Awareness", shortLabel: "Open", icon: "infinity", stepIds: ["open"] },
    { id: "return", label: "Return", icon: "sunrise", stepIds: ["closing"] },
  ],
  durationVariants: [
    {
      id: "5",
      label: "5 min",
      totalMinutes: 5,
      steps: [
        ARRIVAL,
        {
          id: "anchor",
          title: "Breath Anchor",
          type: "timer",
          durationSeconds: 120,
          cues: [
            {
              id: "start",
              atSeconds: 1,
              audioSrc: "/audio/meditation/start.mp3",
              text: "Settle in. Let your breath find its own natural rhythm.",
              tone: "instruction",
            },
            {
              id: "wander",
              atSeconds: 65,
              text: "When the mind wanders, gently return to the breath. That return is the practice.",
              tone: "encouragement",
            },
          ],
        },
        {
          id: "open",
          title: "Open Awareness",
          type: "silence",
          durationSeconds: 150,
          skippable: true,
          cues: [
            {
              id: "open-start",
              atSeconds: 2,
              text: "Now let go of the breath as an anchor. Rest in open awareness — nothing to do, nowhere to go.",
              tone: "transition",
            },
            {
              id: "midway",
              atSeconds: 75,
              audioSrc: "/audio/meditation/midway.mp3",
              text: "Halfway there. Soften a little more.",
              tone: "encouragement",
            },
            {
              id: "one-minute",
              atSeconds: 90,
              audioSrc: "/audio/meditation/one-minute.mp3",
              text: "One minute remains. Stay with this stillness.",
              tone: "transition",
            },
          ],
        },
        {
          id: "closing",
          title: "Closing",
          type: "timer",
          durationSeconds: 30,
          cues: [
            {
              id: "close",
              atSeconds: 1,
              audioSrc: "/audio/meditation/closing.mp3",
              text: "Slowly deepen your breath. Wiggle your fingers and toes, and when you're ready, open your eyes.",
              tone: "closing",
            },
          ],
        },
      ],
    },
    {
      id: "10",
      label: "10 min",
      totalMinutes: 10,
      steps: [
        ARRIVAL,
        {
          id: "anchor",
          title: "Breath Anchor",
          type: "timer",
          durationSeconds: 180,
          cues: [
            {
              id: "start",
              atSeconds: 1,
              audioSrc: "/audio/meditation/start.mp3",
              text: "Settle in. Let your breath find its own natural rhythm.",
              tone: "instruction",
            },
            {
              id: "wander",
              atSeconds: 90,
              text: "When the mind wanders, gently return to the breath. That return is the practice.",
              tone: "encouragement",
            },
          ],
        },
        {
          id: "body",
          title: "Body Awareness",
          type: "timer",
          durationSeconds: 120,
          skippable: true,
          cues: [
            {
              id: "body-start",
              atSeconds: 2,
              text: "Bring your attention to the body. Notice your shoulders — let them drop.",
              tone: "instruction",
            },
            {
              id: "body-jaw",
              atSeconds: 55,
              text: "Soften the jaw. Unclench anything that is holding.",
              tone: "instruction",
            },
            {
              id: "body-belly",
              atSeconds: 100,
              text: "Feel the belly rise and fall, all on its own.",
              tone: "instruction",
            },
          ],
        },
        {
          id: "open",
          title: "Open Awareness",
          type: "silence",
          durationSeconds: 240,
          skippable: true,
          cues: [
            {
              id: "open-start",
              atSeconds: 2,
              text: "Now rest in open awareness — nothing to do, nowhere to go.",
              tone: "transition",
            },
            {
              id: "midway",
              atSeconds: 120,
              audioSrc: "/audio/meditation/midway.mp3",
              text: "Halfway there. Soften a little more.",
              tone: "encouragement",
            },
            {
              id: "one-minute",
              atSeconds: 180,
              audioSrc: "/audio/meditation/one-minute.mp3",
              text: "One minute remains in this stillness.",
              tone: "transition",
            },
          ],
        },
        {
          id: "closing",
          title: "Closing",
          type: "timer",
          durationSeconds: 60,
          cues: [
            {
              id: "close",
              atSeconds: 1,
              audioSrc: "/audio/meditation/closing.mp3",
              text: "Slowly deepen your breath. Wiggle your fingers and toes, and when you're ready, open your eyes.",
              tone: "closing",
            },
            {
              id: "carry",
              atSeconds: 40,
              text: "Carry this steadiness into whatever comes next.",
              tone: "closing",
            },
          ],
        },
      ],
    },
    {
      id: "20",
      label: "20 min",
      totalMinutes: 20,
      steps: [
        ARRIVAL,
        {
          id: "anchor",
          title: "Breath Anchor",
          type: "timer",
          durationSeconds: 240,
          cues: [
            {
              id: "start",
              atSeconds: 1,
              audioSrc: "/audio/meditation/start.mp3",
              text: "Settle in. Let your breath find its own natural rhythm.",
              tone: "instruction",
            },
            {
              id: "wander",
              atSeconds: 120,
              text: "When the mind wanders, gently return to the breath. That return is the practice.",
              tone: "encouragement",
            },
          ],
        },
        {
          id: "body",
          title: "Body Awareness",
          type: "timer",
          durationSeconds: 180,
          skippable: true,
          cues: [
            {
              id: "body-start",
              atSeconds: 2,
              text: "Bring your attention to the body. Notice your shoulders — let them drop.",
              tone: "instruction",
            },
            {
              id: "body-jaw",
              atSeconds: 80,
              text: "Soften the jaw. Unclench anything that is holding.",
              tone: "instruction",
            },
            {
              id: "body-belly",
              atSeconds: 150,
              text: "Feel the belly rise and fall, all on its own.",
              tone: "instruction",
            },
          ],
        },
        {
          id: "open",
          title: "Open Awareness",
          type: "silence",
          durationSeconds: 660,
          skippable: true,
          cues: [
            {
              id: "open-start",
              atSeconds: 2,
              text: "Now rest in open awareness — nothing to do, nowhere to go.",
              tone: "transition",
            },
            {
              id: "encourage",
              atSeconds: 300,
              text: "You are doing nothing — and that is the practice.",
              tone: "encouragement",
            },
            {
              id: "one-minute",
              atSeconds: 600,
              audioSrc: "/audio/meditation/one-minute.mp3",
              text: "One minute remains in this stillness.",
              tone: "transition",
            },
          ],
        },
        {
          id: "closing",
          title: "Closing",
          type: "timer",
          durationSeconds: 120,
          cues: [
            {
              id: "close",
              atSeconds: 1,
              audioSrc: "/audio/meditation/closing.mp3",
              text: "Slowly deepen your breath. Wiggle your fingers and toes, and when you're ready, open your eyes.",
              tone: "closing",
            },
            {
              id: "carry",
              atSeconds: 90,
              text: "Carry this steadiness into whatever comes next.",
              tone: "closing",
            },
          ],
        },
      ],
    },
  ],
};
