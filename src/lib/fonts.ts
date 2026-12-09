import { Cormorant_Garamond, DM_Sans, DM_Serif_Text } from "next/font/google";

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
