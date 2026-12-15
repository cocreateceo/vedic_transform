"use client";

// "Show me how" studio: a full-screen overlay that demonstrates each step of
// a practice with an animated instructor (2026-12 practice walkthrough,
// board yoga.jpg). It runs on its own clock, makes no API calls and never
// records progress. Opens above the practice stage (z-[80]).

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AudioLines, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Square, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import { demoLesson, demoWhy } from "./lessons";
import { renderDemo, type RenderDemoOptions } from "./scene";
import { DEMO_FPS, useDemoIdPrefix, useReducedMotionPref } from "./demo-figure";

export interface DemoStudioProps {
  open: boolean;
  /** Our ?practice= token. */
  token: string;
  initialStep?: number;
  onClose: () => void;
  /** "Day 10" → kicker "Day 10 · Demonstration". */
  dayLabel?: string;
  /** Overrides the top kicker, e.g. "During your practice". */
  kicker?: string;
  /** The bottom-right button. Defaults to onClose. */
  onBack?: () => void;
  backLabel?: string;
  /** Breathing rhythm, wake time and similar scene options. */
  options?: Omit<RenderDemoOptions, "idPrefix" | "still">;
}

const fmt = (s: number) => {
  const n = Math.max(0, Math.floor(s));
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};

const noopSubscribe = () => () => {};

export function DemoStudio(props: DemoStudioProps) {
  // document.body exists only on the client.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!props.open || !mounted || !demoLesson(props.token)) return null;
  return createPortal(<StudioDialog {...props} />, document.body);
}

function StudioDialog({
  token,
  initialStep = 0,
  onClose,
  dayLabel,
  kicker: kickerProp,
  onBack,
  backLabel,
  options,
}: DemoStudioProps) {
  const lesson = demoLesson(token)!;
  const count = lesson.steps.length;
  const reduced = useReducedMotionPref();
  const prefix = useDemoIdPrefix();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [step, setStep] = useState(() => Math.min(Math.max(0, initialStep), count - 1));
  const [paused, setPaused] = useState(reduced);
  const [speed, setSpeed] = useState(1);
  const [tour, setTour] = useState(false);
  const [complete, setComplete] = useState(false);
  // Reduced motion shows a still key frame until the visitor plays or seeks.
  const [moved, setMoved] = useState(false);
  const [frame, setFrame] = useState(0);
  const at = useRef(0);

  const still = reduced && !moved;
  const demo = renderDemo(token, step, frame / DEMO_FPS, { ...options, idPrefix: prefix, still })!;
  const duration = demo.duration;

  // Open as a modal: Escape, focus containment and the top layer come with
  // <dialog>. Lock body scroll and return focus to the opener on close.
  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      document.body.style.overflow = overflow;
      if (dialog?.open) dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  // Pause when the tab is hidden.
  useEffect(() => {
    const onVis = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const goTo = useCallback((i: number, play = true) => {
    at.current = 0;
    setFrame(0);
    setComplete(false);
    setStep(i);
    if (play) {
      setPaused(false);
      setMoved(true);
    }
  }, []);

  // The clock. Outside a tour each step loops; a tour moves on at the end
  // of each pass and stops after the last step.
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.15, Math.max(0, (now - last) / 1000));
      last = now;
      at.current += dt * speed;
      if (at.current >= duration) {
        if (tour) {
          if (step + 1 < count) {
            goTo(step + 1);
          } else {
            at.current = duration - 0.02;
            setFrame(Math.floor(at.current * DEMO_FPS));
            setPaused(true);
            setTour(false);
            setComplete(true);
          }
          return;
        }
        at.current %= duration;
      }
      const f = Math.floor(at.current * DEMO_FPS);
      setFrame((prev) => (prev === f ? prev : f));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, speed, duration, tour, step, count, goTo]);

  const togglePlay = () => {
    setComplete(false);
    setMoved(true);
    setPaused((p) => !p);
  };
  const replay = () => {
    at.current = 0;
    setFrame(0);
    setComplete(false);
    setMoved(true);
    setPaused(false);
  };
  const seek = (v: number) => {
    at.current = v;
    setFrame(Math.floor(v * DEMO_FPS));
    setComplete(false);
    setMoved(true);
    setPaused(true);
  };
  const shift = (d: number) => {
    setTour(false);
    goTo((step + d + count) % count);
  };
  const toggleTour = () => {
    if (tour) {
      setTour(false);
      return;
    }
    setTour(true);
    goTo(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (e.code === "Space" && !target.closest("button,input,a")) {
      e.preventDefault();
      togglePlay();
    }
  };

  const current = lesson.steps[step];
  const shown = (frame / DEMO_FPS) % duration;
  const pos = `${Math.min(100, (shown / duration) * 100)}%`;
  const kicker = kickerProp ?? (dayLabel ? `${dayLabel} · Demonstration` : "Watch before you begin");
  // With nowhere to go back to (Today, Journey), the button just finishes.
  const backText = backLabel ?? (onBack ? "Back to practice" : "Done");
  const baseNote = current.easier ?? (demo.note || lesson.why);
  const titleId = `${prefix}-title`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-[90] m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain border-0 bg-[radial-gradient(ellipse_at_19%_5%,#124250_0,transparent_67%),#061f2b] p-0 text-[#fff8e9] [color-scheme:dark] backdrop:bg-[#061f2b]"
    >
      <div className="mx-auto flex min-h-dvh w-[96%] max-w-[1600px] flex-col">
        {/* Top bar */}
        <div className="grid min-h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className={cn(PRACTICE_SERIF_CLASS, "hidden items-center gap-2.5 text-[22px] sm:flex")}>
            <LotusMark />
            <span>10X Vedic</span>
          </div>
          <p className="col-start-2 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffca7a] sm:text-xs">
            {kicker}
          </p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close demonstration"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 text-sm font-semibold hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffca7a]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(340px,1fr)]">
          {/* Lesson */}
          <section className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-white/15 bg-[#062934] px-5 pt-5 sm:px-8 sm:pt-7">
            <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[url(/media/practice-library/dawn.webp)] bg-cover bg-[57%_center] opacity-80" />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#061e32ca_0%,#061e3211_38%,#08243766_52%,#062934_73%)]"
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffca7a] sm:text-xs">
                  <span className="h-2 w-2 rounded-full bg-[#ffca7a] shadow-[0_0_12px_#ffca7a]" aria-hidden="true" />
                  {lesson.name} <span aria-hidden="true">/</span> Step {step + 1} of {count}
                </p>
                <h2 id={titleId} className={cn(PRACTICE_SERIF_CLASS, "mt-2 text-[clamp(1.75rem,3vw,3.25rem)] font-normal leading-tight")}>
                  {current.name}
                </h2>
              </div>
              <div className="flex shrink-0 gap-2">
                <RoundButton label="Previous step" onClick={() => shift(-1)}>
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </RoundButton>
                <RoundButton label="Next step" onClick={() => shift(1)}>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </RoundButton>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="relative mx-auto mt-1 aspect-[640/440] w-full max-w-[760px] [&>svg]:block [&>svg]:h-full [&>svg]:w-full [&>svg]:drop-shadow-[0_9px_9px_#041e3130]"
              // Static drawing code from scene.ts; every text value is escaped there.
              dangerouslySetInnerHTML={{ __html: demo.svg }}
            />

            <div className="flex min-h-[104px] flex-col items-center text-center" aria-live={complete ? "polite" : "off"}>
              <p className={cn(PRACTICE_SERIF_CLASS, "text-[clamp(1.35rem,2vw,2.1rem)] leading-tight text-[#ffdd9b]")}>
                {complete ? "Demonstration complete" : demo.label}
              </p>
              <p className="mt-2 max-w-[40em] text-[clamp(1rem,1.2vw,1.25rem)] leading-snug text-[#fff8e9] [text-wrap:balance]">
                {complete ? "You can replay any part or practise when you are ready. No activity was marked done." : demo.cue}
              </p>
            </div>

            <div className="flex items-center gap-2.5 py-3 sm:gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={paused ? "Play demonstration" : "Pause demonstration"}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ffca7a] text-[#0a2837] hover:bg-[#ffd796] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffca7a]"
              >
                {paused ? <Play className="h-5 w-5 translate-x-px fill-current" aria-hidden="true" /> : <Pause className="h-5 w-5 fill-current" aria-hidden="true" />}
              </button>
              <RoundButton label="Replay step" onClick={replay}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </RoundButton>
              <input
                type="range"
                aria-label="Seek demonstration"
                aria-valuetext={`${fmt(shown)} of ${fmt(duration)}`}
                min={0}
                max={Math.max(0, duration - 0.01)}
                step={0.01}
                value={shown}
                onChange={(e) => seek(Number(e.target.value))}
                style={{ ["--pos" as string]: pos }}
                className="h-11 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffca7a] [&::-moz-range-progress]:h-[5px] [&::-moz-range-progress]:rounded [&::-moz-range-progress]:bg-[#ffca7a] [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-track]:h-[5px] [&::-moz-range-track]:rounded [&::-moz-range-track]:bg-white/25 [&::-webkit-slider-runnable-track]:h-[5px] [&::-webkit-slider-runnable-track]:rounded [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,#ffca7a_var(--pos),#ffffff40_var(--pos))] [&::-webkit-slider-thumb]:-mt-[5.5px] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
              />
              <span className="whitespace-nowrap text-xs tabular-nums text-[#dbedeb] sm:text-sm">
                {fmt(shown)} / {fmt(duration)}
              </span>
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
                aria-label={`Playback speed ${speed === 1 ? "normal" : "half"}. Change speed`}
                className="inline-flex min-h-11 min-w-[56px] shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/5 px-3 text-sm font-semibold hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffca7a]"
              >
                {speed === 1 ? "1×" : "½×"}
              </button>
            </div>

            <div className="flex flex-col items-stretch gap-3 border-t border-white/15 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#cfebe6] sm:max-w-[34em]">{baseNote}</p>
              <button
                type="button"
                onClick={onBack ?? onClose}
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#ffca7a] px-5 font-semibold text-[#0a2837] hover:bg-[#ffd796] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffca7a]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {backText}
              </button>
            </div>
          </section>

          {/* Inspector */}
          <section
            aria-label="Steps"
            className="flex min-w-0 flex-col rounded-[26px] border border-white/15 bg-[linear-gradient(154deg,#143e4a,#0d303c_75%)] p-5 sm:p-7"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffca7a] sm:text-xs">Why this practice</p>
            <h3 className={cn(PRACTICE_SERIF_CLASS, "mt-2 text-[clamp(1.5rem,2vw,2.25rem)] font-normal leading-tight")}>
              {lesson.protoId === "yoga" || lesson.protoId === "movement" ? current.name : lesson.name}
            </h3>
            <p className="mt-2 leading-relaxed text-[#d6e7e7]">{demoWhy(lesson, step)}</p>

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/15 pt-4">
              <h4 className="text-lg font-semibold">{lesson.protoId === "movement" ? "Watch each exercise" : "Watch each step"}</h4>
              <button
                type="button"
                onClick={toggleTour}
                aria-pressed={tour}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#ffca7a]/50 px-3.5 text-sm font-semibold text-[#ffca7a] hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffca7a]"
              >
                {tour ? <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" /> : <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />}
                {tour ? "Stop tour" : "Play all steps"}
              </button>
            </div>

            <ol className="mt-3 grid gap-1.5">
              {lesson.steps.map((s, k) => {
                const active = k === step;
                return (
                  <li key={k}>
                    <button
                      type="button"
                      onClick={() => {
                        setTour(false);
                        goTo(k);
                      }}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "flex min-h-[52px] w-full items-center gap-3 rounded-[15px] border px-2 text-left font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffca7a]",
                        active ? "border-[#ffca7a]/70 bg-white/[0.06] text-[#ffdd9b]" : "border-transparent hover:bg-white/[0.06]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm",
                          active ? "bg-[#b8ffdd] text-[#072b32]" : "bg-white/[0.06]",
                        )}
                      >
                        {k + 1}
                      </span>
                      <span className="flex-1">{s.name}</span>
                      {active ? (
                        <AudioLines className="mr-1 h-4 w-4 text-[#ffca7a]" aria-hidden="true" />
                      ) : (
                        <Play className="mr-1 h-3.5 w-3.5 fill-current text-[#89b6b5]" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <p className="py-3 text-center text-sm text-[#afcacc] sm:text-left">A demonstration never changes your progress.</p>
      </div>
    </dialog>
  );
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#0b2436]/50 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffca7a]"
    >
      {children}
    </button>
  );
}

function LotusMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ffbd6b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20C6 14 9 7 12 4c3 3 6 10 0 16Zm0 0C7 20 2 16 2 9l6 2m4 9c5 0 10-4 10-11l-6 2" />
    </svg>
  );
}
