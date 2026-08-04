import { describe, expect, test } from "vitest";
import {
  cycleSeconds,
  getBreathFrame,
  opennessAt,
  planBreathing,
  shouldVoicePhase,
  withoutHolds,
  type TrainerPattern,
} from "./breath-frame";

const CALM_HOLD: TrainerPattern = {
  id: "calm-4-2-6",
  title: "Calm with Gentle Hold",
  timing: "4 — 2 — 6",
  description: "",
  purpose: "calm",
  difficulty: "beginner",
  holdsOptional: true,
  phases: [
    { name: "inhale", durationSeconds: 4, label: "Inhale", instruction: "Breathe in gently", fromOpenness: 0, toOpenness: 1 },
    { name: "holdAfterInhale", durationSeconds: 2, label: "Hold softly", instruction: "No strain", fromOpenness: 1, toOpenness: 1 },
    { name: "exhale", durationSeconds: 6, label: "Exhale", instruction: "Release slowly", fromOpenness: 1, toOpenness: 0 },
  ],
};

describe("getBreathFrame (4-2-6)", () => {
  test("inhale at 0s", () => {
    const f = getBreathFrame(0, CALM_HOLD);
    expect(f.phase.name).toBe("inhale");
    expect(f.cycleIndex).toBe(0);
    expect(f.phaseRemainingSeconds).toBe(4);
  });

  test("hold exactly at the 4s boundary", () => {
    expect(getBreathFrame(4, CALM_HOLD).phase.name).toBe("holdAfterInhale");
  });

  test("exhale at 6s, still cycle 0", () => {
    const f = getBreathFrame(6, CALM_HOLD);
    expect(f.phase.name).toBe("exhale");
    expect(f.cycleIndex).toBe(0);
  });

  test("next cycle starts exactly at 12s", () => {
    const f = getBreathFrame(12, CALM_HOLD);
    expect(f.phase.name).toBe("inhale");
    expect(f.cycleIndex).toBe(1);
  });

  test("a background jump across cycles lands correctly", () => {
    const f = getBreathFrame(12 * 7 + 5, CALM_HOLD); // 5s into cycle 7
    expect(f.cycleIndex).toBe(7);
    expect(f.phase.name).toBe("holdAfterInhale");
  });

  test("openness opens on inhale, holds, closes on exhale", () => {
    expect(opennessAt(getBreathFrame(2, CALM_HOLD))).toBeCloseTo(0.5);
    expect(opennessAt(getBreathFrame(5, CALM_HOLD))).toBe(1);
    expect(opennessAt(getBreathFrame(9, CALM_HOLD))).toBeCloseTo(0.5);
  });
});

describe("planBreathing", () => {
  test("six-minute Calm-with-Hold fits exactly 25 cycles", () => {
    const plan = planBreathing(360, CALM_HOLD, 30, 25);
    expect(plan.cycleCount).toBe(25);
    expect(plan.practiceSeconds).toBe(300);
    expect(plan.closingSeconds).toBe(30);
    expect(plan.introductionSeconds + plan.practiceSeconds + plan.closingSeconds).toBe(360);
  });

  test("3 and 10 minute plans stay exact and end on a cycle boundary", () => {
    for (const [total, intro, close] of [
      [180, 20, 20],
      [600, 40, 30],
    ] as const) {
      const plan = planBreathing(total, CALM_HOLD, intro, close);
      expect(plan.practiceSeconds % cycleSeconds(CALM_HOLD)).toBe(0);
      expect(plan.introductionSeconds + plan.practiceSeconds + plan.closingSeconds).toBe(total);
      expect(plan.closingSeconds).toBeGreaterThanOrEqual(close);
    }
  });

  test("always at least one cycle", () => {
    expect(planBreathing(30, CALM_HOLD, 10, 10).cycleCount).toBe(1);
  });
});

describe("withoutHolds", () => {
  test("drops holds and keeps inhale/exhale timing", () => {
    const p = withoutHolds(CALM_HOLD);
    expect(p.phases.map((x) => x.name)).toEqual(["inhale", "exhale"]);
    expect(cycleSeconds(p)).toBe(10);
    expect(p.timing).toBe("4 — 6");
  });

  test("a pattern with no holds is returned unchanged", () => {
    const noHold = withoutHolds(CALM_HOLD);
    expect(withoutHolds(noHold)).toBe(noHold);
  });
});

describe("shouldVoicePhase", () => {
  test("full: first two and final two cycles", () => {
    expect(shouldVoicePhase("full", 0, 25)).toBe(true);
    expect(shouldVoicePhase("full", 1, 25)).toBe(true);
    expect(shouldVoicePhase("full", 10, 25)).toBe(false);
    expect(shouldVoicePhase("full", 23, 25)).toBe(true);
    expect(shouldVoicePhase("full", 24, 25)).toBe(true);
  });

  test("light: first and final two; sound-only: never", () => {
    expect(shouldVoicePhase("light", 0, 25)).toBe(true);
    expect(shouldVoicePhase("light", 1, 25)).toBe(false);
    expect(shouldVoicePhase("light", 24, 25)).toBe(true);
    expect(shouldVoicePhase("sound-only", 0, 25)).toBe(false);
  });
});
