import { describe, expect, test } from "vitest";
import { MEDITATION_SESSION } from "./meditation";
import { variantTotalSeconds } from "../engine/engine-core";

describe("MEDITATION_SESSION", () => {
  test("every variant's timed steps sum exactly to its stated minutes", () => {
    for (const v of MEDITATION_SESSION.durationVariants) {
      expect(variantTotalSeconds(v), v.id).toBe(v.totalMinutes * 60);
    }
  });

  test("every cue fires within its step's duration", () => {
    for (const v of MEDITATION_SESSION.durationVariants) {
      for (const s of v.steps) {
        for (const c of s.cues ?? []) {
          expect(c.atSeconds, `${v.id}/${s.id}/${c.id}`).toBeLessThan(
            s.durationSeconds ?? Infinity,
          );
        }
      }
    }
  });

  test("cue ids are unique within a step and every cue has caption text", () => {
    for (const v of MEDITATION_SESSION.durationVariants) {
      for (const s of v.steps) {
        const ids = (s.cues ?? []).map((c) => c.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const c of s.cues ?? []) expect(c.text.length).toBeGreaterThan(0);
      }
    }
  });

  test("the default duration variant exists", () => {
    expect(
      MEDITATION_SESSION.durationVariants.some(
        (v) => v.id === MEDITATION_SESSION.defaultDurationId,
      ),
    ).toBe(true);
  });
});
