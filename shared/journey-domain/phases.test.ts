import { describe, expect, test } from "vitest";
import {
  ALL_PHASES,
  getJourneyPhase,
  isPhaseTransitionDay,
  phaseLastDays,
} from "./phases";

describe("phases", () => {
  test("six phases with the locked ranges and no gaps", () => {
    expect(ALL_PHASES.map((p) => [p.id, ...p.range])).toEqual([
      ["foundation", 1, 7],
      ["cleansing", 8, 15],
      ["integration", 16, 23],
      ["expansion", 24, 31],
      ["manifestation", 32, 41],
      ["completion", 42, 48],
    ]);
    for (let i = 1; i < ALL_PHASES.length; i++) {
      expect(ALL_PHASES[i].range[0]).toBe(ALL_PHASES[i - 1].range[1] + 1);
    }
  });
  test("day lookups", () => {
    expect(getJourneyPhase(1).id).toBe("foundation");
    expect(getJourneyPhase(15).id).toBe("cleansing");
    expect(getJourneyPhase(48).id).toBe("completion");
    expect(getJourneyPhase(49).id).toBe("completed");
    expect(getJourneyPhase(0).id).toBe("foundation");
    expect(getJourneyPhase(Number.NaN).id).toBe("foundation");
  });
  test("transition days are phase starts", () => {
    expect([1, 8, 16, 24, 32, 42].every(isPhaseTransitionDay)).toBe(true);
    expect(isPhaseTransitionDay(7)).toBe(false);
  });
  test("phaseLastDays", () => {
    expect(phaseLastDays()).toEqual([7, 15, 23, 31, 41, 48]);
  });
  test("every phase has a completion phrase", () => {
    for (const p of ALL_PHASES) expect(p.completionPhrase.length).toBeGreaterThan(0);
  });
});
