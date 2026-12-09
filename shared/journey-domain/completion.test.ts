import { describe, expect, test } from "vitest";
import {
  CERTIFICATE_MIN_PRACTICE_DAYS,
  canStartNewCycle,
  summarizeCycle,
} from "./completion";

const START = "2026-10-01T09:00:00.000Z";
const day = (n: number) =>
  new Date(Date.parse(START) + (n - 1) * 86_400_000).toISOString().slice(0, 10);
const at = (n: number) => new Date(Date.parse(START) + (n - 1) * 86_400_000 + 3_600_000);
const practiced = (n: number) => Array.from({ length: n }, (_, i) => day(i + 1));

describe("cycle summary", () => {
  test("counts distinct practice days inside the 48-day window only", () => {
    const dates = [day(1), day(1), day(2), day(48), day(49), "2026-09-30"];
    const s = summarizeCycle(START, dates, at(50));
    expect(s.practicedDays).toBe(3);
    expect(s.cycleDay).toBe(50);
  });

  test("day 47: certificate locked while the cycle runs", () => {
    const s = summarizeCycle(START, practiced(40), at(47));
    expect(s.certificate).toEqual({ status: "in-progress", daysLeft: 2 });
    expect(s.finished).toBe(false);
  });

  test("day 48 with enough practice: eligible", () => {
    const s = summarizeCycle(START, practiced(CERTIFICATE_MIN_PRACTICE_DAYS), at(48));
    expect(s.certificate.status).toBe("eligible");
    expect(s.finished).toBe(false);
  });

  test("day 48 with too little practice: not earned, and says how many were needed", () => {
    const s = summarizeCycle(START, practiced(10), at(48));
    expect(s.certificate).toEqual({
      status: "not-earned",
      practicedDays: 10,
      needed: CERTIFICATE_MIN_PRACTICE_DAYS,
    });
  });

  test("day 49+: the cycle is finished", () => {
    const s = summarizeCycle(START, practiced(48), at(49));
    expect(s.finished).toBe(true);
    expect(s.certificate.status).toBe("eligible");
    expect(s.lastDay).toBe(day(48));
  });
});

describe("starting another cycle", () => {
  test("only after the current cycle has finished", () => {
    expect(canStartNewCycle(null, at(1))).toBe(true);
    expect(canStartNewCycle({ startDate: START }, at(48))).toBe(false);
    expect(canStartNewCycle({ startDate: START }, at(49))).toBe(true);
  });
});
