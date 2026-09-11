import { describe, expect, test } from "vitest";
import { computeWeeklyReflection } from "./weekly-reflection";

const START = "2026-08-01T00:00:00.000Z";
const args = (currentDay: number) => ({
  currentDay,
  startDate: START,
  checkins: [],
  moodLogs: [],
});

describe("weekly reflection window", () => {
  test("opens on the last day of a phase and stays for two more days", () => {
    expect(computeWeeklyReflection(args(6))).toBeNull();
    expect(computeWeeklyReflection(args(7))?.phaseEnded.id).toBe("foundation");
    expect(computeWeeklyReflection(args(9))?.phaseEnded.id).toBe("foundation");
    expect(computeWeeklyReflection(args(10))).toBeNull();
    expect(computeWeeklyReflection(args(23))?.phaseEnded.id).toBe("integration");
    expect(computeWeeklyReflection(args(48))?.phaseEnded.id).toBe("completion");
    expect(computeWeeklyReflection(args(50))?.phaseEnded.id).toBe("completion");
    expect(computeWeeklyReflection(args(51))).toBeNull();
  });
});
