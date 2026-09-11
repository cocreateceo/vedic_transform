// The six-phase arc of the 48-day journey. One definition for the app and
// the Lambdas. UI-only fields (Tailwind tones, gradients) live in the app
// wrapper at src/lib/journey-phases.ts, never here.

export type PhaseId =
  | "foundation"
  | "cleansing"
  | "integration"
  | "expansion"
  | "manifestation"
  | "completion"
  | "completed";

export interface JourneyPhase {
  id: PhaseId;
  /** Sequential ordinal 1..6; `completed` is 7. */
  ordinal: number;
  name: string;
  /** Inclusive day range; `completed` is [49, Infinity]. */
  range: [number, number];
  description: string;
  /** Pillar slugs emphasised on the Pillars page during this phase. */
  recommendedPillars: string[];
  /** Short grounded phrase for the focus-complete card. */
  completionPhrase: string;
}

const PHASES: JourneyPhase[] = [
  {
    id: "foundation",
    ordinal: 1,
    name: "Foundation",
    range: [1, 7],
    description: "Lay down rhythm - wake, breath, hydration.",
    recommendedPillars: ["morning-initiation", "sleep-optimization"],
    completionPhrase: "Rhythm established.",
  },
  {
    id: "cleansing",
    ordinal: 2,
    name: "Cleansing",
    range: [8, 15],
    description: "Lighten the system - diet, pranayama, gratitude.",
    recommendedPillars: ["breathing-meditation", "nutrition-fasting"],
    completionPhrase: "Breath cleared.",
  },
  {
    id: "integration",
    ordinal: 3,
    name: "Integration",
    range: [16, 23],
    description: "Deepen practices, layer in healing meditation.",
    recommendedPillars: ["healing-meditation", "movement"],
    completionPhrase: "Healing deepened.",
  },
  {
    id: "expansion",
    ordinal: 4,
    name: "Expansion",
    range: [24, 31],
    description: "Sandhya, Brahman connection, sustained focus.",
    recommendedPillars: ["sandhya-meditation", "brahman-connection"],
    completionPhrase: "Awareness widened.",
  },
  {
    id: "manifestation",
    ordinal: 5,
    name: "Manifestation",
    range: [32, 41],
    description: "Channel intentions outward; teach what you know.",
    recommendedPillars: ["divine-manifestation", "gratitude"],
    completionPhrase: "Intention set.",
  },
  {
    id: "completion",
    ordinal: 6,
    name: "Completion",
    range: [42, 48],
    description: "Reflect, integrate, prepare the next mandala.",
    recommendedPillars: ["thoughts-intention", "movement"],
    completionPhrase: "Mandala complete.",
  },
];

const COMPLETED: JourneyPhase = {
  id: "completed",
  ordinal: 7,
  name: "Completed",
  range: [49, Infinity],
  description: "Mandala walked end to end.",
  recommendedPillars: [],
  completionPhrase: "Mandala walked.",
};

export const ALL_PHASES: readonly JourneyPhase[] = PHASES;

/** Phase for a 1-based day. Day <= 0 or NaN returns the first phase. */
export function getJourneyPhase(day: number): JourneyPhase {
  if (!Number.isFinite(day) || day <= 0) return PHASES[0];
  for (const p of PHASES) {
    if (day >= p.range[0] && day <= p.range[1]) return p;
  }
  return COMPLETED;
}

/** True on the first day of any phase. */
export function isPhaseTransitionDay(day: number): boolean {
  return PHASES.some((p) => p.range[0] === day);
}

/** The last day of each phase, ascending: [7, 15, 23, 31, 41, 48]. */
export function phaseLastDays(): number[] {
  return PHASES.map((p) => p.range[1]);
}
