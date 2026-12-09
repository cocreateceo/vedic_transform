import Link from "next/link";
import Image from "next/image";
import { pageMetadata } from "@/lib/seo";
import { TRAINING_CHAPTERS } from "@/data/training-book";
import { SIGNUP_HREF } from "@/components/site/site-nav";

export const metadata = pageMetadata({
  title: "Learn — the free 10x Vedic course, articles and tools",
  description:
    "A free self-paced course in Vedic transformation, plus articles, a dosha quiz, the daily Panchang and the 11 pillars of practice.",
  path: "/learn",
});

const RESOURCES = [
  { href: "/blog/", title: "Articles", text: "Essays on breath, sleep, mantra, morning routine and the tradition." },
  { href: "/dosha-test/", title: "Dosha quiz", text: "Twelve questions to find your Ayurvedic constitution." },
  { href: "/panchang/", title: "Daily Panchang", text: "Today's tithi, nakshatra and auspicious times." },
  { href: "/pillars-overview/", title: "The 11 pillars", text: "The Body, Mind and Spirit practices behind the program." },
];

export default function LearnPage() {
  const chapters = [...TRAINING_CHAPTERS].sort((a, b) => a.number - b.number);
  const published = chapters.filter((c) => c.status === "published");
  const upcoming = chapters.filter((c) => c.status !== "published");
  return (
    <div className="pb-16">
      <section className="site-wrap pt-6">
        <div className="relative isolate overflow-hidden rounded-md bg-site-navy text-[#fff9eb]">
          <picture className="absolute inset-0 -z-20">
            <source media="(max-width: 600px)" srcSet="/images/site/learning-library-mobile.webp" />
            <img
              src="/images/site/learning-library-960.webp"
              srcSet="/images/site/learning-library-640.webp 640w, /images/site/learning-library-960.webp 960w, /images/site/learning-library-1600.webp 1600w"
              sizes="100vw"
              width={1600}
              height={900}
              alt=""
              className="h-full w-full object-cover"
              style={{ objectPosition: "52% 50%" }}
            />
          </picture>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#102521f2] via-[#152721cc] to-[#14262033]" />
          <div className="max-w-xl px-6 py-14 sm:px-14 sm:py-20">
            <p className="site-eyebrow !text-[#f2d29f]">Learn</p>
            <h1 className="site-display mt-2 text-[clamp(40px,5vw,64px)]">Study the tradition at your own pace.</h1>
            <p className="mt-4 text-lg leading-relaxed text-[#f9f4e8]">
              The 10x Vedic course is free. Each chapter teaches an idea, then
              hands you a practice and a reflection to make it your own.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/training/${published[0]?.slug ?? "introduction"}/`} className="site-btn site-btn-light">
                Read the introduction →
              </Link>
              <Link href={SIGNUP_HREF} className="site-btn site-btn-ghost">
                Create a free account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="course" className="site-wrap mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="site-eyebrow">Free course</p>
            <h2 id="course" className="site-display mt-1 text-[clamp(30px,3.2vw,44px)] text-site-ink">
              10x Vedic Transformation
            </h2>
          </div>
          <p className="text-sm text-site-mute">
            {published.length} published · {upcoming.length} in writing
          </p>
        </div>
        <p className="mt-2 max-w-2xl text-site-mute">
          Chapters open in the app. Sign in or create a free account and you
          will land on the chapter you chose.
        </p>
        <ol className="mt-6 divide-y divide-site-line border-y border-site-line">
          {chapters.map((c) => {
            const isPublished = c.status === "published";
            const label = c.number === 0 ? "Introduction" : `Chapter ${c.number}`;
            const body = (
              <>
                <span className="w-28 shrink-0 text-xs font-bold uppercase tracking-[0.12em] text-site-mute">{label}</span>
                <span className="flex-1">
                  <span className="block font-semibold text-site-ink">{c.title}</span>
                  {c.subtitle && <span className="block text-sm text-site-mute">{c.subtitle}</span>}
                </span>
                <span className={isPublished ? "text-sm font-semibold text-site-clay-text" : "text-sm text-site-mute"}>
                  {isPublished ? "Read →" : "In writing"}
                </span>
              </>
            );
            return (
              <li key={c.slug}>
                {isPublished ? (
                  <Link href={`/training/${c.slug}/`} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-4 hover:bg-site-paper sm:flex-nowrap">
                    {body}
                  </Link>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1 py-4 opacity-80 sm:flex-nowrap">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="resources" className="site-wrap mt-14">
        <h2 id="resources" className="site-display text-3xl text-site-ink">
          Read, assess and explore
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {RESOURCES.map((r) => (
            <Link key={r.href} href={r.href} className="rounded-md border border-site-line bg-site-paper p-5 hover:border-site-clay">
              <h3 className="site-display text-2xl text-site-ink">{r.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-site-mute">{r.text}</p>
              <span className="site-link mt-4">Open →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="site-wrap mt-14 grid items-center gap-8 rounded-md border border-site-line bg-site-paper p-6 sm:p-8 lg:grid-cols-[1fr_1.2fr]">
        <Image
          src="/images/site/journal-reflection-960.webp"
          alt="An open journal, a pen and a copper cup on a sunlit desk."
          width={960}
          height={540}
          sizes="(max-width: 1024px) 100vw, 40vw"
          className="h-auto w-full rounded"
          loading="lazy"
        />
        <div>
          <h2 className="site-display text-3xl text-site-ink">Learning sticks when you practice it.</h2>
          <p className="mt-3 text-site-mute">
            Members get guided practices, a private journal and a 48-day plan
            that ties each lesson to something you do that day.
          </p>
          <Link href={SIGNUP_HREF} className="site-btn site-btn-primary mt-5">
            Start your free 48-day plan
          </Link>
        </div>
      </section>
    </div>
  );
}
