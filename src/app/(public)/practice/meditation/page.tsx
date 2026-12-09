import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { GuestMeditation } from "./guest-meditation";

export const metadata = pageMetadata({
  title: "Try a 5-minute guided meditation — free, no account",
  description:
    "A guided Vedic meditation for breath and open awareness. Choose 5, 10 or 20 minutes and start now — no sign-up needed.",
  path: "/practice/meditation",
});

export default function TryMeditationPage() {
  return (
    <div className="site-wrap py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-site-mute">
        <Link href="/practice/" className="hover:underline">
          Practice
        </Link>{" "}
        <span aria-hidden="true">/</span> Meditation
      </nav>
      <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-site-line bg-site-paper px-4 py-2 text-sm text-site-ink">
        <span className="h-2 w-2 rounded-full bg-site-clay" aria-hidden="true" />
        Free to try. No account needed.
      </p>
      <div className="mx-auto max-w-3xl">
        <GuestMeditation />
      </div>
    </div>
  );
}
