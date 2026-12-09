// Browse-by-intention entry points — an alternative front door into the
// program for visitors who arrive with a feeling ("I can't sleep") rather
// than a plan. Each intention opens one matching guided practice
// (/sessions/?practice=<practice>); the pillars and magazine tag stay as
// supporting context.

export interface Intention {
  key: string;
  label: string;
  tagline: string;
  pillars: string[];
  blogTag: string;
  /** Session key or slug understood by sessionTabForParam (/sessions/?practice=). */
  practice: string;
  /** Label for the card's call to action. */
  practiceLabel: string;
}

export const INTENTIONS: Intention[] = [
  {
    key: "calm",
    practice: "breathing",
    practiceLabel: "Breathing",
    label: "Calm",
    tagline: "Quiet an anxious mind with breath and stillness",
    pillars: ["Breathing + Meditation", "Sandhya Meditation"],
    blogTag: "breath",
  },
  {
    key: "sleep",
    practice: "sleep",
    practiceLabel: "Sleep Ritual",
    label: "Deep Sleep",
    tagline: "Fall asleep faster and wake genuinely rested",
    pillars: ["Sleep Optimization", "Healing Meditation"],
    blogTag: "sleep",
  },
  {
    key: "focus",
    practice: "thought-reset",
    practiceLabel: "Thought Reset",
    label: "Focus & Clarity",
    tagline: "Steady the wandering mind with mantra and intention",
    pillars: ["Thoughts & Intention Reset", "Breathing + Meditation"],
    blogTag: "mantra",
  },
  {
    key: "energy",
    practice: "morning-routine",
    practiceLabel: "Morning Routine",
    label: "Energy & Vitality",
    tagline: "Rebuild your mornings and fuel your body cleanly",
    pillars: ["5 AM Initiation", "Vedic Nutrition + Fasting"],
    blogTag: "morning routine",
  },
  {
    key: "healing",
    practice: "healing",
    practiceLabel: "Healing",
    label: "Healing",
    tagline: "Process what you carry and set it down gently",
    pillars: ["Healing Meditation", "Movement Everyday"],
    blogTag: "meditation",
  },
  {
    key: "abundance",
    practice: "gratitude-practice",
    practiceLabel: "Gratitude",
    label: "Gratitude & Abundance",
    tagline: "Shift from scarcity to appreciation, daily",
    pillars: ["Gratitude", "Divine Manifestation"],
    blogTag: "gratitude",
  },
];
