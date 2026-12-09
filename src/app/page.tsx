import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { HomePage } from "@/components/site/home/home-page";

export const metadata: Metadata = {
  title: "10X Vedic — a daily Vedic practice for body, mind and spirit",
  description:
    "Guided Vedic meditation, breathing, Sandhya, sleep and more across a 48-day Mandala. Try a 5-minute meditation free — no account needed.",
  openGraph: {
    title: "10X Vedic — make room for daily practice",
    description:
      "Guided Vedic practices for body, mind and spirit. Try a 5-minute meditation free, then follow the 48-day Mandala.",
    type: "website",
  },
};

export default function Page() {
  return (
    <SiteShell>
      <HomePage />
    </SiteShell>
  );
}
