"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  Clock,
  Play,
  SlidersHorizontal,
  Sunrise,
} from "lucide-react";
import { planDay, slotDone, coreSlots, type DaySlot } from "@domain/day-plan";
import { getJourneyPhase } from "@domain/phases";
import { LIBRARY_HERO_IMAGE } from "@/components/features/sessions/library/catalog";
import { DemoStudio } from "@/components/features/demo/demo-studio";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import { cn } from "@/lib/utils/cn";
import { demoStepFor, fmtMinutes, slotLaunch, SHORT_ON_TIME_HREF } from "./plan-links";
import { selfReportFor, usePlanCompletions, type LedgerCompletion } from "./use-plan-completions";

/**
 * Today, first screen (2026-12 implementation handoff): which step is mine,
 * why today, how do I do it, where do I resume. The day's focus lesson with
 * Start / Watch first, the reason, the five-slot routine with ticks, and the
 * current phase's days.
 */
export function TodayPlan({ day, sample = false }: { day: number; sample?: boolean }) {
  const plan = useMemo(() => planDay(day), [day]);
  const ledger = usePlanCompletions();
  const [watching, setWatching] = useState<DaySlot | null>(null);

  const focus = plan.focus;
  const launch = slotLaunch(focus);
  const done = (s: DaySlot) => slotDone(s, plan.day, ledger.completions);
  const core = coreSlots(plan);
  const coreDone = core.filter(done).length;
  const focusDone = done(focus);
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return (
    <section className="practice-library space-y-5" aria-labelledby="today-title" data-testid="today-plan">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--pl-accent)]">
            {sample ? "Sample day · nothing is saved" : today}
          </p>
          <h1 id="today-title" className="mt-1 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-[var(--pl-ink)]">
            Today&rsquo;s practice
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={SHORT_ON_TIME_HREF} className={PILL}>
            <Clock className="h-4 w-4" aria-hidden="true" /> Short on time?
          </Link>
          <Link href="/reminders/" className={PILL}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Personalize
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          {/* Focus hero */}
          <div className="relative overflow-hidden rounded-[22px] bg-[#123a3c] text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LIBRARY_HERO_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0d2b2e]/95 via-[#0d2b2e]/70 to-transparent" aria-hidden="true" />
            <div className="relative max-w-xl p-6 sm:p-10">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#ffd38a]">
                Day {plan.day} of 48 · {launch.practiceName}
              </p>
              <h2 className={cn(PRACTICE_SERIF_CLASS, "mt-3 text-[clamp(2.1rem,5vw,3.4rem)] font-normal leading-[1.05]")}>
                {plan.theme}
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-[#f3ece0]">{focus.cue}</p>
              <p className="mt-2 text-[14px] text-[#d3ddd9]">
                Today&rsquo;s step: <span className="font-semibold text-white">{focus.lesson}</span>
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={launch.href} className={HERO_PRIMARY} data-testid="today-start">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  {focusDone ? "Practise again" : launch.minutes ? `Start ${fmtMinutes(launch.minutes)} min` : "Begin"}
                </Link>
                <button type="button" onClick={() => setWatching(focus)} className={HERO_OUTLINE} data-testid="today-watch">
                  <AudioLines className="h-4 w-4" aria-hidden="true" /> Watch first
                </button>
                {focusDone && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-[13px] font-semibold">
                    <Check className="h-4 w-4" aria-hidden="true" /> Done today
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Why today */}
          <div className="flex gap-4 rounded-[20px] border border-[var(--pl-line)] bg-[var(--pl-panel)] p-5 sm:p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--pl-pale)] text-[var(--pl-accent)]">
              <Sunrise className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className={cn(PRACTICE_SERIF_CLASS, "text-[22px] text-[var(--pl-ink)]")}>Why Day {plan.day}</h2>
              <p className="mt-1 text-[15px] leading-relaxed text-[var(--pl-sub)]">{plan.why}</p>
              <Link
                href={`/sessions/?practice=${focus.token}`}
                className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-[var(--pl-accent)] hover:underline"
              >
                Full {launch.practiceName.toLowerCase()} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Daily routine */}
        <RoutineCard
          slots={plan.slots}
          day={plan.day}
          completions={ledger.completions}
          coreDone={coreDone}
          coreTotal={core.length}
          pending={ledger.pending}
          preview={ledger.preview}
          onTick={(s) => ledger.tick(s, plan.day)}
          onUntick={ledger.untick}
          onWatch={setWatching}
        />
      </div>

      {ledger.error && (
        <p role="alert" className="text-sm text-red-700">
          {ledger.error}
        </p>
      )}

      <PhaseStrip day={plan.day} completions={ledger.completions} />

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

function RoutineCard({
  slots,
  day,
  completions,
  coreDone,
  coreTotal,
  pending,
  preview,
  onTick,
  onUntick,
  onWatch,
}: {
  slots: DaySlot[];
  day: number;
  completions: LedgerCompletion[];
  coreDone: number;
  coreTotal: number;
  pending: string | null;
  preview: boolean;
  onTick: (s: DaySlot) => void;
  onUntick: (s: DaySlot) => void;
  onWatch: (s: DaySlot) => void;
}) {
  return (
    <div className="rounded-[22px] border border-[var(--pl-line)] bg-[var(--pl-panel)] p-5 sm:p-6" data-testid="daily-routine">
      <div className="flex items-center justify-between gap-3">
        <h2 className={cn(PRACTICE_SERIF_CLASS, "text-[26px] text-[var(--pl-ink)]")}>Your daily routine</h2>
        <span className="rounded-full bg-[var(--pl-pale)] px-3 py-1 text-[14px] font-bold text-[var(--pl-ink)]" aria-label={`${coreDone} of ${coreTotal} done`}>
          {coreDone}/{coreTotal}
        </span>
      </div>
      <ul className="mt-4 space-y-2">
        {slots.map((s) => {
          const launch = slotLaunch(s);
          const isDone = slotDone(s, day, completions);
          const own = selfReportFor(s, completions);
          const lockedDone = isDone && !own;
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
              <Link href={launch.href} className="min-w-0 flex-1 rounded-lg py-1 focus-visible:outline-2">
                <span className="block text-[13px] text-[var(--pl-sub)]">
                  {s.label}
                  {s.focus && " · Focus"}
                  {s.optional && " · Optional"}
                </span>
                <span className="block truncate text-[16px] font-semibold text-[var(--pl-ink)]">{s.lesson}</span>
                <span className="sr-only">
                  {launch.practiceName}
                  {launch.minutes ? `, ${fmtMinutes(launch.minutes)} minutes` : ""}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => onWatch(s)}
                className={ICON_BTN}
                aria-label={`Watch ${s.lesson}`}
                title="Watch first"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={lockedDone || pending === s.occurrenceId}
                aria-pressed={isDone}
                aria-label={
                  lockedDone
                    ? `${s.lesson} recorded from your session`
                    : isDone
                      ? `Undo: ${s.lesson} practised on my own`
                      : `Mark ${s.lesson} as practised on my own`
                }
                onClick={() => (own ? onUntick(s) : onTick(s))}
                className={cn(
                  ICON_BTN,
                  isDone && "border-[var(--pl-active)] bg-[var(--pl-active)] text-white",
                )}
              >
                <Check className="h-5 w-5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 border-t border-[var(--pl-line)] pt-4 text-[14px] leading-relaxed text-[var(--pl-sub)]">
        Use the checkmark if you practised on your own. Optional moves are extra.
        {preview && " In the preview, ticks are not saved."}
      </p>
    </div>
  );
}

function PhaseStrip({ day, completions }: { day: number; completions: LedgerCompletion[] }) {
  const phase = getJourneyPhase(day);
  const [from, to] = phase.range;
  const days = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <nav
      aria-label={`Phase ${phase.ordinal}: ${phase.name}`}
      className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[22px] border border-[var(--pl-line)] bg-[var(--pl-panel)] px-5 py-4 sm:px-7"
    >
      <div className="min-w-[9rem]">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--pl-accent)]">
          Phase {phase.ordinal} of 6
        </p>
        <p className={cn(PRACTICE_SERIF_CLASS, "text-[24px] text-[var(--pl-ink)]")}>{phase.name}</p>
      </div>
      <ol className="flex flex-1 flex-wrap gap-2">
        {days.map((d) => {
          const plan = planDay(d);
          const complete = coreSlots(plan).every((s) => slotDone(s, d, completions));
          const current = d === day;
          return (
            <li key={d}>
              <Link
                href={`/journey/?day=${d}`}
                aria-current={current ? "step" : undefined}
                aria-label={`Day ${d}${complete ? ", complete" : ""}${current ? ", today" : ""}`}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-full border text-[15px] font-semibold transition-colors sm:h-12 sm:w-12",
                  current
                    ? "border-[var(--pl-active)] bg-[var(--pl-active)] text-white"
                    : complete
                      ? "border-[var(--pl-active)]/40 bg-[var(--pl-pale)] text-[var(--pl-ink)]"
                      : "border-[var(--pl-line)] text-[var(--pl-ink)] hover:border-[var(--pl-active)]",
                )}
              >
                {complete && !current ? <Check className="h-4 w-4" aria-hidden="true" /> : d}
              </Link>
            </li>
          );
        })}
      </ol>
      <Link href="/journey/" className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-[var(--pl-accent)] hover:underline">
        All 48 days <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </nav>
  );
}

const PILL =
  "inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--pl-line)] bg-[var(--pl-panel)] px-4 text-[15px] font-semibold text-[var(--pl-ink)] transition-colors hover:border-[var(--pl-active)]";
const HERO_PRIMARY =
  "inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#ffca7a] px-6 text-[16px] font-semibold text-[#152f33] shadow-lg transition hover:bg-[#ffd796]";
const HERO_OUTLINE =
  "inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/50 bg-white/5 px-5 text-[16px] font-semibold text-white backdrop-blur transition hover:bg-white/15";
const ICON_BTN =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--pl-line)] text-[var(--pl-sub)] transition-colors hover:border-[var(--pl-active)] hover:text-[var(--pl-ink)] disabled:cursor-default";
