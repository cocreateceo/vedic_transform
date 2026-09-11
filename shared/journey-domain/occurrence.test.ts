import { describe, expect, test } from "vitest";
import { makeOccurrenceId, parseOccurrenceId } from "./occurrence";

describe("occurrence ids", () => {
  test("format pads the day to two digits", () => {
    expect(makeOccurrenceId(8, "morning", "breath-reset")).toBe("d08:morning:breath-reset");
    expect(makeOccurrenceId(48, "evening", "sleep-prep")).toBe("d48:evening:sleep-prep");
    expect(makeOccurrenceId(0, "anytime", "thought-reset")).toBe("d00:anytime:thought-reset");
    expect(makeOccurrenceId(120, "anytime", "mantra")).toBe("d120:anytime:mantra");
  });
  test("round trip", () => {
    expect(parseOccurrenceId("d08:morning:breath-reset")).toEqual({
      journeyDay: 8,
      window: "morning",
      activityId: "breath-reset",
    });
  });
  test("rejects malformed, unknown window, unknown activity, non-string", () => {
    expect(parseOccurrenceId("8:morning:breath-reset")).toBeNull();
    expect(parseOccurrenceId("d8:morning:breath-reset")).toBeNull();
    expect(parseOccurrenceId("d08:noon:breath-reset")).toBeNull();
    expect(parseOccurrenceId("d08:morning:not-an-activity")).toBeNull();
    expect(parseOccurrenceId(42)).toBeNull();
    expect(parseOccurrenceId(null)).toBeNull();
  });
});
