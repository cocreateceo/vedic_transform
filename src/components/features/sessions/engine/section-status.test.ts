import { describe, expect, test } from "vitest";
import {
  canNavigateToSection,
  getSectionStatus,
  resolveSections,
  sectionIndexForStep,
  sectionShowsInternalProgress,
} from "./section-status";
import type { SessionSectionDefinition, SessionStep } from "./types";

const STEPS: SessionStep[] = [
  { id: "arrival", title: "Arrive", type: "instruction" },
  { id: "anchor", title: "Anchor", type: "timer", durationSeconds: 60 },
  { id: "open", title: "Open", type: "silence", durationSeconds: 120 },
  { id: "closing", title: "Close", type: "timer", durationSeconds: 30 },
];

const SECTIONS: SessionSectionDefinition[] = [
  { id: "arrive", label: "Arrive", icon: "circle", stepIds: ["arrival"] },
  { id: "practice", label: "Practice", icon: "wind", stepIds: ["anchor", "body", "open"] },
  { id: "return", label: "Return", icon: "check", stepIds: ["closing"], canRevisit: false },
];

describe("resolveSections", () => {
  test("narrows stepIds to the active variant and keeps non-empty sections", () => {
    const resolved = resolveSections(SECTIONS, STEPS);
    expect(resolved).toHaveLength(3);
    // "body" doesn't exist in this variant — silently dropped.
    expect(resolved[1].presentStepIds).toEqual(["anchor", "open"]);
  });

  test("no sections → one rail item per step", () => {
    const resolved = resolveSections(undefined, STEPS);
    expect(resolved.map((s) => s.label)).toEqual(["Arrive", "Anchor", "Open", "Close"]);
  });

  test("sectionIndexForStep finds the owning section", () => {
    const resolved = resolveSections(SECTIONS, STEPS);
    expect(sectionIndexForStep(resolved, "open")).toBe(1);
    expect(sectionIndexForStep(resolved, "nope")).toBe(-1);
  });
});

describe("getSectionStatus", () => {
  const resolved = resolveSections(SECTIONS, STEPS);

  test("active / completed / disabled around the current section", () => {
    const completed = new Set(["arrival"]);
    const skipped = new Set<string>();
    expect(getSectionStatus(resolved[0], 0, 1, completed, skipped)).toBe("completed");
    expect(getSectionStatus(resolved[1], 1, 1, completed, skipped)).toBe("active");
    expect(getSectionStatus(resolved[2], 2, 1, completed, skipped)).toBe("disabled");
  });

  test("fully skipped reads skipped; a completed/skipped mix reads completed-with-skip", () => {
    expect(
      getSectionStatus(resolved[1], 1, 2, new Set(), new Set(["anchor", "open"])),
    ).toBe("skipped");
    expect(
      getSectionStatus(resolved[1], 1, 2, new Set(["anchor"]), new Set(["open"])),
    ).toBe("completed-with-skip");
    expect(
      getSectionStatus(resolved[1], 1, 2, new Set(["anchor", "open"]), new Set()),
    ).toBe("completed");
  });

  test("completed-with-skip respects canRevisit like completed", () => {
    expect(canNavigateToSection("completed-with-skip", resolved[0])).toBe(true);
    expect(canNavigateToSection("completed-with-skip", resolved[2])).toBe(false);
  });
});

describe("sectionShowsInternalProgress", () => {
  test("only a multi-step ACTIVE section shows internal progress", () => {
    const resolved = resolveSections(SECTIONS, STEPS);
    expect(sectionShowsInternalProgress(resolved[0])).toBe(false); // 1 step
    expect(sectionShowsInternalProgress(resolved[1])).toBe(true); // spans 2
    expect(sectionShowsInternalProgress(undefined)).toBe(false);
  });
});

describe("canNavigateToSection", () => {
  const resolved = resolveSections(SECTIONS, STEPS);

  test("completed sections are revisitable unless canRevisit === false", () => {
    expect(canNavigateToSection("completed", resolved[0])).toBe(true);
    expect(canNavigateToSection("completed", resolved[2])).toBe(false);
  });

  test("active, disabled, and upcoming (without jump-ahead) are not targets", () => {
    expect(canNavigateToSection("active", resolved[0])).toBe(false);
    expect(canNavigateToSection("disabled", resolved[2])).toBe(false);
    expect(canNavigateToSection("upcoming", resolved[1])).toBe(false);
  });

  test("upcoming with allowJumpAhead is a target", () => {
    const jumpy = { ...resolved[1], allowJumpAhead: true };
    expect(canNavigateToSection("upcoming", jumpy)).toBe(true);
  });
});
