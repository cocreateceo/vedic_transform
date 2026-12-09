// Where each pillar's "Start practicing" action leads.

/** The guided practice each pillar opens (keys understood by /sessions/?practice=). */
export const PILLAR_PRACTICE: Record<string, { key: string; label: string }> = {
  "morning-initiation": { key: "morning-routine", label: "Morning Routine" },
  "nutrition-fasting": { key: "fasting", label: "Fasting" },
  "thoughts-intention": { key: "thought-reset", label: "Thought Reset" },
  "breathing-meditation": { key: "breathing", label: "Breathing" },
  movement: { key: "movement", label: "Movement" },
  "healing-meditation": { key: "healing", label: "Healing" },
  gratitude: { key: "gratitude-practice", label: "Gratitude" },
  "sandhya-meditation": { key: "sandhya", label: "Sandhya" },
  "brahman-connection": { key: "brahman", label: "Brahman" },
  "divine-manifestation": { key: "manifestation", label: "Manifest" },
  "sleep-optimization": { key: "sleep", label: "Sleep" },
};
