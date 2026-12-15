import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { INTENTIONS } from "@/data/intentions";
import { PRACTICE_CATALOG } from "@/components/site/practice-catalog";
import { PracticeCard } from "@/components/site/practice-card";
import { SIGNUP_HREF, TRY_PRACTICE_HREF } from "@/components/site/site-nav";

export const metadata = pageMetadata({
  title: "Guided Vedic practices — meditation, breathing, sleep and more",
  description:
    "18 guided practices for body, mind and spirit: meditation, breathing, Sandhya, sleep, yoga nidra, mantra and more. Try a meditation free, no account needed.",
  path: "/practice",
});

const SIZES = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

export default function PracticePage() {
  const daily = PRACTICE_CATALOG.filter((p) => p.group === "daily");
  const more = PRACTICE_CATALOG.filter((p) => p.group === "more");
  return (
    <div className="site-wrap pb-16 pt-10 sm:pt-14">
      <header className="max-w-2xl">
        <p className="site-eyebrow">Practice</p>
        <h1 className="site-display mt-2 text-[clamp(40px,5vw,64px)] text-site-ink">
          Guided practices for every part of the day.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-site-mute">
          Each practice guides you step by step with voice, timer and captions.
          Start with a meditation now, or create a free account to open all 18
          and record your progress.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={TRY_PRACTICE_HREF} className="site-btn site-btn-primary">
            Try a 5-minute meditation →
          </Link>
          <Link href={SIGNUP_HREF} className="site-btn site-btn-outline">
            Create a free account
          </Link>
        </div>
      </header>

      <section aria-labelledby="by-intention" className="mt-14">
        <h2 id="by-intention" className="site-display text-3xl text-site-ink">
          Start from how you feel
        </h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {INTENTIONS.map((i) => (
            <li key={i.key}>
              <Link
                href={`/sessions/?practice=${i.practice}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-site-line bg-site-paper px-4 py-2 text-sm font-semibold text-site-ink hover:border-site-clay"
              >
                {i.label} <span className="font-normal text-site-mute">· {i.practiceLabel}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="daily" className="mt-14">
        <h2 id="daily" className="site-display text-3xl text-site-ink">
          The daily practices
        </h2>
        <p className="mt-2 max-w-2xl text-site-mute">
          The nine practices at the heart of the 48-day Mandala.
        </p>
        <div className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {daily.map((p) => (
            <PracticeCard key={p.token} practice={p} sizes={SIZES} />
          ))}
        </div>
      </section>

      <section aria-labelledby="more" className="mt-14">
        <h2 id="more" className="site-display text-3xl text-site-ink">
          More practices and tools
        </h2>
        <div className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((p) => (
            <PracticeCard key={p.token} practice={p} sizes={SIZES} />
          ))}
        </div>
      </section>

      <section className="mt-14 rounded-md border border-site-line bg-site-paper p-6 sm:p-8">
        <h2 className="site-display text-2xl text-site-ink">Want your own sequence?</h2>
        <p className="mt-2 max-w-2xl text-site-mute">
          Anukrama is a companion timer for building and timing your own practice sequence.
        </p>
        <a href="https://bodepudi.com/anukrama/" target="_blank" rel="noopener noreferrer" className="site-link mt-4">
          Explore Anukrama ↗<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </section>
    </div>
  );
}
