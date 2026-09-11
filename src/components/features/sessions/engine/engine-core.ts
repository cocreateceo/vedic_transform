// Pure logic for the GuidedSessionEngine — no React, no DOM, no timers.
// Everything here is unit-tested; the component is a thin shell over it.

import type { SessionCue, SessionDurationVariant, SessionStep } from "./types";

/** Sum of all timed steps in a variant, in seconds. Untimed steps count 0. */
export function variantTotalSeconds(variant: SessionDurationVariant): number {
  return variant.steps.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0);
}

/** True when the step advances by clock rather than by user tap. */
export function isTimedStep(step: SessionStep): boolean {
  return (
    (step.type === "timer" ||
      step.type === "silence" ||
      step.type === "breathing" ||
      step.type === "transition") &&
    (step.durationSeconds ?? 0) > 0
  );
}

/**
 * Cues whose moment falls in the half-open window (prevElapsed, elapsed]
 * and that haven't fired yet, in firing order.
 *
 * The window form is what makes cues fire exactly once even when the clock
 * jumps — a backgrounded tab that wakes 40s later gets every missed cue in
 * one call, and the caller voices only the last while marking all as fired.
 */
/** Whether a cue participates in the given duration variant. */
export function cueEnabledForVariant(
  cue: SessionCue,
  variantId: string,
): boolean {
  return !cue.enabledForVariants || cue.enabledForVariants.includes(variantId);
}

export function cuesInWindow(
  cues: readonly SessionCue[] | undefined,
  prevElapsed: number,
  elapsed: number,
  fired: ReadonlySet<string>,
): SessionCue[] {
  if (!cues?.length || elapsed <= prevElapsed) return [];
  return cues
    .filter(
      (c) => !fired.has(c.id) && c.atSeconds > prevElapsed && c.atSeconds <= elapsed,
    )
    .sort((a, b) => a.atSeconds - b.atSeconds);
}

/**
 * Elapsed seconds for a step clock anchored to absolute timestamps.
 *
 * `accumulatedSeconds` is practice time banked across previous pauses;
 * `resumedAtMs` is the wall-clock instant the clock last started, or null
 * while paused. Absolute anchoring is what keeps the timer honest when the
 * tab is backgrounded, the device naps, or rendering stalls.
 */
export function elapsedSeconds(
  nowMs: number,
  accumulatedSeconds: number,
  resumedAtMs: number | null,
): number {
  if (resumedAtMs === null) return accumulatedSeconds;
  return accumulatedSeconds + Math.max(0, (nowMs - resumedAtMs) / 1000);
}

export type BreathPhase = "inhale" | "hold" | "exhale" | "hold-out";

/** Where in the inhale/hold/exhale/hold-out cycle a moment falls. */
export function breathPhaseAt(
  elapsed: number,
  pattern: { inhaleSeconds: number; holdSeconds?: number; exhaleSeconds: number; holdOutSeconds?: number },
): { phase: BreathPhase; cycleIndex: number } {
  const inhale = pattern.inhaleSeconds;
  const hold = pattern.holdSeconds ?? 0;
  const exhale = pattern.exhaleSeconds;
  const holdOut = pattern.holdOutSeconds ?? 0;
  const cycle = inhale + hold + exhale + holdOut;
  const cycleIndex = Math.floor(elapsed / cycle);
  const t = elapsed % cycle;
  let phase: BreathPhase;
  if (t < inhale) phase = "inhale";
  else if (t < inhale + hold) phase = "hold";
  else if (t < inhale + hold + exhale) phase = "exhale";
  else phase = "hold-out";
  return { phase, cycleIndex };
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toString().padStart(2, "0")}`;
}

// ── Resume persistence ────────────────────────────────────────────────
// A paused/interrupted run is stored per session so a refresh offers
// Resume instead of losing the practice. Audio never restarts on its own —
// the stored run only rehydrates after an explicit user gesture.

export interface StoredRun {
  variantId: string;
  stepIndex: number;
  /** Banked seconds inside the current step. */
  stepAccumulated: number;
  moodBefore: number | null;
  savedAtMs: number;
  /** Checklist items already ticked in the current step. */
  checked?: number[];
  /** Counter progress in the current step. */
  count?: number;
  /** Reflection/input drafts, keyed by step id. Drafts survive refresh but
   *  never imply completion and are journaled only on an explicit save. */
  answers?: Record<string, string>;
  /** Values actually committed via each step's save action — the journal
   *  source of truth. A draft alone is never committed. */
  committedValues?: Record<string, string>;
  /** Seal ledger: request keys that already SUCCEEDED (journal:<stepId>,
   *  checkin). Persisted after every success so a refresh or crash
   *  mid-seal can never duplicate a journal record on retry. */
  sealDone?: string[];
  /** Stable per-run id — the basis of server Idempotency-Keys
   *  ({runId}:gratitude etc). NEVER regenerated on refresh/resume. */
  runId?: string;
  /** Activity this run fulfils (registry id). Set at start, kept on resume. */
  activityId?: string;
  /** Prescribed occurrence (`?occ=`) this run fulfils, if any. */
  occurrenceId?: string;
}

const RESUME_TTL_MS = 12 * 60 * 60 * 1000;

export function isRunFresh(run: StoredRun, nowMs: number): boolean {
  return nowMs - run.savedAtMs < RESUME_TTL_MS;
}

// ── Scoped storage (v2) ──────────────────────────────────────────────
// Drafts hold private journal text, so records are scoped by the
// authenticated user's immutable id (never email/display name) AND carry
// owner metadata inside the envelope — the key alone is not trusted.
// NOTE: this prevents cross-ACCOUNT restoration through the app. Local
// storage remains plaintext: it is not encryption and offers no
// protection against same-origin scripts, XSS, devtools, or anyone
// sharing the browser profile.

export interface StoredRunEnvelopeV2 {
  schemaVersion: 2;
  owner: { userId: string };
  sessionDefinitionId: string;
  updatedAtMs: number;
  run: StoredRun;
}

const KEY_PREFIX = "guided-session:v2:";

export function resumeStorageKey(userScope: string, sessionId: string): string {
  return `${KEY_PREFIX}${userScope}:${sessionId}`;
}

/** Pre-scoping key format. Ownership of these records cannot be proven, so
 *  they are deleted unread — never migrated into the current account. */
export function legacyResumeStorageKey(sessionId: string): string {
  return `guided-session-run-${sessionId}`;
}

export function makeStoredRunEnvelope(
  userScope: string,
  sessionId: string,
  run: StoredRun,
): StoredRunEnvelopeV2 {
  return {
    schemaVersion: 2,
    owner: { userId: userScope },
    sessionDefinitionId: sessionId,
    updatedAtMs: run.savedAtMs,
    run,
  };
}

/** Validates a parsed envelope against the CURRENT user and session.
 *  Returns the run only when every check passes; callers must treat null
 *  as "remove the record" and must never log the payload. */
export function validateStoredRunEnvelope(
  raw: unknown,
  userScope: string,
  sessionId: string,
  nowMs: number,
): StoredRun | null {
  if (!raw || typeof raw !== "object") return null;
  const env = raw as Partial<StoredRunEnvelopeV2>;
  if (env.schemaVersion !== 2) return null;
  if (!env.owner || env.owner.userId !== userScope) return null;
  if (env.sessionDefinitionId !== sessionId) return null;
  const run = env.run as StoredRun | undefined;
  if (
    !run ||
    typeof run.variantId !== "string" ||
    typeof run.stepIndex !== "number" ||
    run.stepIndex < 0 ||
    typeof run.stepAccumulated !== "number" ||
    typeof run.savedAtMs !== "number" ||
    (run.activityId !== undefined && typeof run.activityId !== "string") ||
    (run.occurrenceId !== undefined && typeof run.occurrenceId !== "string")
  )
    return null;
  if (!isRunFresh(run, nowMs)) return null;
  return run;
}

/** Removes every stored guided-session run for one user scope — for
 *  sign-out and account switching. Other users' namespaces untouched. */
export function clearStoredRunsForScope(userScope: string): void {
  if (typeof window === "undefined") return;
  try {
    const prefix = `${KEY_PREFIX}${userScope}:`;
    const doomed: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(prefix)) doomed.push(key);
    }
    doomed.forEach((k) => window.localStorage.removeItem(k));
  } catch {}
}
