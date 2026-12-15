import { Cormorant_Garamond, DM_Sans, DM_Serif_Text } from "next/font/google";
import localFont from "next/font/local";

// Ceremonial display serif for the 10x Vedic training experience.
// Import `introSerif.variable` onto a section root, then apply SERIF_CLASS
// to any heading inside it.
export const introSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-intro-serif",
  display: "swap",
});

// Tailwind arbitrary-property class (no spaces — Tailwind requirement).
export const SERIF_CLASS = "[font-family:var(--font-intro-serif),Georgia,serif]";

// Public-site typography (2026-12 redesign kit): DM Serif Text for display,
// DM Sans for text. Applied by <SiteShell>, which also points
// --font-intro-serif at DM Serif so every SERIF_CLASS heading on public
// pages follows the new type without per-page edits.

export const siteSerif = DM_Serif_Text({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-site-serif",
  display: "swap",
});

export const siteSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-site-sans",
  display: "swap",
});

// Practice library + immersive player (2026-12 practice walkthrough): Lora
// for titles, set on <body> in the root layout as --font-practice-serif. Use
// PRACTICE_SERIF_CLASS from src/lib/practice-serif.ts on headings.
// Self-hosted (Lora variable, latin subset, SIL OFL) so production builds
// don't depend on a Google Fonts fetch at build time.
export const practiceSerif = localFont({
  src: "../fonts/lora-latin-variable.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-practice-serif",
  display: "swap",
  // Only the practice screens use it; don't preload it on every page.
  preload: false,
});
