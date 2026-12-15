import { describe, expect, it } from "vitest";
import { demoStepIndex } from "./guided-session-engine";

describe("demoStepIndex", () => {
  it("matches by name, then prefix, then position", () => {
    expect(demoStepIndex("meditation", ["Breath Anchor", "Breath"], 1)).toBe(1);
    expect(demoStepIndex("meditation", ["Open Awareness"], 0)).toBe(3);
    expect(demoStepIndex("morning-routine", ["Hydrate"], 0)).toBe(1);
    expect(demoStepIndex("meditation", ["Zzz"], 9)).toBe(4);
  });
  it("returns 0 for unknown practices", () => {
    expect(demoStepIndex("nope", ["x"], 3)).toBe(0);
  });
});
