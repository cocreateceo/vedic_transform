import { describe, expect, test } from "vitest";
import {
  ACTIVITIES,
  ACTIVITY_IDS,
  activityForPractice,
  getActivity,
  isActivityId,
} from "./activities";
import { PILLAR_SLUGS } from "./pillars";

describe("activity registry invariants", () => {
  test("ids are unique kebab-case", () => {
    expect(new Set(ACTIVITY_IDS).size).toBe(ACTIVITIES.length);
    for (const id of ACTIVITY_IDS) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
  });
  test("every credited pillar exists", () => {
    for (const a of ACTIVITIES) {
      if (a.pillar) expect(PILLAR_SLUGS).toContain(a.pillar);
    }
  });
  test("durations ascend, are integers, and have at most one zero", () => {
    for (const a of ACTIVITIES) {
      expect(a.durations.length).toBeGreaterThan(0);
      for (let i = 0; i < a.durations.length; i++) {
        expect(Number.isInteger(a.durations[i])).toBe(true);
        if (i > 0) expect(a.durations[i]).toBeGreaterThan(a.durations[i - 1]);
      }
      expect(a.durations.filter((d) => d === 0).length).toBeLessThanOrEqual(1);
    }
  });
  test("windows are non-empty and anytime stands alone", () => {
    for (const a of ACTIVITIES) {
      expect(a.windows.length).toBeGreaterThan(0);
      if (a.windows.includes("anytime")) expect(a.windows).toEqual(["anytime"]);
    }
  });
  test("session destinations use unique practice tokens", () => {
    const tokens = ACTIVITIES.flatMap((a) =>
      a.destination.kind === "session" ? [a.destination.practice] : [],
    );
    expect(new Set(tokens).size).toBe(tokens.length);
  });
  test("credit preservation: the pillar each existing practice credits today", () => {
    const expected: Record<string, string | undefined> = {
      "morning-routine": "morning-initiation",
      dinacharya: "morning-initiation",
      breathing: "breathing-meditation",
      meditation: "healing-meditation",
      healing: "healing-meditation",
      nidra: "healing-meditation",
      "thought-reset": "thoughts-intention",
      "gratitude-practice": "gratitude",
      movement: "movement",
      yoga: "movement",
      fasting: "nutrition-fasting",
      sandhya: "sandhya-meditation",
      brahman: "brahman-connection",
      mantra: "brahman-connection",
      manasic: "brahman-connection",
      manifestation: "divine-manifestation",
      sleep: "sleep-optimization",
      dosha: undefined,
    };
    for (const [token, pillar] of Object.entries(expected)) {
      expect(activityForPractice(token)?.pillar, token).toBe(pillar);
    }
  });
  test("lookups", () => {
    expect(getActivity("breath-reset")?.durations).toEqual([3, 6, 10]);
    expect(getActivity("nope")).toBeUndefined();
    expect(isActivityId("mindful-meal")).toBe(true);
    expect(isActivityId("Mindful Meal")).toBe(false);
    expect(activityForPractice(null)).toBeUndefined();
    expect(activityForPractice("gratitude-practice")?.id).toBe("gratitude");
  });
  test("mindful-meal and weekly-reflection are the only non-session, non-journal activities", () => {
    const ids = ACTIVITIES.filter(
      (a) => a.destination.kind === "inline" || a.destination.kind === "route",
    ).map((a) => a.id);
    expect(ids.sort()).toEqual(["mindful-meal", "weekly-reflection"]);
  });
});
