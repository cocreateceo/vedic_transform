import { describe, expect, test } from "vitest";
import { MEDITATION_SESSION } from "./meditation";
import { NIDRA_SESSION } from "./nidra";
import { SLEEP_SESSION } from "./sleep";
import { SANDHYA_SESSION } from "./sandhya";
import { BRAHMAN_SESSION } from "./brahman";
import { BREATH_PATTERNS, buildBreathingDefinition } from "./breathing";
import {
  MORNING_SESSION,
  MORNING_CENTERING,
  breathworkBookends,
} from "./morning";
import { cycleSeconds, withoutHolds } from "../engine/breath-frame";
import { variantTotalSeconds } from "../engine/engine-core";
import type { SessionDefinition } from "../engine/types";

const TIMED_EXACT: SessionDefinition[] = [
  MEDITATION_SESSION,
  NIDRA_SESSION,
  BRAHMAN_SESSION,
  // Breathing is built per pattern — every pattern's build must stay exact.
  ...BREATH_PATTERNS.map(buildBreathingDefinition),
];
// Sleep's checklist and Sandhya's mala are untimed, so their stated minutes
// are a floor for the timed portion, not an exact equality.
const TIMED_WITHIN: SessionDefinition[] = [
  SLEEP_SESSION,
  SANDHYA_SESSION,
  // Morning's untimed activities (wake, hydrate, journaling) dominate its
  // stated minutes; only breathwork/awareness/visualize are clocked.
  MORNING_SESSION,
];
const ALL = [...TIMED_EXACT, ...TIMED_WITHIN];

describe("session definitions", () => {
  test("fully-timed definitions sum exactly to their stated minutes", () => {
    for (const def of TIMED_EXACT) {
      for (const v of def.durationVariants) {
        expect(variantTotalSeconds(v), `${def.id}/${v.id}`).toBe(v.totalMinutes * 60);
      }
    }
  });

  test("hybrid definitions never claim less time than their timed steps", () => {
    for (const def of TIMED_WITHIN) {
      for (const v of def.durationVariants) {
        expect(variantTotalSeconds(v), `${def.id}/${v.id}`).toBeLessThanOrEqual(
          v.totalMinutes * 60,
        );
      }
    }
  });

  test("every cue fires strictly within its step's duration", () => {
    for (const def of ALL) {
      for (const v of def.durationVariants) {
        for (const s of v.steps) {
          for (const c of s.cues ?? []) {
            expect(c.atSeconds, `${def.id}/${v.id}/${s.id}/${c.id}`).toBeGreaterThanOrEqual(0);
            expect(c.atSeconds, `${def.id}/${v.id}/${s.id}/${c.id}`).toBeLessThan(
              s.durationSeconds ?? Infinity,
            );
          }
        }
      }
    }
  });

  test("cue and step ids are unique within their scope; cues always have text", () => {
    for (const def of ALL) {
      for (const v of def.durationVariants) {
        const stepIds = v.steps.map((s) => s.id);
        expect(new Set(stepIds).size, `${def.id}/${v.id}`).toBe(stepIds.length);
        for (const s of v.steps) {
          const ids = (s.cues ?? []).map((c) => c.id);
          expect(new Set(ids).size, `${def.id}/${v.id}/${s.id}`).toBe(ids.length);
          for (const c of s.cues ?? []) expect(c.text.length).toBeGreaterThan(0);
        }
      }
    }
  });

  test("phase-rail sections are valid: known steps, full coverage per variant", () => {
    for (const def of ALL) {
      if (!def.sections) continue;
      const sectionIds = def.sections.map((s) => s.id);
      expect(new Set(sectionIds).size, def.id).toBe(sectionIds.length);
      const allSectionStepIds = def.sections.flatMap((s) => s.stepIds);
      for (const v of def.durationVariants) {
        const stepIds = v.steps.map((s) => s.id);
        // Every step of every variant belongs to exactly one section.
        for (const id of stepIds) {
          expect(
            allSectionStepIds.filter((s) => s === id).length,
            `${def.id}/${v.id}/${id}`,
          ).toBe(1);
        }
        // Every section stepId that exists anywhere is a real step id in
        // at least one variant.
        const anyVariantSteps = new Set(
          def.durationVariants.flatMap((vv) => vv.steps.map((s) => s.id)),
        );
        for (const id of allSectionStepIds) {
          expect(anyVariantSteps.has(id), `${def.id} section step ${id}`).toBe(true);
        }
      }
    }
  });

  test("Wake Up: one shared untimed definition across every Morning variant", () => {
    const wakes = MORNING_SESSION.durationVariants.map(
      (v) => v.steps.find((s) => s.id === "wake")!,
    );
    // Same object reference — not three copies that could drift.
    expect(wakes[0]).toBe(wakes[1]);
    expect(wakes[1]).toBe(wakes[2]);
    expect(wakes[0].type).toBe("instruction");
    expect(wakes[0].durationSeconds).toBeUndefined();
    expect(wakes[0].affirmation).toBe("I am awake and present.");
    expect(wakes[0].continueLabel).toBe("I Am Present");
    expect(wakes[0].enterAudioTranscript).toContain("I am awake and present.");
    expect(wakes[0].layout).toBe("split");
  });

  test("Hydrate: one shared untimed action step with a respectful skip", () => {
    const hydrates = MORNING_SESSION.durationVariants.map(
      (v) => v.steps.find((s) => s.id === "hydrate")!,
    );
    expect(hydrates[0]).toBe(hydrates[1]);
    expect(hydrates[1]).toBe(hydrates[2]);
    expect(hydrates[0].type).toBe("instruction");
    expect(hydrates[0].durationSeconds).toBeUndefined();
    // Action presentation, not Wake Up's affirmation card.
    expect(hydrates[0].affirmation).toBeUndefined();
    expect(hydrates[0].continueLabel).toBe("I Drank My Water");
    expect(hydrates[0].skippable).toBe(true);
    expect(hydrates[0].skipLabel).toBe("Skip for now");
    expect(hydrates[0].enterAudioTranscript).toContain("full glass of water");
    // No invented amount input — nothing beyond the step itself.
    expect(hydrates[0].items).toBeUndefined();
    expect(hydrates[0].journalField).toBeUndefined();
  });

  test("Breathwork: whole cycles between bookends, totals untouched", () => {
    expect(cycleSeconds(MORNING_CENTERING)).toBe(12);
    expect(cycleSeconds(withoutHolds(MORNING_CENTERING))).toBe(10);
    // Existing totals preserved exactly: 90 / 120 / 240 seconds.
    const durations = MORNING_SESSION.durationVariants.map(
      (v) => v.steps.find((s) => s.id === "breathwork")!.durationSeconds!,
    );
    expect(durations).toEqual([90, 120, 240]);
    for (const d of durations) {
      const { prep, closing } = breathworkBookends(d);
      const practice = d - prep - closing;
      // The cycle window always holds whole 12-second cycles — the step
      // can never end mid-inhale, mid-hold, or mid-exhale.
      expect(practice % 12, `duration ${d}`).toBe(0);
      expect(practice / 12).toBeGreaterThanOrEqual(4);
    }
    const bw = MORNING_SESSION.durationVariants[0].steps.find(
      (s) => s.id === "breathwork",
    )!;
    expect(bw.requireConfirm).toBe(true);
    expect(bw.continueLabel).toBe("I Am Centered");
    expect(bw.enterAudioTranscript).toContain("This pattern repeats");
  });

  test("Morning steps carry intentional action labels", () => {
    const std = MORNING_SESSION.durationVariants.find((v) => v.id === "12")!;
    const labels = Object.fromEntries(
      std.steps.filter((s) => s.continueLabel).map((s) => [s.id, s.continueLabel]),
    );
    expect(labels).toEqual({
      wake: "I Am Present",
      hydrate: "I Drank My Water",
      breathwork: "I Am Centered",
      gratitude: "Save My Gratitude",
      intention: "Set My Intention",
    });
  });

  test("default duration variant exists on every definition", () => {
    for (const def of ALL) {
      expect(
        def.durationVariants.some((v) => v.id === def.defaultDurationId),
        def.id,
      ).toBe(true);
    }
  });

  test("timed step types always carry a duration; untimed never block on one", () => {
    for (const def of ALL) {
      for (const v of def.durationVariants) {
        for (const s of v.steps) {
          if (["timer", "silence", "breathing", "transition"].includes(s.type)) {
            expect(s.durationSeconds ?? 0, `${def.id}/${v.id}/${s.id}`).toBeGreaterThan(0);
          }
          if (s.type === "checklist") {
            expect((s.items ?? []).length, `${def.id}/${v.id}/${s.id}`).toBeGreaterThan(0);
          }
        }
      }
    }
  });
});
