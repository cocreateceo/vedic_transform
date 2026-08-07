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
  awarenessSegments,
  breathworkBookends,
  visualizationSegments,
} from "./morning";
import {
  cycleSeconds,
  effectivePracticeSeconds,
  withoutHolds,
} from "../engine/breath-frame";
import { THOUGHT_RESET_SESSION } from "./thought-reset";
import { STANDALONE_GRATITUDE_SESSION } from "./standalone-gratitude";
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
  // Thought Reset: only Observe is clocked; writing time dominates.
  THOUGHT_RESET_SESSION,
  // Standalone Gratitude: only Savor is clocked.
  STANDALONE_GRATITUDE_SESSION,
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
    expect(hydrates[0].enterAudioTranscript).toContain("unhurried sips");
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
    expect(bw.enterAudioTranscript).toContain("Inhale for four");
  });

  test("Breathwork no-hold mode: whole 10s cycles, remainder to closing, totals exact", () => {
    for (const v of MORNING_SESSION.durationVariants) {
      const d = v.steps.find((s) => s.id === "breathwork")!.durationSeconds!;
      const { prep, closing } = breathworkBookends(d);
      const raw = d - prep - closing;
      // Holds removed from the start (skipAt = 0): no-hold cycle is 10s.
      const eff = effectivePracticeSeconds(raw, MORNING_CENTERING, 0);
      expect(eff % 10, `duration ${d}`).toBe(0);
      expect(eff).toBeLessThanOrEqual(raw);
      // The remainder (raw - eff) is absorbed by closing; prep + eff +
      // (closing + remainder) still equals the exact variant total.
      expect(prep + eff + (closing + (raw - eff))).toBe(d);
    }
    // Mid-run removal: whole original cycles to the boundary, whole no-hold
    // cycles after, remainder ≥ 0.
    expect(effectivePracticeSeconds(72, MORNING_CENTERING, 30)).toBe(36 + 30);
    expect(effectivePracticeSeconds(72, MORNING_CENTERING, null)).toBe(72);
  });

  test("Awareness: durations preserved, one confirm-gated step, exact segments", () => {
    const durations = MORNING_SESSION.durationVariants.map(
      (v) => v.steps.find((s) => s.id === "awareness")!.durationSeconds!,
    );
    // Existing totals untouched.
    expect(durations).toEqual([45, 60, 120]);
    for (const d of durations) {
      const segs = awarenessSegments(d);
      expect(segs.map((s) => s.id)).toEqual([
        "arrive", "body", "breath", "senses", "mind", "integrate",
      ]);
      // Contiguous, ordered, and summing exactly to the total — rounding
      // remainder lands in Integrate.
      let at = 0;
      for (const s of segs) {
        expect(s.atSeconds).toBe(at);
        expect(s.durationSeconds).toBeGreaterThan(0);
        at += s.durationSeconds;
      }
      expect(at).toBe(d);
    }
    const aw = MORNING_SESSION.durationVariants[0].steps.find(
      (s) => s.id === "awareness",
    )!;
    expect(aw.requireConfirm).toBe(true);
    expect(aw.continueLabel).toBe("I Am Aware");
    // No invented input or journal field — observation only.
    expect(aw.journalField).toBeUndefined();
    expect(aw.enterAudioTranscript).toContain("natural rhythm");
  });

  test("Gratitude: shared untimed reflection, existing field, honest skip", () => {
    const grats = MORNING_SESSION.durationVariants.map(
      (v) => v.steps.find((s) => s.id === "gratitude")!,
    );
    expect(grats[0]).toBe(grats[1]);
    expect(grats[1]).toBe(grats[2]);
    expect(grats[0].type).toBe("input");
    expect(grats[0].durationSeconds).toBeUndefined();
    // The persisted field stays exactly as it was — no renames, no arrays,
    // no category/score/mood additions.
    expect(grats[0].journalField).toBe("gratitude");
    expect(grats[0].continueLabel).toBe("Save My Gratitude");
    expect(grats[0].skipLabel).toBe("Skip for now");
    // Truthful save copy: journaled at seal, and the copy says so.
    expect(grats[0].instruction).toContain("seal");
    expect(grats[0].enterAudioTranscript).toContain("One honest sentence");
    // Manifestation's section spans two steps → its internal strip
    // appears only there after the Gratitude transition.
    const manifest = MORNING_SESSION.sections!.find((s) => s.id === "manifestation")!;
    expect(manifest.stepIds).toEqual(["intention", "visualize"]);
  });

  test("Manifestation: grounded two-step section, field preserved, exact segments", () => {
    for (const v of MORNING_SESSION.durationVariants) {
      const intent = v.steps.find((s) => s.id === "intention")!;
      const vis = v.steps.find((s) => s.id === "visualize")!;
      // Existing persisted field untouched; section-level skip from intention.
      expect(intent.journalField).toBe("intention");
      expect(intent.skipScope).toBe("section");
      expect(intent.skipLabel).toBe("Skip Manifestation");
      // Visualization waits for explicit confirmation — no auto-advance.
      expect(vis.requireConfirm).toBe(true);
      expect(vis.continueLabel).toBe("Carry This Intention");
      // Segments contiguous and exact for the variant's preserved duration.
      const segs = visualizationSegments(vis.durationSeconds!);
      let at = 0;
      for (const s of segs) {
        expect(s.atSeconds).toBe(at);
        expect(s.durationSeconds).toBeGreaterThan(0);
        at += s.durationSeconds;
      }
      expect(at).toBe(vis.durationSeconds);
    }
    // Durations preserved exactly.
    expect(
      MORNING_SESSION.durationVariants.map(
        (v) => v.steps.find((s) => s.id === "visualize")!.durationSeconds,
      ),
    ).toEqual([60, 120, 180]);
    // No outcome-promising language in authored content.
    const vis = MORNING_SESSION.durationVariants[0].steps.find((s) => s.id === "visualize")!;
    expect(vis.enterAudioTranscript).toContain("You do not need to control every outcome");
  });

  test("Thought Reset: private structured entry, user-owned wording, honest save", () => {
    for (const v of THOUGHT_RESET_SESSION.durationVariants) {
      const capture = v.steps.find((s) => s.id === "capture")!;
      const reframe = v.steps.find((s) => s.id === "reframe")!;
      const act = v.steps.find((s) => s.id === "act")!;
      const obs = v.steps.find((s) => s.id === "observe")!;
      // Original + reframe are required text; action is respectfully optional.
      expect(capture.journalField).toBe("thoughtOriginal");
      expect(capture.requireText).toBe(true);
      expect(reframe.journalField).toBe("thoughtReframe");
      expect(reframe.requireText).toBe(true);
      expect(act.journalField).toBe("thoughtAction");
      expect(act.skipLabel).toBe("Save without an action");
      // Observation never traps: early continue from a short minimum.
      expect(obs.requireConfirm).toBe(true);
      expect(obs.minSeconds).toBeLessThan(obs.durationSeconds!);
      // No invalidating language anywhere in authored copy.
      const copy = v.steps.map((s) => `${s.instruction} ${(s.cues ?? []).map((c) => c.text).join(" ")}`).join(" ");
      expect(copy).not.toMatch(/false|only anxiety|ignore the thought/i);
    }
    expect(THOUGHT_RESET_SESSION.sealLabel).toBe("Save My Reset");
    expect(THOUGHT_RESET_SESSION.completeWithoutSaveLabel).toBe("Continue without saving");
    expect(THOUGHT_RESET_SESSION.pillarSlug).toBe("thoughts-intention");
  });

  test("Standalone Gratitude: positional fields, variant rails, honest savor", () => {
    const variants = STANDALONE_GRATITUDE_SESSION.durationVariants;
    // Quick: one entry → gratitude1 only. Standard adds gratitude2.
    // Extended adds gratitude3. Fields are positional, never compacted.
    const fieldsOf = (v: (typeof variants)[0]) =>
      v.steps.map((s) => s.journalField).filter((f) => /^gratitude[123]$/.test(f ?? ""));
    expect(fieldsOf(variants[0])).toEqual(["gratitude1"]);
    expect(fieldsOf(variants[1])).toEqual(["gratitude1", "gratitude2"]);
    expect(fieldsOf(variants[2])).toEqual(["gratitude1", "gratitude2", "gratitude3"]);
    for (const v of variants) {
      // Variant rails only show phases the variant actually contains.
      const sectionStepIds = v.sections!.flatMap((s) => s.stepIds);
      for (const id of sectionStepIds)
        expect(v.steps.some((s) => s.id === id), `${v.id}/${id}`).toBe(true);
      // Every entry is skippable and commits via Keep This Gratitude.
      for (const s of v.steps.filter((s) => s.journalField)) {
        expect(s.continueLabel).toBe("Keep This Gratitude");
        expect(s.skipLabel).toBe("Skip this prompt");
        expect(s.invalidatesOnChange).toEqual(["savor"]);
      }
      // Savor: timed, early-continue, auto-skipped when nothing committed.
      const savor = v.steps.find((s) => s.id === "savor")!;
      expect(savor.minSeconds).toBeLessThan(savor.durationSeconds!);
      expect(savor.autoSkipIfNoneCommitted!.length).toBeGreaterThan(0);
    }
    expect(STANDALONE_GRATITUDE_SESSION.sealLabel).toBe("Save My Gratitude");
    expect(STANDALONE_GRATITUDE_SESSION.completeWithoutSaveLabel).toBe(
      "Complete Without Saving",
    );
    // No coercive copy.
    const copy = variants.flatMap((v) => v.steps.map((s) => s.instruction ?? "")).join(" ");
    expect(copy.toLowerCase()).toContain("you do not need to force a feeling");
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
      awareness: "I Am Aware",
      gratitude: "Save My Gratitude",
      intention: "Set My Intention",
      visualize: "Carry This Intention",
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
