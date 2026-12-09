import type { CSSProperties, ReactNode } from "react";
import { siteSans, siteSerif } from "@/lib/fonts";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";

/**
 * Frame for every public page: kit typography, header, footer.
 * Re-pointing --font-intro-serif means existing SERIF_CLASS headings on the
 * older public pages pick up DM Serif without per-page edits.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${siteSerif.variable} ${siteSans.variable} site-public min-h-screen bg-site-canvas text-site-ink`}
      style={
        {
          "--font-intro-serif": "var(--font-site-serif)",
          fontFamily: "var(--font-site-sans), Arial, sans-serif",
        } as CSSProperties
      }
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded focus:bg-site-paper focus:px-4 focus:py-3"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
