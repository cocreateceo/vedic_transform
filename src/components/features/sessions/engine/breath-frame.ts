// Breathing-trainer math — pure, clock-derived, unit-tested.
//
// The active breath phase is always DERIVED from the engine's pause-aware
// elapsed seconds; nothing decrements. A backgrounded tab lands on exactly
// the phase the wall clock says it should be in.

export type BreathPhaseName =
  | "inhale"
  | "holdAfterInhale"
  | "exhale"
  | "holdAfterExhale";

export interface TrainerPhase {
  name: BreathPhaseName;
  durationSeconds: number;
  label: string;
  instruction: string;
  audioSrc?: string;
  /** Lotus/orb openness targets: 0 = fully exhaled, 1 = fully inhaled. */
  fromOpenness: number;
  toOpenness: number;
}

export interface TrainerPattern {
  id: string;
  title: string;
  /** Compact timing display, e.g. "4 — 2 — 6". */
  timing: string;
  description: string;
  purpose: "calm" | "focus" | "balance";
  difficulty: "beginner" | "advanced";
  recommended?: boolean;
  holdsOptional?: boolean;
  phases: TrainerPhase[];
}

export interface BreathFrame {
  cycleIndex: number;
  phase: TrainerPhase;
  phaseIndex: number;
  /** 0..1 within the current phase. */
  phaseProgress: number;
  phaseRemainingSeconds: number;
}

export function cycleSeconds(pattern: TrainerPattern): number {
  return pattern.phases.reduce((sum, p) => sum + p.durationSeconds, 0);
}

export function getBreathFrame(
  elapsedSeconds: number,
  pattern: TrainerPattern,
): BreathFrame {
  const cycle = cycleSeconds(pattern);
  const safeElapsed = Math.max(0, elapsedSeconds);
  const cycleIndex = Math.floor(safeElapsed / cycle);
  let within = safeElapsed % cycle;
  for (let i = 0; i < pattern.phases.length; i++) {
    const p = pattern.phases[i];
    if (within < p.durationSeconds) {
      return {
        cycleIndex,
        phase: p,
        phaseIndex: i,
        phaseProgress: within / p.durationSeconds,
        phaseRemainingSeconds: p.durationSeconds - within,
      };
    }
    within -= p.durationSeconds;
  }
  // Floating-point edge: land on the final instant of the last phase.
  const last = pattern.phases.length - 1;
  return {
    cycleIndex,
    phase: pattern.phases[last],
    phaseIndex: last,
    phaseProgress: 1,
    phaseRemainingSeconds: 0,
  };
}

/** Lotus openness for a frame — inhale opens, exhale closes, holds hold. */
export function opennessAt(frame: BreathFrame): number {
  const { fromOpenness, toOpenness } = frame.phase;
  return fromOpenness + (toOpenness - fromOpenness) * frame.phaseProgress;
}

export interface BreathingPlan {
  introductionSeconds: number;
  cycleCount: number;
  practiceSeconds: number;
  closingSeconds: number;
}

/**
 * Fit whole cycles into the chosen duration. The session must end on a
 * complete cycle — never mid-exhale — so the closing segment absorbs the
 * remainder and the stated total stays exact.
 */
export function planBreathing(
  totalSeconds: number,
  pattern: TrainerPattern,
  introductionSeconds: number,
  plannedClosingSeconds: number,
): BreathingPlan {
  const cycle = cycleSeconds(pattern);
  const available = totalSeconds - introductionSeconds - plannedClosingSeconds;
  const cycleCount = Math.max(1, Math.floor(available / cycle));
  const practiceSeconds = cycleCount * cycle;
  return {
    introductionSeconds,
    cycleCount,
    practiceSeconds,
    closingSeconds: totalSeconds - introductionSeconds - practiceSeconds,
  };
}

/** The no-hold twin of a pattern (Skip Holds applies this at the next
 *  cycle boundary). Patterns that are all holds stay unchanged. */
export function withoutHolds(pattern: TrainerPattern): TrainerPattern {
  const phases = pattern.phases.filter(
    (p) => p.name === "inhale" || p.name === "exhale",
  );
  if (phases.length === pattern.phases.length || phases.length === 0) return pattern;
  return {
    ...pattern,
    id: `${pattern.id}-no-hold`,
    timing: phases.map((p) => p.durationSeconds).join(" — "),
    phases,
  };
}

/**
 * The cycle window actually used once holds are removed mid-run (or from
 * the start with skipAt = 0). Whole original cycles run up to the next
 * boundary after skipAt, then whole no-hold cycles fill what remains; any
 * remainder seconds fall through to the closing segment so the practice
 * still never ends mid-breath and the step total stays exact.
 */
export function effectivePracticeSeconds(
  practiceSeconds: number,
  pattern: TrainerPattern,
  skipAt: number | null,
): number {
  if (skipAt === null) return practiceSeconds;
  const noHold = withoutHolds(pattern);
  if (noHold === pattern) return practiceSeconds;
  const cycA = cycleSeconds(pattern);
  const boundary = Math.min(practiceSeconds, Math.ceil(skipAt / cycA) * cycA);
  const cycB = cycleSeconds(noHold);
  return boundary + Math.floor((practiceSeconds - boundary) / cycB) * cycB;
}

/**
 * Which guidance a phase boundary gets under a voice schedule.
 * - "full": voice on cycles 0–1 and the final two, reminders elsewhere
 * - "light": voice on cycle 0 and the final two
 * - "sound-only": never voice — tones/captions carry the rhythm
 */
export function shouldVoicePhase(
  mode: "full" | "light" | "sound-only",
  cycleIndex: number,
  totalCycles: number,
): boolean {
  if (mode === "sound-only") return false;
  const finalTwo = cycleIndex >= totalCycles - 2;
  if (mode === "full") return cycleIndex < 2 || finalTwo;
  return cycleIndex < 1 || finalTwo;
}
