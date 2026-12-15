"use client";

// The immersive practice stage (2026-12 practice walkthrough): the session
// takes the whole screen on a night-teal scene, with a slim top bar
// ("Save & exit", the practice and the time left), the step in focus, and
// the session's steps in a side panel. Purely presentational — the engine
// owns every rule about what happens.

import React, { useEffect, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import type { SessionSectionStatus } from "./section-status";

export const STAGE_BACKDROP = "/media/practice-library/dawn.webp";

const MOTES = Array.from({ length: 30 }, (_, i) => ({
  left: (i * 53 + 4) % 100,
  top: ((i * 37 + 33) % 90) + 9,
  dur: 6 + (i % 7),
  delay: -(i % 11),
  size: 2 + (i % 4),
}));

export function PracticeStage({
  title,
  status,
  onExit,
  exitLabel = "Save & exit",
  paused,
  children,
}: {
  title: string;
  /** Beside the title: "04:58 remaining", "Reflect", … */
  status?: string;
  onExit: () => void;
  exitLabel?: string;
  paused?: boolean;
  children: ReactNode;
}) {
  // The stage owns the viewport while it's open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className={cn(
                "practice-stage fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-[#0b2730]",
        paused && "is-paused",
      )}
      data-testid="practice-stage"
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={STAGE_BACKDROP} alt="" className="h-full w-full object-cover opacity-90" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#091d2ce6,#0c2c33d4_45%,#082332e6)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_35%_34%,#22706f40,transparent_45%)]" />
        {MOTES.map((m, i) => (
          <i
            key={i}
            className="stage-mote absolute rounded-full bg-[#ffd98f] shadow-[0_0_8px_#ffcf7a]"
            style={{
              left: `${m.left}%`,
              top: `${m.top}%`,
              width: m.size,
              height: m.size,
              opacity: 0,
              animation: `practiceMote ${m.dur}s ${m.delay}s linear infinite`,
            }}
          />
        ))}
      </div>

      <div className="relative flex min-h-full flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-white/15 bg-[#0a222b]/60 px-4 py-3 backdrop-blur-md sm:px-10 sm:py-4">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/50 px-4 text-[15px] font-semibold text-white transition hover:bg-white/10 focus-visible:outline-[3px] focus-visible:outline-[#db8632]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span>{exitLabel}</span>
          </button>
          <p className="ml-auto flex min-w-0 items-center gap-3 text-white sm:absolute sm:left-1/2 sm:ml-0 sm:-translate-x-1/2">
            <strong className="truncate text-[16px] font-bold sm:text-[17px]">{title}</strong>
            {status && (
              <span className="hidden whitespace-nowrap border-l border-white/30 pl-3 text-[15px] tabular-nums text-white/85 sm:inline">
                {status}
              </span>
            )}
          </p>
        </header>
        <div className="relative z-0 flex flex-1 flex-col px-3 pb-10 pt-6 sm:px-10 sm:pt-10">{children}</div>
      </div>
    </div>
  );
}

const PETALS = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${(360 * i) / n})`}>
      <path d="M0 -108Q-39 -66 0 -23Q39 -66 0 -108Z" strokeWidth="1.1" fill="url(#stage-gleam)" />
      <path d="M0 -100Q-22 -65 0 -33Q22 -65 0 -100Z" strokeOpacity=".44" />
      <circle cy="-112" r="1.8" fill="currentColor" />
    </g>
  ));

const LOTUS =
  "M0 36C-30 10 -17 -26 0 -45C17 -26 30 10 0 36ZM0 36C-35 36 -52 0 -45 -20Q-26 -16 -17 -1M0 36C35 36 52 0 45 -20Q26 -16 17 -1M0 36Q-42 49 -60 7L-40 9M0 36Q42 49 60 7L40 9";

/** The mandala ring: rotating petals around a lotus, with the step's
 *  progress drawn as a gold arc. */
export function StageRing({ progress, className }: { progress: number; className?: string }) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return (
    <svg
      viewBox="-136 -136 272 272"
      aria-hidden="true"
      className={cn("h-[240px] w-[240px] text-[#ffd48a] sm:h-[300px] sm:w-[300px]", className)}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <defs>
        <radialGradient id="stage-gleam" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="110">
          <stop stopColor="#fff6c2" stopOpacity=".62" />
          <stop offset="1" stopColor="#ffc268" stopOpacity=".12" />
        </radialGradient>
      </defs>
      <circle r="126" strokeWidth="1" opacity=".32" />
      <circle
        r="126"
        transform="rotate(-90)"
        pathLength={100}
        strokeWidth="3"
        strokeDasharray={`${pct} 100`}
        className="transition-[stroke-dasharray] duration-300"
      />
      <g className="stage-halo">
        <g className="stage-spin">{PETALS(16)}</g>
        <circle r="77" fill="#102e38" fillOpacity=".93" />
        <circle r="71" strokeDasharray="1 5" opacity=".65" />
      </g>
      <path d={LOTUS} stroke="#fff0c2" strokeWidth="2.8" />
    </svg>
  );
}

export interface StagePlanItem {
  id: string;
  label: string;
  status: SessionSectionStatus;
  canNavigate: boolean;
  /** Seconds, 0 when untimed. */
  seconds: number;
}

/** The "Practice steps" panel beside the focus. */
export function StagePlan({
  items,
  onSelect,
  progress,
  footer,
}: {
  items: StagePlanItem[];
  onSelect?: (id: string) => void;
  /** Whole-session progress, 0..1; omitted when nothing is timed. */
  progress?: number;
  footer?: ReactNode;
}) {
  return (
    <nav
      aria-label="Practice steps"
      className="rounded-[22px] border border-white/20 bg-[#0d2a33]/80 p-5 backdrop-blur-md sm:p-6"
    >
      <h2 className={cn(PRACTICE_SERIF_CLASS, "mb-3 text-[24px] text-white")}>Practice steps</h2>
      <ol className="max-h-[52vh] space-y-1 overflow-y-auto">
        {items.map((item, i) => {
          const current = item.status === "active";
          const done = item.status === "completed" || item.status === "completed-with-skip";
          const skipped = item.status === "skipped";
          const content = (
            <>
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[13px]",
                  current
                    ? "border-[#ffca7a] bg-[#ffca7a] font-bold text-[#152f33]"
                    : done
                      ? "border-[#81d0b8] text-[#a2ecd2]"
                      : "border-white/45 text-white/85",
                )}
              >
                {done ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}
              </span>
              <span className={cn("flex-1 text-left", skipped && "line-through opacity-60")}>{item.label}</span>
              {item.seconds > 0 && (
                <small className="tabular-nums text-[14px] text-inherit opacity-90">
                  {String(Math.floor(item.seconds / 60)).padStart(2, "0")}:
                  {String(Math.round(item.seconds) % 60).padStart(2, "0")}
                </small>
              )}
            </>
          );
          const cls = cn(
            "flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 text-[15.5px]",
            current ? "bg-[#ffca7a]/20 font-bold text-[#ffd796]" : "text-white/90",
          );
          return (
            <li key={item.id}>
              {item.canNavigate && onSelect && !current ? (
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={cn(cls, "transition hover:bg-white/10 focus-visible:outline-[3px] focus-visible:outline-[#db8632]")}
                >
                  {content}
                </button>
              ) : (
                <div className={cls} aria-current={current ? "step" : undefined}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {progress !== undefined && (
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[#ffca7a] transition-[width] duration-300"
            style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }}
          />
        </div>
      )}
      {footer}
    </nav>
  );
}

/** The stage's buttons, with the same API as the app Button so the engine's
 *  controls keep their logic: primary is the warm gold pill, outline the
 *  glass pill. */
export function StageButton({
  variant = "primary",
  size = "md",
  className,
  children,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline";
  size?: "sm" | "md" | "lg";
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-bold transition focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#db8632] disabled:cursor-default disabled:opacity-40",
        variant === "primary"
          ? "bg-[#ffca7a] text-[#152f33] hover:bg-[#ffd796] active:scale-[.97]"
          : "border border-white/55 bg-[#0c26323d] text-white backdrop-blur hover:bg-[#153644ba] active:scale-[.97]",
        size === "sm" ? "min-h-[40px] px-4 text-[14px]" : size === "lg" ? "min-h-[54px] px-8 text-[17px]" : "min-h-[50px] px-6 text-[16px]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
