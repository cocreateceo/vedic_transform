// Public catalog of the 18 guided practices (2026-12 redesign kit).
// Plain data so public server pages don't import the player components.
// practice-catalog.test.ts keeps names, tokens and durations in step with
// SESSION_TABS, the app's source of truth, and kind/tag/detail in step with
// the member Practice library (LIBRARY_PRACTICES), which shows the same cards.

export type PracticeGroup = "daily" | "more";

export interface CatalogPractice {
  /** ?practice= token understood by sessionTabForParam. */
  token: string;
  name: string;
  duration: string;
  group: PracticeGroup;
  /** Library group, as the member Practice library files it. */
  kind: PracticeKind;
  /** Card tag on the image: minute range, or what the practice is. */
  tag: string;
  /** Second line under the title: "N steps", or a short description. */
  detail: string;
  blurb: string;
  image?: string;
}

export type PracticeKind = "Mind" | "Body" | "Spirit" | "Rest";

/** Painted illustration shared with the member Practice library. */
const art = (token: string) => `/media/practice-library/${token}.webp`;

export const PRACTICE_CATALOG: CatalogPractice[] = [
  { token: "morning-routine", name: "Morning Routine", duration: "6–20 min", group: "daily", kind: "Body", tag: "6–20 min", detail: "6 steps", blurb: "Ease into the day with water, breath, awareness, gratitude and intention.", image: art("morning-routine") },
  { token: "fasting", name: "Fasting", duration: "16 h window", group: "daily", kind: "Body", tag: "Fasting timer", detail: "3 steps", blurb: "A daily eating window that gives digestion a rest, with a timer to keep it.", image: art("fasting") },
  { token: "breathing", name: "Breathing", duration: "3–10 min", group: "daily", kind: "Mind", tag: "3–10 min", detail: "3 steps", blurb: "Guided breath patterns that move you from stressed to calm in minutes.", image: art("breathing") },
  { token: "movement", name: "Movement", duration: "15 min", group: "daily", kind: "Body", tag: "Interval circuit", detail: "8 steps", blurb: "An interval session that keeps the body strong and mobile.", image: art("movement") },
  { token: "meditation", name: "Meditation", duration: "5–20 min", group: "daily", kind: "Mind", tag: "5–20 min", detail: "5 steps", blurb: "Sit quietly with a guided sequence for breath and open awareness.", image: art("meditation") },
  { token: "sandhya", name: "Sandhya", duration: "12 min", group: "daily", kind: "Spirit", tag: "12 min", detail: "4 steps", blurb: "Pause at dawn, noon or dusk with the Gayatri on the mala.", image: art("sandhya") },
  { token: "brahman", name: "Brahman", duration: "5–15 min", group: "daily", kind: "Spirit", tag: "5–15 min", detail: "5 steps", blurb: "A silent expansion meditation that rests attention on awareness itself.", image: art("brahman") },
  { token: "manifestation", name: "Manifest", duration: "7 min", group: "daily", kind: "Mind", tag: "Self-paced", detail: "3 steps", blurb: "Name a sankalpa, picture it as already true, then let it go.", image: art("manifestation") },
  { token: "sleep", name: "Sleep", duration: "10–30 min", group: "daily", kind: "Rest", tag: "10–30 min", detail: "5 steps", blurb: "A wind-down ritual that prepares body and mind for deep rest.", image: art("sleep") },
  { token: "yoga", name: "Yoga Flow", duration: "15 min", group: "more", kind: "Body", tag: "8 poses", detail: "8 steps", blurb: "A gentle sequence of postures linked with the breath.", image: art("yoga") },
  { token: "nidra", name: "Yoga Nidra", duration: "10–30 min", group: "more", kind: "Rest", tag: "10–30 min", detail: "6 steps", blurb: "Lie down and follow a slow body scan into deep relaxation.", image: art("nidra") },
  { token: "dinacharya", name: "Dinacharya", duration: "daily rhythm", group: "more", kind: "Body", tag: "Checklist", detail: "7 steps", blurb: "Shape your day around the Ayurvedic daily routine.", image: art("dinacharya") },
  { token: "mantra", name: "Mantra", duration: "11 min", group: "more", kind: "Spirit", tag: "Mala counter", detail: "3 steps", blurb: "Choose a sacred sound and repeat it to steady the mind.", image: art("mantra") },
  { token: "manasic", name: "Manasic Puja", duration: "5–10 min", group: "more", kind: "Spirit", tag: "5–10 min", detail: "8 steps", blurb: "A complete offering made in the mind, step by step.", image: art("manasic") },
  { token: "dosha", name: "Dosha Quiz", duration: "3 min", group: "more", kind: "Mind", tag: "8 questions", detail: "Self-reflection", blurb: "Find your Ayurvedic constitution and what balances it.", image: art("dosha") },
  { token: "thought-reset", name: "Thought Reset", duration: "3–10 min", group: "more", kind: "Mind", tag: "3–10 min", detail: "5 steps", blurb: "Write down a sticky thought, watch it, and choose your response.", image: art("thought-reset") },
  { token: "gratitude-practice", name: "Gratitude", duration: "About 3–10 min", group: "more", kind: "Mind", tag: "3–10 min", detail: "4 steps", blurb: "One to three honest reflections on what supports you.", image: art("gratitude-practice") },
  { token: "healing", name: "Healing", duration: "About 5–20 min", group: "more", kind: "Rest", tag: "5–20 min", detail: "6 steps", blurb: "A gentle self-compassion practice for what you are carrying.", image: art("healing") },
];

/** Practices a visitor can run without an account. */
export const GUEST_PRACTICES: Record<string, string> = {
  meditation: "/practice/meditation/",
};

export function practiceHref(token: string): string {
  return GUEST_PRACTICES[token] ?? `/sessions/?practice=${token}`;
}
