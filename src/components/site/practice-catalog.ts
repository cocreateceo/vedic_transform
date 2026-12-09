// Public catalog of the 18 guided practices (2026-12 redesign kit).
// Plain data so public server pages don't import the player components.
// practice-catalog.test.ts keeps names, tokens and durations in step with
// SESSION_TABS, the app's source of truth.

export type PracticeGroup = "daily" | "more";

export interface CatalogPractice {
  /** ?practice= token understood by sessionTabForParam. */
  token: string;
  name: string;
  duration: string;
  group: PracticeGroup;
  area: "Body" | "Mind" | "Spirit";
  blurb: string;
  image?: string;
}

export const PRACTICE_CATALOG: CatalogPractice[] = [
  { token: "morning-routine", name: "Morning Routine", duration: "6–20 min", group: "daily", area: "Body", blurb: "Ease into the day with water, breath, awareness, gratitude and intention.", image: "/media/sessions/morning-routine/hero.webp" },
  { token: "fasting", name: "Fasting", duration: "16 h window", group: "daily", area: "Body", blurb: "A daily eating window that gives digestion a rest, with a timer to keep it.", image: "/media/sessions/fasting/hero.webp" },
  { token: "breathing", name: "Breathing", duration: "3–10 min", group: "daily", area: "Mind", blurb: "Guided breath patterns that move you from stressed to calm in minutes.", image: "/media/sessions/breathing/hero.webp" },
  { token: "movement", name: "Movement", duration: "15 min", group: "daily", area: "Body", blurb: "An interval session that keeps the body strong and mobile.", image: "/media/sessions/movement/hero.webp" },
  { token: "meditation", name: "Meditation", duration: "5–20 min", group: "daily", area: "Mind", blurb: "Sit quietly with a guided sequence for breath and open awareness.", image: "/media/sessions/meditation/hero.webp" },
  { token: "sandhya", name: "Sandhya", duration: "12 min", group: "daily", area: "Spirit", blurb: "Pause at dawn, noon or dusk with the Gayatri on the mala.", image: "/media/sessions/sandhya/hero.webp" },
  { token: "brahman", name: "Brahman", duration: "5–15 min", group: "daily", area: "Spirit", blurb: "A silent expansion meditation that rests attention on awareness itself.", image: "/media/sessions/brahman/hero.webp" },
  { token: "manifestation", name: "Manifest", duration: "7 min", group: "daily", area: "Spirit", blurb: "Name a sankalpa, picture it as already true, then let it go.", image: "/media/sessions/manifest/hero.webp" },
  { token: "sleep", name: "Sleep", duration: "10–30 min", group: "daily", area: "Body", blurb: "A wind-down ritual that prepares body and mind for deep rest.", image: "/media/sessions/sleep/hero.webp" },
  { token: "yoga", name: "Yoga Flow", duration: "15 min", group: "more", area: "Body", blurb: "A gentle sequence of postures linked with the breath.", image: "/media/sessions/yoga/hero.webp" },
  { token: "nidra", name: "Yoga Nidra", duration: "10–30 min", group: "more", area: "Mind", blurb: "Lie down and follow a slow body scan into deep relaxation.", image: "/media/sessions/nidra/hero.webp" },
  { token: "dinacharya", name: "Dinacharya", duration: "daily rhythm", group: "more", area: "Body", blurb: "Shape your day around the Ayurvedic daily routine.", image: "/images/site/morning-practice-960.webp" },
  { token: "mantra", name: "Mantra", duration: "11 min", group: "more", area: "Spirit", blurb: "Choose a sacred sound and repeat it to steady the mind.", image: "/media/sessions/mantra/hero.webp" },
  { token: "manasic", name: "Manasic Puja", duration: "5–10 min", group: "more", area: "Spirit", blurb: "A complete offering made in the mind, step by step.", image: "/images/pexels/pillar-sandhya-meditation.jpg" },
  { token: "dosha", name: "Dosha Quiz", duration: "3 min", group: "more", area: "Body", blurb: "Find your Ayurvedic constitution and what balances it.", image: "/images/site/journal-reflection-960.webp" },
  { token: "thought-reset", name: "Thought Reset", duration: "3–10 min", group: "more", area: "Mind", blurb: "Write down a sticky thought, watch it, and choose your response.", image: "/media/sessions/thought-reset/hero.webp" },
  { token: "gratitude-practice", name: "Gratitude", duration: "About 3–10 min", group: "more", area: "Spirit", blurb: "One to three honest reflections on what supports you.", image: "/media/sessions/gratitude/hero.webp" },
  { token: "healing", name: "Healing", duration: "About 5–20 min", group: "more", area: "Mind", blurb: "A gentle self-compassion practice for what you are carrying.", image: "/media/sessions/healing/hero.webp" },
];

/** Practices a visitor can run without an account. */
export const GUEST_PRACTICES: Record<string, string> = {
  meditation: "/practice/meditation/",
};

export function practiceHref(token: string): string {
  return GUEST_PRACTICES[token] ?? `/sessions/?practice=${token}`;
}
