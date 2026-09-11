import { describe, expect, test } from "vitest";
import {
  PILLAR_DATA,
  PILLAR_SLUGS,
  TOTAL_PILLARS,
  getPillarData,
  isPillarSlug,
  resolvePillar,
} from "./pillars";

describe("pillars", () => {
  test("eleven pillars, ids 1..11 in order, unique slugs", () => {
    expect(TOTAL_PILLARS).toBe(11);
    expect(PILLAR_DATA.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(new Set(PILLAR_SLUGS).size).toBe(11);
  });
  test("karma and durations match the values the backend awarded before", () => {
    expect(getPillarData("sandhya-meditation")?.karmaPointsBase).toBe(20);
    expect(getPillarData("nutrition-fasting")?.defaultDurationMinutes).toBe(0);
    expect(getPillarData("sleep-optimization")?.defaultDurationMinutes).toBe(0);
  });
  test("resolvePillar accepts slug, numeric id, and legacy slug-under-pillarId", () => {
    expect(resolvePillar({ pillarSlug: "movement" })?.id).toBe(5);
    expect(resolvePillar({ pillarId: 5 })?.slug).toBe("movement");
    expect(resolvePillar({ pillarId: "movement" })?.id).toBe(5);
    expect(resolvePillar({ pillarSlug: "nope" })).toBeNull();
    expect(resolvePillar({})).toBeNull();
  });
  test("isPillarSlug", () => {
    expect(isPillarSlug("gratitude")).toBe(true);
    expect(isPillarSlug("Gratitude")).toBe(false);
    expect(isPillarSlug(7)).toBe(false);
  });
});
