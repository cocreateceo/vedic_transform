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
  sessionPlan,
  variantOf,
  timingLabel,
  timingSummaryOf,
  REFLECT_PLAN_ID,
} from "./catalog";
import { resolveSections } from "../engine/section-status";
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

  describe("one step-count convention (library card, setup dialog, player panel)", () => {
    const byToken = (t: string) => LIBRARY_PRACTICES.find((p) => p.token === t)!;

    it("counts the closing Reflect/Seal item", () => {
      expect(stepsOf(byToken("morning-routine")).length).toBe(7);
      expect(stepsOf(byToken("morning-routine")).at(-1)!.name).toBe("Seal");
      expect(stepsOf(byToken("meditation"), "10").length).toBe(6);
      expect(stepsOf(byToken("meditation"), "10").at(-1)!.name).toBe("Reflect");
    });

    it("matches the player's rail (sections + Reflect) for every engine variant", () => {
      for (const p of LIBRARY_PRACTICES.filter((x) => x.definition)) {
        const def = p.definition!;
        for (const v of def.durationVariants) {
          const plan = sessionPlan(def, v);
          const sections = resolveSections(v.sections ?? def.sections, v.steps);
          expect(plan.map((x) => x.id), `${p.token}/${v.id}`).toEqual([
            ...sections.map((x) => x.id),
            REFLECT_PLAN_ID,
          ]);
          expect(stepsOf(p, v.id).map((x) => x.name)).toEqual(plan.map((x) => x.name));
        }
      }
    });

    it("falls back to the default variant for an unknown duration", () => {
      const m = byToken("meditation");
      expect(variantOf(m.definition!, "nope").id).toBe(m.definition!.defaultDurationId);
    });
  });

  describe("honest timing labels", () => {
    it("says when part of the run is self-paced", () => {
      expect(timingLabel(300, false, true)).toBe("5:00 timed · rest self-paced");
      expect(timingLabel(300, true, true)).toBe("5:00 remaining");
      expect(timingLabel(720, true, false)).toBe("12:00 timed");
      expect(timingLabel(0, false, true)).toBe("Self-paced");
      // A finished clock on a timed run is still a clock, not "Self-paced".
      expect(timingLabel(0, true, true, true)).toBe("0:00 remaining");
    });

    it("labels the 12-min Morning Routine as partly self-paced", () => {
      const morning = LIBRARY_PRACTICES.find((p) => p.token === "morning-routine")!;
      expect(timingSummaryOf(morning, "12")).toBe("5:00 timed · rest self-paced");
      const breathing = LIBRARY_PRACTICES.find((p) => p.token === "breathing")!;
      expect(timingSummaryOf(breathing, "3")).toBe("3:00 timed");
      expect(timingSummaryOf(LIBRARY_PRACTICES.find((p) => p.token === "dosha")!)).toBeNull();
    });
  });
});
