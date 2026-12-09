import { describe, expect, test } from "vitest";
import { decideLifecycleEmail, type LifecycleState } from "./lifecycle";

const base: LifecycleState = {
  hasJourney: true,
  journeyDay: 1,
  daysSinceLastCheckin: 0,
  alreadySent: new Set(),
};

describe("decideLifecycleEmail", () => {
  test("no active journey → nothing", () => {
    expect(decideLifecycleEmail({ ...base, hasJourney: false })).toBeNull();
  });

  test("day 1 → welcome", () => {
    expect(decideLifecycleEmail(base)).toBe("welcome");
  });

  test("sends the latest milestone reached, inside its window", () => {
    expect(
      decideLifecycleEmail({
        ...base,
        journeyDay: 8,
        alreadySent: new Set(["welcome", "day3"]),
      }),
    ).toBe("day7");
  });

  test("does not resend a milestone already sent", () => {
    expect(
      decideLifecycleEmail({
        ...base,
        journeyDay: 7,
        alreadySent: new Set(["welcome", "day3", "day7"]),
      }),
    ).toBeNull();
  });

  test("day 48 → completion", () => {
    expect(
      decideLifecycleEmail({
        ...base,
        journeyDay: 48,
        alreadySent: new Set(["welcome", "day3", "day7", "day14", "day21", "day30"]),
      }),
    ).toBe("completion");
  });

  test("win-back fires after a 3-day lapse, ahead of milestones", () => {
    expect(
      decideLifecycleEmail({
        ...base,
        journeyDay: 10,
        daysSinceLastCheckin: 4,
        alreadySent: new Set(["welcome", "day3", "day7"]),
      }),
    ).toBe("winback");
  });

  test("win-back does not refire once sent (and no milestone is due yet)", () => {
    expect(
      decideLifecycleEmail({
        ...base,
        journeyDay: 8, // day7 sent, day14 not reached
        daysSinceLastCheckin: 5,
        alreadySent: new Set(["welcome", "day3", "day7", "winback"]),
      }),
    ).toBeNull();
  });

  test("never checked in → no win-back", () => {
    expect(
      decideLifecycleEmail({
        ...base,
        journeyDay: 5,
        daysSinceLastCheckin: null,
        alreadySent: new Set(["welcome", "day3"]),
      }),
    ).toBeNull();
  });
});

describe("decideLifecycleEmail: no backlog when email is switched on", () => {
  test("mid-journey member gets nothing between milestones", () => {
    expect(decideLifecycleEmail({ ...base, journeyDay: 40, alreadySent: new Set() })).toBeNull();
  });

  test("lower milestones never trickle out after a higher one", () => {
    expect(
      decideLifecycleEmail({ ...base, journeyDay: 31, alreadySent: new Set(["day30"]) }),
    ).toBeNull();
  });

  test("completion goes out in the week after day 48, not months later", () => {
    expect(decideLifecycleEmail({ ...base, journeyDay: 50 })).toBe("completion");
    expect(decideLifecycleEmail({ ...base, journeyDay: 120 })).toBeNull();
  });

  test("no win-back once the cycle is over", () => {
    expect(
      decideLifecycleEmail({ ...base, journeyDay: 90, daysSinceLastCheckin: 40 }),
    ).toBeNull();
  });
});
