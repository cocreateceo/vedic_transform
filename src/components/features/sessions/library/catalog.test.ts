import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { SESSION_TABS } from "../session-tabs";
import {
  LIBRARY_PRACTICES,
  badgeOf,
  durationsOf,
  shortestMinutes,
  stepsOf,
} from "./catalog";
import { practiceStartHref } from "./practice-setup-dialog";

describe("practice library catalogue", () => {
  it("has exactly one card per session, by token", () => {
    const tokens = SESSION_TABS.map((t) => t.key ?? t.slug).sort();
    expect(LIBRARY_PRACTICES.map((p) => p.token).sort()).toEqual(tokens);
  });

  it("has a cover image on disk for every practice", () => {
    for (const p of LIBRARY_PRACTICES) {
      expect(existsSync(join(process.cwd(), "public", p.cover)), p.cover).toBe(true);
    }
  });

  it("lists at least one step for every practice", () => {
    for (const p of LIBRARY_PRACTICES) expect(stepsOf(p).length, p.token).toBeGreaterThan(0);
  });

  it("takes engine durations from the definition, not hand-typed copy", () => {
    const meditation = LIBRARY_PRACTICES.find((p) => p.token === "meditation")!;
    expect(durationsOf(meditation).map((d) => d.id)).toEqual(["5", "10", "20"]);
    expect(badgeOf(meditation)).toBe("5–20 min");
    expect(shortestMinutes(meditation)).toBe(5);
  });

  it("shows engine step times that add up to the variant's timed steps", () => {
    const meditation = LIBRARY_PRACTICES.find((p) => p.token === "meditation")!;
    const variant = meditation.definition!.durationVariants.find((v) => v.id === "10")!;
    const timed = variant.steps.reduce((s, x) => s + (x.durationSeconds ?? 0), 0);
    expect(stepsOf(meditation, "10").reduce((s, x) => s + x.seconds, 0)).toBe(timed);
  });

  it("treats bespoke practices without a minute badge as self-paced", () => {
    const dosha = LIBRARY_PRACTICES.find((p) => p.token === "dosha")!;
    expect(shortestMinutes(dosha)).toBeNull(); // "8 questions" is a count
    const manasic = LIBRARY_PRACTICES.find((p) => p.token === "manasic")!;
    expect(shortestMinutes(manasic)).toBe(5);
    const dinacharya = LIBRARY_PRACTICES.find((p) => p.token === "dinacharya")!;
    expect(shortestMinutes(dinacharya)).toBeNull();
  });

  it("builds start links that skip the intro", () => {
    expect(practiceStartHref("meditation", "5")).toBe("/sessions/?practice=meditation&duration=5&start=1");
    expect(practiceStartHref("yoga")).toBe("/sessions/?practice=yoga&start=1");
  });
});
