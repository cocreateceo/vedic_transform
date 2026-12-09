import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { SERIF_CLASS } from "@/lib/fonts";
import Link from "next/link";
import { MethodPoster } from "./method-poster";
// RegistrationForm (./registration-form) is kept for the next cohort. The
// September 2026 cohort is over and the API refuses new sign-ups (410).

export const metadata = pageMetadata({
  title: "Past cohort — 10x Vedic Live Cohort, Sept–Oct 2026",
  description:
    "The September 14 – October 31, 2026 live 10x Vedic cohort has finished and registration is closed. Start the free self-paced course anytime.",
  path: "/10x-vedic/register",
});

const HERO_BENEFITS = [
  "Ran September 14 – October 31, 2026",
  "48-day guided journey",
  "All 11 chapters of the 10x Vedic framework",
  "Live sessions and weekly Q&A",
];

const FAQS = [
  {
    q: "Can I still join this cohort?",
    a: "No. The September 14 – October 31, 2026 cohort has finished and registration is closed. The free self-paced course covers the same 48-day program and you can start it anytime.",
  },
  {
    q: "I registered for this cohort. What happens to my registration?",
    a: "Your registration is kept on record. Reach out through the contact page if you have questions about your participation.",
  },
  {
    q: "Will there be another live cohort?",
    a: "Future live dates will be announced on this site. Until then, the self-paced course and the guided practices in the app are open to everyone.",
  },
];

export default function CohortRegisterPage() {
  return (
    <div className="text-[#1a1a1a]">
      {/* ═══ Compact hero with form above the fold ═══ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0F172A] to-[#1E293B]">
        <div className="absolute top-0 left-1/4 w-[700px] h-[400px] bg-orange-500/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left: headline + benefits */}
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300">
                Past cohort · Registration closed
              </span>
              <h1 className={`mt-5 text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-tight text-white ${SERIF_CLASS}`}>
                Transform Your Life in{" "}
                <span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent">
                  48 Days
                </span>
              </h1>
              <p className="mt-3 text-lg text-[#cbd5e1] font-medium">
                Live 10x Vedic Cohort · September 14 – October 31, 2026
              </p>
              <p className="mt-2 text-base text-[#94a3b8] leading-relaxed max-w-md">
                This live cohort has finished. The same 48-day program is
                available as a free self-paced course.
              </p>
              <ul className="mt-6 space-y-2.5">
                {HERO_BENEFITS.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-[15px] text-[#e2e8f0]">
                    <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: premium form card */}
            <div className="w-full max-w-[500px] lg:ml-auto">
              <div className="rounded-3xl bg-white p-8 shadow-2xl">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                    <Lock className="h-5 w-5 text-slate-700" aria-hidden="true" />
                  </span>
                  <h2 className="text-xl font-semibold text-[#0F172A]">Registration closed</h2>
                </div>
                <p className="mt-4 text-base leading-relaxed text-[#475569]">
                  The September 2026 cohort has ended. Start the 48-day program
                  on your own schedule with the free self-paced course.
                </p>
                <Link
                  href="/register"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#9A3412] px-6 py-3.5 text-base font-semibold text-white hover:bg-[#7C2D12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412]"
                >
                  Start the free self-paced course <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/how-it-works"
                  className="mt-3 block text-center text-sm font-medium text-[#9A3412] underline"
                >
                  See how the 48-day program works
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ The method at a glance — brand one-pager ═══ */}
      <section className="py-14 bg-[#FFF9F3]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={`text-3xl font-semibold text-center ${SERIF_CLASS}`}>
            The 10x Vedic method <span className="text-site-clay-text">at a glance</span>
          </h2>
          <p className="mt-3 text-base text-[#64748b] text-center max-w-2xl mx-auto leading-relaxed">
            Where you are today, what you&rsquo;ll experience, and the four
            steps of the journey — on one page.
          </p>
          <div className="mt-8">
            <MethodPoster />
          </div>
        </div>
      </section>

      {/* ═══ What the journey covers (testimonial slot until real quotes exist) ═══ */}
      <section className="py-14 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className={`text-xl sm:text-2xl leading-relaxed text-[#334155] ${SERIF_CLASS}`}>
            &ldquo;The future belongs to the{" "}
            <span className="text-site-clay-text">most conscious</span>.&rdquo;
          </p>
          <p className="mt-4 text-base text-[#64748b] leading-relaxed">
            Five dimensions, one journey — consciousness, health, relationships,
            leadership, and wealth. 48 days of daily practice, walked together.
          </p>
        </div>
      </section>

      {/* ═══ FAQ ═══ */}
      <section className="py-14 bg-[#FAF6EF]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className={`text-3xl font-semibold text-center mb-8 ${SERIF_CLASS}`}>
            Frequently asked <span className="text-site-clay-text">questions</span>
          </h2>
          <div className="space-y-3">
            {FAQS.map(({ q, a }) => (
              <details
                key={q}
                className="group rounded-2xl bg-white border border-[#FF9933]/20 shadow-sm p-5 open:pb-5"
              >
                <summary className="cursor-pointer list-none flex items-center justify-between text-base font-semibold">
                  {q}
                  <span className="text-site-clay-text text-xl leading-none group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[15px] text-[#64748b] leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-site-mute">
            Ready to begin?{" "}
            <a href="/register" className="text-site-clay-text underline">
              Take the free self-paced course
            </a>{" "}
            anytime.
          </p>
        </div>
      </section>
    </div>
  );
}
