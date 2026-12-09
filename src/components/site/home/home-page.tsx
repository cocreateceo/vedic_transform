import Link from "next/link";
import { PILLARS } from "@/constants/pillars";
import { INTENTIONS } from "@/data/intentions";
import { FAQ_DATA } from "@/data/faq";
import { PRACTICE_CATALOG } from "@/components/site/practice-catalog";
import { PracticeCard } from "@/components/site/practice-card";
import { SIGNUP_HREF, TRY_PRACTICE_HREF } from "@/components/site/site-nav";

// Homepage (2026-12 redesign kit). Goal: turn visitors into members.
// Order: try a practice now → see what's inside → choose by need →
// how the 48 days work → learn/events → FAQ → sign up.

const FEATURED = ["meditation", "morning-routine", "sandhya"];
const CARD_SIZES = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

const STEPS = [
  { n: "01", title: "Try a practice", text: "Start with a five-minute guided meditation. No account needed." },
  { n: "02", title: "Create a free account", text: "Answer a few optional questions so we can suggest where to begin." },
  { n: "03", title: "Practice daily", text: "Follow a short daily plan across Body, Mind and Spirit." },
  { n: "04", title: "See your progress", text: "Streaks, a private journal and a 48-day map show how far you've come." },
];

const AREA_LABEL = { body: "Body", mind: "Mind", spirit: "Spirit" } as const;

export function HomePage() {
  const featured = FEATURED.map((t) => PRACTICE_CATALOG.find((p) => p.token === t)!).filter(Boolean);
  const pillarGroups = (["body", "mind", "spirit"] as const).map((cat) => ({
    cat,
    pillars: PILLARS.filter((p) => p.category === cat),
  }));
  return (
    <>
      {/* Hero */}
      <section className="site-wrap pt-6">
        <div className="relative isolate flex min-h-[480px] items-center overflow-hidden rounded-md bg-[#29312c] text-[#fff9eb]">
          <picture className="absolute inset-0 -z-20">
            <source media="(max-width: 600px)" srcSet="/images/site/morning-practice-mobile.webp" />
            <img
              src="/images/site/morning-practice-960.webp"
              srcSet="/images/site/morning-practice-640.webp 640w, /images/site/morning-practice-960.webp 960w, /images/site/morning-practice-1600.webp 1600w"
              sizes="100vw"
              width={1600}
              height={900}
              fetchPriority="high"
              alt="A woman sits on a woven mat beside a lake at sunrise."
              className="h-full w-full object-cover"
              style={{ objectPosition: "77% 53%" }}
            />
          </picture>
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#102521f2_1%,#152721de_30%,#1a2421a1_55%,#1426201a_85%)] max-sm:bg-[linear-gradient(180deg,#10252166_0%,#102521e6_55%)]" />
          <div className="max-w-[640px] px-6 py-14 sm:px-14">
            <p className="site-eyebrow flex items-center gap-3 !text-[#f2d29f]">
              <span className="h-px w-7 bg-current" aria-hidden="true" />
              The 48-day Mandala
            </p>
            <h1 className="site-display mt-3 text-[clamp(48px,5.75vw,86px)] !leading-[0.99]">
              Make room for <br />
              <i className="text-[#f4d9a6]">daily practice.</i>
            </h1>
            <p className="mt-5 max-w-[440px] text-lg leading-relaxed text-[#f9f4e8]">
              Guided Vedic meditation, breathing, movement and reflection. Start
              with five quiet minutes, then build your own rhythm across 48 days.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={TRY_PRACTICE_HREF} className="site-btn site-btn-light">
                Try a 5-minute meditation →
              </Link>
              <Link href={SIGNUP_HREF} className="site-btn site-btn-ghost">
                Start the free 48-day plan
              </Link>
            </div>
            <p className="mt-4 text-sm text-[#e9e2d0]">Free to start. No card required.</p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="site-wrap grid grid-cols-3 border-b border-site-line py-6">
        {[
          ["48", "days in the Mandala"],
          ["11", "pillars of practice"],
          ["18", "guided practices & tools"],
        ].map(([n, label], i) => (
          <div
            key={label}
            className={`flex flex-col items-center justify-center gap-1 px-2 text-center sm:flex-row sm:gap-3 ${i < 2 ? "border-r border-site-line" : ""}`}
          >
            <b className="site-display text-3xl text-[#273d36]">{n}</b>
            <span className="max-w-[160px] text-[13px] leading-snug text-[#505b51]">{label}</span>
          </div>
        ))}
      </div>

      {/* Practices */}
      <section aria-labelledby="begin" className="site-wrap pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="site-eyebrow">The practice collection</p>
            <h2 id="begin" className="site-display mt-1 text-[clamp(31px,3.2vw,47px)] text-site-ink">
              Where would you like to begin?
            </h2>
          </div>
          <Link href="/practice/" className="site-link">
            All 18 practices →
          </Link>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <PracticeCard key={p.token} practice={p} sizes={CARD_SIZES} />
          ))}
        </div>
      </section>

      {/* Intentions */}
      <section aria-labelledby="intention" className="site-wrap pt-14">
        <div className="rounded-md border border-site-line bg-site-pale/60 p-6 sm:p-10">
          <p className="site-eyebrow">Find your path</p>
          <h2 id="intention" className="site-display mt-1 text-[clamp(31px,3.2vw,47px)] text-site-ink">
            Begin with an intention.
          </h2>
          <p className="mt-2 max-w-xl text-site-mute">
            Choose what you&apos;d like to bring into your day. Each one opens a
            guided practice that serves it.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {INTENTIONS.map((i) => (
              <Link
                key={i.key}
                href={`/sessions/?practice=${i.practice}`}
                className="group flex items-start justify-between gap-4 rounded-md border border-site-line bg-site-paper p-4 hover:border-site-clay"
              >
                <span>
                  <h3 className="font-semibold text-site-ink">{i.label}</h3>
                  <span className="mt-1 block text-sm text-site-mute">{i.tagline}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-site-clay-text">
                  Start {i.practiceLabel} <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="site-wrap pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="site-eyebrow">How it works</p>
            <h2 id="how" className="site-display mt-1 text-[clamp(31px,3.2vw,47px)] text-site-ink">
              From five minutes to forty-eight days.
            </h2>
          </div>
          <Link href="/how-it-works/" className="site-link">
            Explore the program →
          </Link>
        </div>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="border-t-2 border-site-clay pt-4">
              <span className="site-display text-2xl text-site-clay-text">{s.n}</span>
              <h3 className="mt-1 font-semibold text-site-ink">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-site-mute">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pillars */}
      <section aria-labelledby="pillars" className="site-wrap pt-14">
        <p className="site-eyebrow">What you&apos;ll practice</p>
        <h2 id="pillars" className="site-display mt-1 text-[clamp(31px,3.2vw,47px)] text-site-ink">
          Eleven pillars for body, mind and spirit.
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {pillarGroups.map((g) => (
            <div key={g.cat} className="rounded-md border border-site-line bg-site-paper p-5">
              <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-site-mute">{AREA_LABEL[g.cat]}</h3>
              <ul className="mt-3 space-y-1">
                {g.pillars.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/pillars-overview/#${p.slug}`}
                      className="flex items-center justify-between rounded px-1 py-1.5 text-site-ink hover:text-site-clay-text"
                    >
                      <h4 className="font-medium">{p.name}</h4>
                      <span aria-hidden="true" className="text-site-mute">→</span>
                      <span className="sr-only">Learn more</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Learn + Events */}
      <section className="site-wrap grid gap-5 pt-14 md:grid-cols-2">
        <div className="rounded-md border border-site-line bg-site-paper p-6 sm:p-8">
          <p className="site-eyebrow">Learn</p>
          <h2 className="site-display mt-1 text-3xl text-site-ink">A free course in the tradition.</h2>
          <p className="mt-2 text-site-mute">
            Read the 10x Vedic course at your own pace, with articles, a dosha
            quiz and the daily Panchang alongside.
          </p>
          <Link href="/learn/" className="site-link mt-4">
            Explore Learn →
          </Link>
        </div>
        <div className="rounded-md border border-site-line bg-site-paper p-6 sm:p-8">
          <p className="site-eyebrow">Practice together</p>
          <h2 className="site-display mt-1 text-3xl text-site-ink">Live cohorts.</h2>
          <p className="mt-2 text-site-mute">
            Walk the Mandala with a group. See upcoming dates and the archive of
            past cohorts.
          </p>
          <Link href="/events/" className="site-link mt-4">
            Browse events →
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="site-wrap pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="faq" className="site-display text-[clamp(31px,3.2vw,47px)] text-site-ink">
            Questions before you start
          </h2>
          <Link href="/faq/" className="site-link">
            All questions →
          </Link>
        </div>
        <div className="mt-5 divide-y divide-site-line border-y border-site-line">
          {FAQ_DATA.slice(0, 4).map((f) => (
            <details key={f.id} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-site-ink">
                {f.question}
                <span className="text-xl text-site-clay-text transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-3xl leading-relaxed text-site-mute">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="site-wrap py-16">
        <div className="rounded-md bg-site-navy px-6 py-12 text-center text-[#fff9eb] sm:px-12">
          <h2 className="site-display text-[clamp(32px,4vw,52px)]">Begin your 48-day Mandala today.</h2>
          <p className="mx-auto mt-3 max-w-xl text-[#e9e2d0]">
            A free account gives you all 18 guided practices, a private journal
            and a daily plan that remembers where you left off.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href={SIGNUP_HREF} className="site-btn site-btn-primary">
              Create my free account
            </Link>
            <Link href={TRY_PRACTICE_HREF} className="site-btn site-btn-ghost">
              Try a meditation first
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
