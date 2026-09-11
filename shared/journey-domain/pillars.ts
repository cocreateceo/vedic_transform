// The eleven pillars: data only. Icons, colours and hero images live in
// the app wrapper at src/constants/pillars.ts.

export type PillarSlug =
  | "morning-initiation"
  | "nutrition-fasting"
  | "thoughts-intention"
  | "breathing-meditation"
  | "movement"
  | "healing-meditation"
  | "gratitude"
  | "sandhya-meditation"
  | "brahman-connection"
  | "divine-manifestation"
  | "sleep-optimization";

export type PillarCategory = "body" | "mind" | "spirit";

export interface PillarData {
  id: number;
  slug: PillarSlug;
  name: string;
  sanskritName: string;
  description: string;
  category: PillarCategory;
  defaultDurationMinutes: number;
  karmaPointsBase: number;
}

export const PILLAR_DATA: readonly PillarData[] = [
  { id: 1, slug: "morning-initiation", name: "5 AM Initiation", sanskritName: "Brahma Muhurta", description: "Activate clarity, discipline & emotional balance", category: "body", defaultDurationMinutes: 10, karmaPointsBase: 15 },
  { id: 2, slug: "nutrition-fasting", name: "Vedic Nutrition + Fasting", sanskritName: "Ahara Vidhi", description: "Plant-forward meals, aligned to circadian rhythm", category: "body", defaultDurationMinutes: 0, karmaPointsBase: 10 },
  { id: 3, slug: "thoughts-intention", name: "Thoughts & Intention Reset", sanskritName: "Sankalpa", description: "Replace negative patterns, build mental strength", category: "mind", defaultDurationMinutes: 5, karmaPointsBase: 12 },
  { id: 4, slug: "breathing-meditation", name: "Breathing + Meditation", sanskritName: "Pranayama", description: "Stabilize stress hormones, activate focus", category: "mind", defaultDurationMinutes: 15, karmaPointsBase: 15 },
  { id: 5, slug: "movement", name: "Movement Everyday", sanskritName: "Vyayama", description: "Yoga, walking, strength for metabolism", category: "body", defaultDurationMinutes: 30, karmaPointsBase: 12 },
  { id: 6, slug: "healing-meditation", name: "Healing Meditation", sanskritName: "Dhyana", description: "Inner rewiring through meditation", category: "mind", defaultDurationMinutes: 20, karmaPointsBase: 15 },
  { id: 7, slug: "gratitude", name: "Gratitude Practice", sanskritName: "Kritajnata", description: "Strengthen positive neural pathways", category: "mind", defaultDurationMinutes: 5, karmaPointsBase: 10 },
  { id: 8, slug: "sandhya-meditation", name: "Sandhya Meditation", sanskritName: "Sandhyavandana", description: "Align body rhythms with nature (3x daily)", category: "spirit", defaultDurationMinutes: 15, karmaPointsBase: 20 },
  { id: 9, slug: "brahman-connection", name: "Connection to Brahman", sanskritName: "Brahma Sambandha", description: "Expand consciousness, connect with universal energy", category: "spirit", defaultDurationMinutes: 10, karmaPointsBase: 15 },
  { id: 10, slug: "divine-manifestation", name: "Divine Manifestation", sanskritName: "Sankalpa Shakti", description: "Set intentions and manifest your highest goals", category: "spirit", defaultDurationMinutes: 10, karmaPointsBase: 12 },
  { id: 11, slug: "sleep-optimization", name: "Sleep Optimization", sanskritName: "Nidra", description: "Deep rest for cellular repair", category: "body", defaultDurationMinutes: 0, karmaPointsBase: 10 },
];

export const PILLAR_SLUGS: readonly PillarSlug[] = PILLAR_DATA.map((p) => p.slug);
export const TOTAL_PILLARS = PILLAR_DATA.length;

const BY_SLUG = new Map<string, PillarData>(PILLAR_DATA.map((p) => [p.slug, p]));
const BY_ID = new Map<number, PillarData>(PILLAR_DATA.map((p) => [p.id, p]));

export function isPillarSlug(value: unknown): value is PillarSlug {
  return typeof value === "string" && BY_SLUG.has(value);
}

export function getPillarData(slug: string): PillarData | undefined {
  return BY_SLUG.get(slug);
}

/**
 * Resolves the loose shapes clients send: a slug, a numeric id, or (legacy)
 * a slug under the `pillarId` key. Null when nothing matches.
 */
export function resolvePillar(input: {
  pillarId?: unknown;
  pillarSlug?: unknown;
}): PillarData | null {
  if (typeof input.pillarSlug === "string" && BY_SLUG.has(input.pillarSlug)) {
    return BY_SLUG.get(input.pillarSlug)!;
  }
  if (typeof input.pillarId === "number" && BY_ID.has(input.pillarId)) {
    return BY_ID.get(input.pillarId)!;
  }
  if (typeof input.pillarId === "string" && BY_SLUG.has(input.pillarId)) {
    return BY_SLUG.get(input.pillarId)!;
  }
  return null;
}
