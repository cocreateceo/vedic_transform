import { describe, expect, test } from "vitest";
import {
  CURRICULUM,
  PRIORITY_RANK,
  plannedMinutes,
  reflectionDays,
  resolveCurriculum,
  type CurriculumEntry,
} from "./curriculum";
import { ALL_PHASES } from "./phases";
import { getActivity } from "./activities";

const ids = (entries: CurriculumEntry[]) => entries.map((e) => e.activityId).sort();
const find = (entries: CurriculumEntry[], id: string) => entries.find((e) => e.activityId === id);

describe("curriculum invariants", () => {
  test("six phases in phase order with matching ids", () => {
    expect(CURRICULUM.map((c) => c.phaseId)).toEqual(ALL_PHASES.map((p) => p.id));
  });
  test("every entry references a real activity, an allowed window, and a valid durationIndex", () => {
    for (const phase of CURRICULUM) {
      const all = [
        ...phase.defaults,
        ...phase.introductions.map((i) => i.entry),
        ...phase.specialDays.flatMap((s) => s.entries),
      ];
      for (const e of all) {
        const a = getActivity(e.activityId);
        expect(a, e.activityId).toBeDefined();
        const ok = a!.windows.includes("anytime") || a!.windows.includes(e.window);
        expect(ok, `${e.activityId} in ${e.window}`).toBe(true);
        expect(e.durationIndex ?? 0).toBeLessThan(a!.durations.length);
      }
    }
  });
  test("every introduction lies inside its phase range", () => {
    for (const phase of CURRICULUM) {
      const range = ALL_PHASES.find((p) => p.id === phase.phaseId)!.range;
      for (const i of phase.introductions) {
        expect(i.fromDay).toBeGreaterThanOrEqual(range[0]);
        expect(i.fromDay).toBeLessThanOrEqual(range[1]);
      }
    }
  });
  test("days 1-48: at least one required, at most two, planned required minutes <= 15", () => {
    for (let day = 1; day <= 48; day++) {
      const required = resolveCurriculum(day).filter((e) => e.priority === "required");
      expect(required.length, `day ${day}`).toBeGreaterThanOrEqual(1);
      expect(required.length, `day ${day}`).toBeLessThanOrEqual(2);
      const minutes = required.reduce((s, e) => s + plannedMinutes(e), 0);
      expect(minutes, `day ${day}`).toBeLessThanOrEqual(15);
    }
  });
  test("no duplicate (activity, window) pairs on any day", () => {
    for (let day = 1; day <= 49; day++) {
      const keys = resolveCurriculum(day).map((e) => `${e.activityId}|${e.window}`);
      expect(new Set(keys).size, `day ${day}`).toBe(keys.length);
    }
  });
  test("reflection days are the last day of each phase", () => {
    expect(reflectionDays()).toEqual([7, 15, 23, 31, 41, 48]);
  });
});

describe("resolveCurriculum", () => {
  test("day 1 is morning-core and sleep-prep only", () => {
    expect(ids(resolveCurriculum(1))).toEqual(["morning-core", "sleep-prep"]);
  });
  test("day 2 adds breath-reset in the daytime window", () => {
    expect(find(resolveCurriculum(2), "breath-reset")?.window).toBe("daytime");
    expect(find(resolveCurriculum(1), "breath-reset")).toBeUndefined();
  });
  test("day 7 has the phase reflection; day 8 does not", () => {
    expect(find(resolveCurriculum(7), "weekly-reflection")?.priority).toBe("core");
    expect(find(resolveCurriculum(8), "weekly-reflection")).toBeUndefined();
  });
  test("day 8 carries forward intention from Foundation, keeps Cleansing's own priorities", () => {
    const day8 = resolveCurriculum(8);
    expect(find(day8, "intention")?.priority).toBe("recommended");
    expect(find(day8, "breath-reset")?.priority).toBe("core");
    expect(find(day8, "thought-reset")).toBeUndefined();
  });
  test("introductions land on their day", () => {
    expect(find(resolveCurriculum(11), "meditation")).toBeUndefined();
    expect(find(resolveCurriculum(12), "meditation")?.priority).toBe("recommended");
    expect(find(resolveCurriculum(16), "healing")?.priority).toBe("core");
    expect(find(resolveCurriculum(24), "sandhya")?.window).toBe("evening");
    expect(find(resolveCurriculum(32), "manifestation")?.window).toBe("morning");
  });
  test("a later phase may demote a carried activity", () => {
    expect(find(resolveCurriculum(20), "healing")?.priority).toBe("core");
    expect(find(resolveCurriculum(24), "healing")?.priority).toBe("recommended");
  });
  test("day 48 has the reflection; day 49 resolves to Completion defaults without it", () => {
    expect(find(resolveCurriculum(48), "weekly-reflection")).toBeDefined();
    const day49 = resolveCurriculum(49);
    expect(find(day49, "weekly-reflection")).toBeUndefined();
    expect(find(day49, "morning-core")?.priority).toBe("required");
  });
  test("day 0 behaves like day 1", () => {
    expect(ids(resolveCurriculum(0))).toEqual(ids(resolveCurriculum(1)));
  });
  test("plannedMinutes honours durationIndex", () => {
    expect(plannedMinutes({ activityId: "morning-core", window: "morning", priority: "required" })).toBe(6);
    expect(plannedMinutes({ activityId: "morning-core", window: "morning", priority: "required", durationIndex: 1 })).toBe(12);
  });
  test("priority rank orders required first", () => {
    expect(PRIORITY_RANK.required).toBeLessThan(PRIORITY_RANK.core);
    expect(PRIORITY_RANK.core).toBeLessThan(PRIORITY_RANK.recommended);
    expect(PRIORITY_RANK.recommended).toBeLessThan(PRIORITY_RANK.optional);
  });
  test("a demotion sticks after the demoting phase ends", () => {
    expect(find(resolveCurriculum(24), "breath-reset")?.priority).toBe("recommended"); // Integration's default, not Foundation's core
    expect(find(resolveCurriculum(32), "healing")?.priority).toBe("recommended");      // Expansion's default, not Integration's core
    expect(find(resolveCurriculum(48), "healing")?.priority).toBe("recommended");
  });
  test("one activity carries exactly one window", () => {
    for (let day = 1; day <= 49; day++) {
      const ids = resolveCurriculum(day).map((e) => e.activityId);
      expect(new Set(ids).size, `day ${day}`).toBe(ids.length);
    }
  });
});
