import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { NewsletterSignup } from "@/components/features/newsletter-signup";
import { SIGNUP_HREF, TRY_PRACTICE_HREF } from "@/components/site/site-nav";

export const metadata = pageMetadata({
  title: "Events — live 10x Vedic cohorts and classes",
  description:
    "Upcoming and past live 10x Vedic cohorts. No new dates are confirmed yet; leave your email to hear when the next cohort opens.",
  path: "/events",
});

// Events are listed by hand until an organizer feed exists. Add an upcoming
// entry only once its dates, fee and registration link are confirmed.
const PAST_EVENTS = [
  {
    title: "Live 10x Vedic Cohort",
    dates: "September 14 – October 31, 2026",
    detail: "48-day guided journey with live sessions and weekly Q&A · $399",
    href: "/10x-vedic/register/",
  },
];

export default function EventsPage() {
  return (
    <div className="pb-16">
      <section className="site-wrap pt-6">
        <div className="relative isolate overflow-hidden rounded-md bg-site-navy text-[#fff9eb]">
          <picture className="absolute inset-0 -z-20">
            <source media="(max-width: 600px)" srcSet="/images/site/community-space-mobile.webp" />
            <img
              src="/images/site/community-space-960.webp"
              srcSet="/images/site/community-space-640.webp 640w, /images/site/community-space-960.webp 960w, /images/site/community-space-1600.webp 1600w"
              sizes="100vw"
              width={1600}
              height={900}
              alt=""
              className="h-full w-full object-cover"
            />
          </picture>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#102521f2] via-[#152721cc] to-[#14262040]" />
          <div className="max-w-xl px-6 py-14 sm:px-14 sm:py-20">
            <p className="site-eyebrow !text-[#f2d29f]">Events</p>
            <h1 className="site-display mt-2 text-[clamp(40px,5vw,64px)]">Practice together.</h1>
            <p className="mt-4 text-lg leading-relaxed text-[#f9f4e8]">
              Live cohorts walk the 48-day Mandala as a group, with live
              sessions and weekly Q&amp;A.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="upcoming" className="site-wrap mt-14 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h2 id="upcoming" className="site-display text-[clamp(30px,3.2vw,44px)] text-site-ink">
            Upcoming
          </h2>
          <p className="mt-3 max-w-xl text-site-mute">
            No new live dates are confirmed yet. The next cohort will be
            announced here and in the Weekly Sankalpa letter.
          </p>
          <p className="mt-3 max-w-xl text-site-mute">
            You don&apos;t need to wait: the same 48-day program is open now as
            a free self-paced plan.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={SIGNUP_HREF} className="site-btn site-btn-primary">
              Start the free 48-day plan
            </Link>
            <Link href={TRY_PRACTICE_HREF} className="site-btn site-btn-outline">
              Try a 5-minute meditation
            </Link>
          </div>
        </div>
        <div className="rounded-md border border-site-line bg-site-paper p-6">
          <NewsletterSignup
            source="events"
            variant="light"
            title="Hear when the next cohort opens"
            blurb="Join the Weekly Sankalpa letter. New live dates are announced there first."
            successText="You're on the list. We'll write when the next cohort opens."
          />
        </div>
      </section>

      <section aria-labelledby="past" className="site-wrap mt-14">
        <h2 id="past" className="site-display text-3xl text-site-ink">
          Past
        </h2>
        <ul className="mt-5 divide-y divide-site-line border-y border-site-line">
          {PAST_EVENTS.map((e) => (
            <li key={e.title + e.dates}>
              <Link href={e.href} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-4 hover:bg-site-paper">
                <span className="rounded-full bg-site-pale px-3 py-1 text-xs font-semibold text-site-ink">Past · Registration closed</span>
                <span className="flex-1">
                  <span className="block font-semibold text-site-ink">{e.title}</span>
                  <span className="block text-sm text-site-mute">
                    {e.dates} · {e.detail}
                  </span>
                </span>
                <span className="text-sm font-semibold text-site-clay-text">View →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
