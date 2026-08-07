"use client";

// The live breathing phase trainer — rendered by the GuidedSessionEngine as
// the stage of the "cycles" step. The active phase is DERIVED from the
// engine's pause-aware clock (api.elapsed); nothing here decrements, so a
// backgrounded tab lands on exactly the right phase, and a jump across
// several cycles voices only the phase it lands in — never a backlog.

import { useCallback, useEffect, useRef, useState } from "react";
import { SkipForward } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { BreathingLotus } from "./breathing-lotus";
import { BreathingFigure } from "./breathing-figure";
import type { StepRenderApi } from "./engine/guided-session-engine";
import {
  cycleSeconds,
  effectivePracticeSeconds,
  getBreathFrame,
  opennessAt,
  shouldVoicePhase,
  withoutHolds,
  type BreathFrame,
  type TrainerPattern,
} from "./engine/breath-frame";

export type GuidanceMode = "full" | "light" | "sound-only";

// Cycle-milestone reminders — voiced where a recording exists, captions
// always. Keyed by the cycle index they appear on.
const REMINDERS: Array<{
  at: (total: number) => number;
  text: string;
  audioSrc?: string;
}> = [
  {
    at: () => 4,
    text: "Let your shoulders remain soft.",
    audioSrc: "/audio/morning/breathwork-shoulders-soft.mp3",
  },
  {
    at: (t) => Math.floor(t / 2),
    text: "Keep the breath comfortable and unforced.",
    audioSrc: "/audio/morning/breathwork-comfortable.mp3",
  },
  { at: (t) => t - 5, text: "You are entering the final part of the practice." },
];

interface TrainerProps extends StepRenderApi {
  pattern: TrainerPattern;
  guidance: GuidanceMode;
  /** Elapsed second at which Skip Holds was requested, or null. */
  skipAt: number | null;
  onSkipHolds: (atElapsed: number) => void;
  onResetSkip: () => void;
  /** Optional bookends inside the same step: a settling window before the
   *  first inhale and a natural-breath window after the last exhale, so a
   *  practice never opens or ends mid-cycle. */
  prepSeconds?: number;
  closingSeconds?: number;
  prepText?: string;
  closingText?: string;
  /** Spoken on the FINAL cycle's inhale INSTEAD of the normal inhale clip
   *  ("One final cycle. Inhale gently.") — never scheduled alongside it. */
  finalCycleAudioSrc?: string;
}

/** Frame + display cycle numbers, honoring a mid-run hold-skip that applies
 *  only from the next cycle boundary of the original pattern. */
function frameAt(
  elapsed: number,
  pattern: TrainerPattern,
  skipAt: number | null,
  durationSeconds: number,
): { frame: BreathFrame; cycleNumber: number; totalCycles: number; active: TrainerPattern } {
  const cycA = cycleSeconds(pattern);
  const noHold = withoutHolds(pattern);
  const baseTotal = Math.max(1, Math.round(durationSeconds / cycA));

  if (skipAt === null || noHold === pattern) {
    const frame = getBreathFrame(elapsed, pattern);
    return { frame, cycleNumber: frame.cycleIndex + 1, totalCycles: baseTotal, active: pattern };
  }

  const boundary = Math.ceil(skipAt / cycA) * cycA;
  const cyclesBefore = Math.round(boundary / cycA);
  const cycB = cycleSeconds(noHold);
  const totalCycles =
    cyclesBefore + Math.max(0, Math.floor((durationSeconds - boundary) / cycB));

  if (elapsed < boundary) {
    const frame = getBreathFrame(elapsed, pattern);
    return { frame, cycleNumber: frame.cycleIndex + 1, totalCycles, active: pattern };
  }
  const frame = getBreathFrame(elapsed - boundary, noHold);
  return {
    frame,
    cycleNumber: cyclesBefore + frame.cycleIndex + 1,
    totalCycles,
    active: noHold,
  };
}

export function BreathingTrainer({
  elapsed,
  durationSeconds,
  paused,
  voiceOn,
  pattern,
  guidance,
  skipAt,
  onSkipHolds,
  onResetSkip,
  prepSeconds = 0,
  closingSeconds = 0,
  prepText,
  closingText,
  finalCycleAudioSrc,
}: TrainerProps) {
  const [reminder, setReminder] = useState<string | null>(null);
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const reminderCycleRef = useRef<number>(-1);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // A stale skip request from a previous run resets when a fresh run mounts.
  useEffect(() => {
    if (skipAt !== null && elapsed < 1.5) onResetSkip();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only guard
  }, []);

  const playTone = useCallback((phase: BreathFrame["phase"]) => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      const t = ctx.currentTime;
      const rising = phase.name === "inhale";
      const holding = phase.name !== "inhale" && phase.name !== "exhale";
      osc.frequency.setValueAtTime(holding ? 330 : rising ? 220 : 440, t);
      if (!holding)
        osc.frequency.exponentialRampToValueAtTime(rising ? 440 : 220, t + 0.5);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.start(t);
      osc.stop(t + 0.6);
    } catch {}
  }, []);

  const playVoice = useCallback((src: string) => {
    const prev = voiceRef.current;
    if (prev) {
      try {
        prev.pause();
        prev.currentTime = 0;
      } catch {}
    }
    const a = new Audio(src);
    a.volume = 0.9;
    a.play().catch(() => {});
    voiceRef.current = a;
  }, []);

  useEffect(
    () => () => {
      try {
        voiceRef.current?.pause();
      } catch {}
      try {
        audioCtxRef.current?.close();
      } catch {}
    },
    [],
  );

  // The cycle window sits between the bookends; the frame math never sees
  // preparation or closing time.
  const rawPractice = Math.max(0, durationSeconds - prepSeconds - closingSeconds);
  // With holds removed, whole no-hold cycles fill the window and the
  // remainder becomes extra closing time — never a truncated breath.
  const practiceSeconds = effectivePracticeSeconds(rawPractice, pattern, skipAt);
  const inPrep = elapsed < prepSeconds;
  const inClosing = elapsed >= prepSeconds + practiceSeconds;
  const practiceElapsed = Math.min(
    Math.max(0, elapsed - prepSeconds),
    Math.max(0, practiceSeconds - 0.001),
  );

  const { frame, cycleNumber, totalCycles, active } = frameAt(
    practiceElapsed,
    pattern,
    skipAt,
    practiceSeconds,
  );

  // Phase-boundary guidance: exactly once per phase, only the phase we're in.
  // Silent during the preparation and closing bookends.
  useEffect(() => {
    if (paused || inPrep || inClosing) return;
    const key = `${active.id}:${frame.cycleIndex}:${frame.phase.name}`;
    if (lastKeyRef.current === key) return;
    const isFirstObservation = lastKeyRef.current === null;
    lastKeyRef.current = key;
    // A remount mid-practice (or return from background) observes the current
    // phase without replaying its cue from the top.
    if (isFirstObservation && elapsed > 1.5) return;
    if (!voiceOn) return;
    const isFinalCycleInhale =
      finalCycleAudioSrc &&
      frame.phase.name === "inhale" &&
      cycleNumber === totalCycles;
    if (isFinalCycleInhale) {
      // Replaces the normal inhale clip — the two are never scheduled
      // together.
      playVoice(finalCycleAudioSrc);
    } else if (
      frame.phase.audioSrc &&
      shouldVoicePhase(guidance, frame.cycleIndex, totalCycles)
    ) {
      playVoice(frame.phase.audioSrc);
    } else {
      playTone(frame.phase);
    }
  }, [frame.cycleIndex, frame.phase, active.id, paused, inPrep, inClosing, voiceOn, guidance, totalCycles, cycleNumber, finalCycleAudioSrc, elapsed, playVoice, playTone]);

  // Cycle-milestone reminders — caption-first (audio pending generation).
  useEffect(() => {
    const cycleIdx = cycleNumber - 1;
    if (reminderCycleRef.current === cycleIdx) return;
    reminderCycleRef.current = cycleIdx;
    const hit = REMINDERS.find((r) => r.at(totalCycles) === cycleIdx);
    if (hit) {
      setReminder(hit.text);
      if (voiceOn && hit.audioSrc && !inPrep && !inClosing) playVoice(hit.audioSrc);
    } else setReminder(null);
  }, [cycleNumber, totalCycles, voiceOn, inPrep, inClosing, playVoice]);

  // ── Bookend stages: static ring, no cycle machinery ────────────────
  if (inPrep || inClosing) {
    return (
      <div className="flex flex-col items-center gap-4 w-full">
        <div
          className="w-28 h-28 rounded-full border-4 border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center"
          aria-hidden="true"
        >
          <span className="text-2xl">🪷</span>
        </div>
        <p className="text-xl font-semibold text-[var(--color-text-primary)]">
          {inPrep ? "Settle In" : "Return to Your Natural Breath"}
        </p>
        <p className="max-w-md text-sm text-[var(--color-text-secondary)]">
          {inPrep
            ? (prepText ?? "Sit comfortably and let your shoulders soften.")
            : (closingText ??
              "Let go of the count. Notice your face, shoulders, chest, and abdomen.")}
        </p>
        {inPrep && pattern.holdsOptional && (
          skipAt === null ? (
            <button
              onClick={() => onSkipHolds(0)}
              className="text-xs font-medium underline-offset-2 hover:underline text-[var(--color-text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2 py-2"
            >
              Practice without holds
            </button>
          ) : (
            <p className="text-xs text-[var(--color-text-secondary)]">
              Holds removed. Continue with an easy inhale and longer exhale.
            </p>
          )
        )}
      </div>
    );
  }

  const openness = opennessAt(frame);
  const lotusPhase =
    frame.phase.name === "inhale"
      ? ("in" as const)
      : frame.phase.name === "exhale"
        ? ("out" as const)
        : ("hold" as const);
  const nextPhase = active.phases[(frame.phaseIndex + 1) % active.phases.length];
  const totalRemaining = Math.max(0, durationSeconds - elapsed);
  const holdsActive =
    active.phases.some((p) => p.name !== "inhale" && p.name !== "exhale") &&
    !!pattern.holdsOptional;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Central trainer — lotus opens with the inhale, closes with the exhale */}
      <div className="relative flex items-center justify-center" style={{ width: 300, height: 300 }}>
        <BreathingLotus openness={openness} phase={lotusPhase} className="w-full h-full" />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center text-[var(--color-text-primary)] drop-shadow-sm">
            <p className="text-xl font-semibold tracking-wide uppercase">
              {frame.phase.label}
            </p>
            <p className="text-4xl font-bold mt-1 tabular-nums">
              {Math.ceil(frame.phaseRemainingSeconds)}
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">
              {frame.phase.instruction}
            </p>
          </div>
        </div>
      </div>

      <BreathingFigure openness={openness} phase={lotusPhase} className="w-28 h-24" />

      {/* Session position — restrained, no per-second announcements */}
      <div className="flex items-center gap-6 text-center text-sm text-[var(--color-text-secondary)]">
        <span>
          Cycle <span className="font-semibold text-[var(--color-text-primary)]">{cycleNumber}</span> of {totalCycles}
        </span>
        <span className="tabular-nums">
          {Math.floor(totalRemaining / 60)}:{String(Math.floor(totalRemaining % 60)).padStart(2, "0")} remaining
        </span>
        <span>
          Next: {nextPhase.label} · {nextPhase.durationSeconds}s
        </span>
      </div>

      {/* Reminder line (caption-first until its audio exists) */}
      <p
        aria-live="polite"
        className={cn(
          "min-h-[1.25rem] text-sm italic text-amber-700 transition-opacity duration-500",
          reminder ? "opacity-100" : "opacity-0",
        )}
      >
        {reminder ?? ""}
      </p>

      {holdsActive && skipAt === null && (
        <button
          onClick={() => onSkipHolds(elapsed)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-orange-50"
        >
          <SkipForward className="w-3.5 h-3.5" /> Remove holds after this cycle
        </button>
      )}
      {skipAt !== null && holdsActive && (
        <p className="text-xs text-[var(--color-text-secondary)]">
          Holds will be removed from the next cycle.
        </p>
      )}
    </div>
  );
}
