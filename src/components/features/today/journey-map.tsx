"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Eye, Play } from "lucide-react";
import { coreSlots, planDay, slotDone, type DaySlot } from "@domain/day-plan";
import { ALL_PHASES } from "@domain/phases";
import { displayJourneyDay } from "@domain/journey-day";
import { apiFetch } from "@/lib/api";
import { isDemoMode } from "@/lib/demo-mode";
import { DemoStudio } from "@/components/features/demo/demo-studio";
import { LoadFailed, RecordsLoading } from "@/components/features/records/record-states";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import { cn } from "@/lib/utils/cn";
import { demoStepFor, slotLaunch } from "./plan-links";
import { usePlanCompletions } from "./use-plan-completions";

/**
 * The 48-day map (implementation handoff, route 5): every day grouped by
 * the program's six phases, and a day detail with its purpose, ordered
 * routine and demonstrations. Viewing any day is read-only: only Today's
 * Start or a tick records anything.
 */
export function JourneyMap() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const ledger = usePlanCompletions();
  // The preview has no journey to load: it browses the plan from Day 1.
  const preview = useSyncExternalStore(noopSubscribe, isDemoMode, () => false);
  const [loaded, setJourney] = useState<{ startDate?: string } | null | undefined>(undefined);
  const journey = preview ? null : loaded;
  const [failed, setFailed] = useState(false);
  const [watching, setWatching] = useState<DaySlot | null>(null);

  useEffect(() => {
    if (preview) return;
    let live = true;
    apiFetch("/data/journey")
      .then((r: { journey?: { startDate?: string } }) => live && setJourney(r?.journey ?? null))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [preview]);

  // The preview walks the sample Day 1, matching Today.
  const currentDay = preview
    ? 1
    : journey?.startDate
      ? Math.max(1, displayJourneyDay(journey.startDate, new Date()))
      : 0;
  const requested = Number(params?.get("day"));
  const selected = requested >= 1 && requested <= 48 ? Math.floor(requested) : currentDay || 1;
  const plan = useMemo(() => planDay(selected), [selected]);

  const dayComplete = (d: number) =>
    coreSlots(planDay(d)).every((s) => slotDone(s, d, ledger.completions));
  const completeCount = Array.from({ length: 48 }, (_, i) => i + 1).filter(dayComplete).length;

  const select = (d: number) => router.replace(`${pathname}?day=${d}`, { scroll: false });

  if (failed)
    return <LoadFailed title="Journey" what="your journey" onRetry={() => window.location.reload()} />;
  if (journey === undefined || ledger.loading) return <RecordsLoading label="your journey" />;

  const isToday = selected === currentDay;
  const isFuture = currentDay === 0 || selected > currentDay;
  const focusLaunch = slotLaunch(plan.focus);

  return (
    <section className="practice-library mx-auto max-w-[1280px] space-y-6" aria-labelledby="journey-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--pl-accent)]">Your mandala</p>
          <h1 id="journey-title" className="mt-1 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-[var(--pl-ink)]">
            48 days of practice
          </h1>
          <p className="mt-1 text-[16px] text-[var(--pl-sub)]">
            See what stays familiar and what changes. Pick a day to learn why it&rsquo;s there.
          </p>
        </div>
        <Link
          href="/dashboard/"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--pl-line)] bg-[var(--pl-panel)] px-5 text-[15px] font-semibold text-[var(--pl-ink)] hover:border-[var(--pl-active)]"
        >
          Return to today
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Day grid */}
        <div className="rounded-[22px] border border-[var(--pl-line)] bg-[var(--pl-panel)] p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[16px] font-semibold text-[var(--pl-ink)]">{completeCount} of 48 days complete</p>
            <p className="text-[14px] text-[var(--pl-sub)]">
              {preview ? "Sample Day 1" : currentDay ? `Day ${currentDay} in progress` : "Your plan hasn't started"}
            </p>
          </div>
          {ALL_PHASES.map((phase) => {
            const [from, to] = phase.range;
            return (
              <div key={phase.id} className="mt-5">
                <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--pl-accent)]">
                  {String(phase.ordinal).padStart(2, "0")} / {phase.name}
                </h2>
                <ol className="mt-2.5 flex flex-wrap gap-2.5">
                  {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((d) => {
                    const complete = dayComplete(d);
                    const current = d === currentDay;
                    const chosen = d === selected;
                    return (
                      <li key={d}>
                        <button
                          type="button"
                          onClick={() => select(d)}
                          aria-pressed={chosen}
                          aria-label={`Day ${d}: ${planDay(d).theme}${complete ? ", complete" : ""}${current ? ", today" : ""}`}
                          className={cn(
                            "relative flex h-11 w-11 items-center justify-center rounded-full border text-[15px] font-semibold transition-colors sm:h-12 sm:w-12",
                            current
                              ? "border-[var(--pl-active)] bg-[var(--pl-active)] text-white"
                              : complete
                                ? "border-[var(--pl-active)]/40 bg-[var(--pl-pale)] text-[var(--pl-ink)]"
                                : "border-[var(--pl-line)] text-[var(--pl-ink)] hover:border-[var(--pl-active)]",
                            chosen && "ring-2 ring-[#e7a24a] ring-offset-2 ring-offset-[var(--pl-panel)]",
                          )}
                        >
                          {complete && !current ? <Check className="h-4 w-4" aria-hidden="true" /> : d}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
          <p className="mt-6 border-t border-[var(--pl-line)] pt-4 text-[14px] leading-relaxed text-[var(--pl-sub)]">
            The filled circle is your current day. A check means every core step was recorded. Looking at a
            day, or watching its demonstrations, never changes your progress.
          </p>
        </div>

        {/* Day detail */}
        <div className="space-y-5" aria-live="polite">
          <article className="overflow-hidden rounded-[22px] border border-[var(--pl-line)] bg-[var(--pl-panel)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={focusLaunch.cover} alt="" className="h-48 w-full object-cover sm:h-56" />
            <div className="p-5 sm:p-7">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--pl-accent)]">
                Day {plan.day} · {focusLaunch.practiceName}
                {isFuture && " · Preview"}
              </p>
              <h2 className={cn(PRACTICE_SERIF_CLASS, "mt-2 text-[30px] leading-tight text-[var(--pl-ink)]")}>{plan.theme}</h2>
              <p className="mt-2 text-[16px] leading-relaxed text-[var(--pl-sub)]">{plan.why}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setWatching(plan.focus)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--pl-active)] px-5 text-[15px] font-semibold text-white hover:opacity-90"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Watch {plan.focus.lesson}
                </button>
                {isToday ? (
                  <Link
                    href={focusLaunch.href}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-[var(--pl-accent)] hover:underline"
                  >
                    Practise today <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[14px] text-[var(--pl-sub)]">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {currentDay === 0
                      ? "Preview only. Start your plan from Today."
                      : isFuture
                        ? "Preview only. Practise it when the day arrives."
                        : "Look back. Record practice from Today."}
                  </span>
                )}
              </div>
            </div>
          </article>

          <div className="rounded-[22px] border border-[var(--pl-line)] bg-[var(--pl-panel)] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className={cn(PRACTICE_SERIF_CLASS, "text-[26px] text-[var(--pl-ink)]")}>Day {plan.day} routine</h2>
              <span className="rounded-full bg-[var(--pl-pale)] px-3 py-1 text-[13px] font-bold text-[var(--pl-ink)]">
                {coreSlots(plan).length} core
              </span>
            </div>
            <ol className="mt-4 space-y-2">
              {plan.slots.map((s) => {
                const launch = slotLaunch(s);
                const done = slotDone(s, plan.day, ledger.completions);
                return (
                  <li
                    key={s.slotId}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border p-2.5",
                      s.focus ? "border-[var(--pl-active)]/40 bg-[var(--pl-pale)]" : "border-transparent",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={launch.cover} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-[var(--pl-sub)]">
                        {s.label}
                        {s.focus && " · Focus"}
                        {s.optional && " · Optional"}
                        {done && " · Done"}
                      </p>
                      <p className="truncate text-[16px] font-semibold text-[var(--pl-ink)]">{s.lesson}</p>
                      <p className="text-[13px] leading-snug text-[var(--pl-sub)]">{s.why}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWatching(s)}
                      aria-label={`Watch ${s.lesson}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--pl-line)] text-[var(--pl-ink)] hover:border-[var(--pl-active)]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      {watching && (
        <DemoStudio
          open
          token={watching.token}
          initialStep={demoStepFor(watching)}
          dayLabel={`Day ${plan.day}`}
          onClose={() => setWatching(null)}
        />
      )}
    </section>
  );
}

const noopSubscribe = () => () => {};
