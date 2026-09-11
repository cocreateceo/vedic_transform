import { describe, expect, test } from "vitest";
import {
  breathPhaseAt,
  cuesInWindow,
  elapsedSeconds,
  formatClock,
  isRunFresh,
  isTimedStep,
  legacyResumeStorageKey,
  makeStoredRunEnvelope,
  resumeStorageKey,
  validateStoredRunEnvelope,
  variantTotalSeconds,
  type StoredRun,
} from "./engine-core";
import type { SessionCue, SessionDurationVariant } from "./types";

const CUES: SessionCue[] = [
  { id: "a", atSeconds: 2, text: "settle" },
  { id: "b", atSeconds: 30, text: "anchor" },
  { id: "c", atSeconds: 60, text: "return" },
];

describe("cuesInWindow", () => {
  test("fires a cue exactly when its moment is crossed", () => {
    expect(cuesInWindow(CUES, 1, 2, new Set()).map((c) => c.id)).toEqual(["a"]);
  });

  test("does not re-fire an already-fired cue", () => {
    expect(cuesInWindow(CUES, 0, 10, new Set(["a"]))).toEqual([]);
  });

  test("a clock jump surfaces every missed cue, in order", () => {
    const ids = cuesInWindow(CUES, 1, 65, new Set()).map((c) => c.id);
    expect(ids).toEqual(["a", "b", "c"]);
  });

  test("no cues before their moment or on a stalled clock", () => {
    expect(cuesInWindow(CUES, 0, 1.9, new Set())).toEqual([]);
    expect(cuesInWindow(CUES, 5, 5, new Set())).toEqual([]);
  });

  test("boundary is half-open: a cue at prevElapsed does not fire again", () => {
    expect(cuesInWindow(CUES, 2, 3, new Set())).toEqual([]);
  });
});

describe("elapsedSeconds", () => {
  test("running clock is anchored to absolute time", () => {
    expect(elapsedSeconds(10_000, 5, 8_000)).toBe(7);
  });

  test("paused clock returns banked time only", () => {
    expect(elapsedSeconds(99_999, 42, null)).toBe(42);
  });

  test("pause/resume banks time across segments", () => {
    // Ran 8s, paused (banked 8), resumed at t=20s, now t=23s → 11s.
    const banked = elapsedSeconds(18_000, 0, 10_000); // 8
    expect(elapsedSeconds(23_000, banked, 20_000)).toBe(11);
  });

  test("a backwards wall clock never produces negative progress", () => {
    expect(elapsedSeconds(7_000, 5, 8_000)).toBe(5);
  });
});

describe("variantTotalSeconds / isTimedStep", () => {
  const variant: SessionDurationVariant = {
    id: "v",
    label: "5 min",
    totalMinutes: 5,
    steps: [
      { id: "s1", title: "Arrive", type: "instruction" },
      { id: "s2", title: "Anchor", type: "timer", durationSeconds: 120 },
      { id: "s3", title: "Silence", type: "silence", durationSeconds: 150 },
      { id: "s4", title: "Close", type: "timer", durationSeconds: 30 },
    ],
  };

  test("total counts only timed steps", () => {
    expect(variantTotalSeconds(variant)).toBe(300);
  });

  test("timed vs untimed classification", () => {
    expect(isTimedStep(variant.steps[0])).toBe(false);
    expect(isTimedStep(variant.steps[1])).toBe(true);
    expect(isTimedStep({ id: "x", title: "x", type: "timer" })).toBe(false);
  });
});

describe("breathPhaseAt", () => {
  const pattern = { inhaleSeconds: 4, holdSeconds: 2, exhaleSeconds: 6 };

  test("walks inhale → hold → exhale across one cycle", () => {
    expect(breathPhaseAt(0, pattern).phase).toBe("inhale");
    expect(breathPhaseAt(4.5, pattern).phase).toBe("hold");
    expect(breathPhaseAt(7, pattern).phase).toBe("exhale");
  });

  test("cycle index increments each full cycle", () => {
    expect(breathPhaseAt(11, pattern).cycleIndex).toBe(0);
    expect(breathPhaseAt(12.5, pattern).cycleIndex).toBe(1);
    expect(breathPhaseAt(36.1, pattern).cycleIndex).toBe(3);
  });
});

describe("formatClock", () => {
  test("formats and clamps", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(-3)).toBe("0:00");
    expect(formatClock(600)).toBe("10:00");
  });
});

describe("scoped draft storage (privacy)", () => {
  const RUN: StoredRun = {
    variantId: "12",
    stepIndex: 4,
    stepAccumulated: 30,
    moodBefore: null,
    savedAtMs: 1_000,
    answers: { gratitude: "private text A" },
  };
  const envA = makeStoredRunEnvelope("user-a", "morning-routine", RUN);

  test("keys are scoped by immutable user id and never collide across users or sessions", () => {
    expect(resumeStorageKey("user-a", "morning-routine")).toBe(
      "guided-session:v2:user-a:morning-routine",
    );
    expect(resumeStorageKey("user-a", "morning-routine")).not.toBe(
      resumeStorageKey("user-b", "morning-routine"),
    );
    expect(resumeStorageKey("user-a", "meditation")).not.toBe(
      resumeStorageKey("user-a", "morning-routine"),
    );
    // Legacy format carries no owner — it exists only to be deleted.
    expect(legacyResumeStorageKey("morning-routine")).toBe(
      "guided-session-run-morning-routine",
    );
  });

  test("owner is validated INSIDE the envelope — user B never restores user A's draft", () => {
    const now = 2_000;
    expect(validateStoredRunEnvelope(envA, "user-a", "morning-routine", now)).toEqual(RUN);
    expect(validateStoredRunEnvelope(envA, "user-b", "morning-routine", now)).toBeNull();
  });

  test("session mismatch, wrong schema, malformed shapes, and stale runs are all rejected", () => {
    const now = 2_000;
    expect(validateStoredRunEnvelope(envA, "user-a", "meditation", now)).toBeNull();
    expect(
      validateStoredRunEnvelope({ ...envA, schemaVersion: 1 }, "user-a", "morning-routine", now),
    ).toBeNull();
    // A legacy bare StoredRun (no envelope) is never restored.
    expect(validateStoredRunEnvelope(RUN, "user-a", "morning-routine", now)).toBeNull();
    expect(validateStoredRunEnvelope(null, "user-a", "morning-routine", now)).toBeNull();
    expect(validateStoredRunEnvelope("junk", "user-a", "morning-routine", now)).toBeNull();
    expect(
      validateStoredRunEnvelope(
        { ...envA, run: { variantId: 5 } },
        "user-a",
        "morning-routine",
        now,
      ),
    ).toBeNull();
    // Existing 12h TTL still enforced through the envelope path.
    expect(
      validateStoredRunEnvelope(envA, "user-a", "morning-routine", 13 * 60 * 60 * 1000 + 1_000),
    ).toBeNull();
  });

  test("a valid restore returns the run without mutating it (draft ≠ completion)", () => {
    const run = validateStoredRunEnvelope(envA, "user-a", "morning-routine", 2_000)!;
    expect(run.answers?.gratitude).toBe("private text A");
    expect(run.stepIndex).toBe(4);
  });

  test("stored run keeps activityId and occurrenceId through the envelope", () => {
    const run: StoredRun = {
      variantId: "standard",
      stepIndex: 0,
      stepAccumulated: 0,
      moodBefore: null,
      savedAtMs: 1,
      activityId: "meditation",
      occurrenceId: "d03:morning:meditation",
    };
    const env = makeStoredRunEnvelope("user-a", "meditation", run);
    const back = validateStoredRunEnvelope(env, "user-a", "meditation", env.updatedAtMs + 1);
    expect(back?.activityId).toBe("meditation");
    expect(back?.occurrenceId).toBe("d03:morning:meditation");
  });
});

describe("isRunFresh", () => {
  const run = {
    variantId: "v",
    stepIndex: 1,
    stepAccumulated: 30,
    moodBefore: null,
    savedAtMs: 0,
  };

  test("fresh within 12h, stale after", () => {
    expect(isRunFresh(run, 11 * 60 * 60 * 1000)).toBe(true);
    expect(isRunFresh(run, 13 * 60 * 60 * 1000)).toBe(false);
  });
});
