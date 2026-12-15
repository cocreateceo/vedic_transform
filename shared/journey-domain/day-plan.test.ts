import { describe, expect, it } from "vitest";
import { planDay, coreSlots, slotDone, planDayNumber } from "./day-plan";
import { PLAN_DAYS, PLAN_LESSONS } from "./plan-data";
import { parseOccurrenceId } from "./occurrence";

const all = Array.from({ length: 48 }, (_, i) => planDay(i + 1));

describe("48-day plan", () => {
  it("has 48 days with lessons that exist", () => {
    expect(PLAN_DAYS).toHaveLength(48);
    for (const d of PLAN_DAYS) expect(PLAN_LESSONS[d.practice][d.lesson]).toBeTruthy();
  });

  it("matches the handoff's counts: 258 slots, 246 core, 12 optional", () => {
    const slots = all.flatMap((d) => d.slots);
    expect(slots).toHaveLength(258);
    expect(slots.filter((s) => s.optional)).toHaveLength(12);
    expect(all.flatMap(coreSlots)).toHaveLength(246);
  });

  it("gives every slot a valid, unique occurrence for its day", () => {
    for (const d of all) {
      const ids = d.slots.map((s) => s.occurrenceId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of d.slots) {
        const p = parseOccurrenceId(s.occurrenceId);
        expect(p, s.occurrenceId).not.toBeNull();
        expect(p!.journeyDay).toBe(d.day);
        expect(p!.activityId).toBe(s.activityId);
      }
      expect(d.slots.filter((s) => s.focus)).toHaveLength(1);
    }
  });

  it("puts the reviewed lessons on the reviewed days", () => {
    expect(planDay(1).focus.lesson).toBe("Breath anchor");
    expect(planDay(1).theme).toBe("Begin with one breath");
    expect(planDay(10).focus.lesson).toBe("Warrior II");
    expect(planDay(10).focus.token).toBe("yoga");
    expect(planDay(7).focus.token).toBe("thought-reset");
  });

  it("clamps out-of-range days", () => {
    expect(planDayNumber(0)).toBe(1);
    expect(planDayNumber(60)).toBe(48);
    expect(planDay(99).day).toBe(48);
  });

  it("counts a completion by occurrence or by activity on the same day", () => {
    const s = planDay(3).focus;
    expect(slotDone(s, 3, [{ occurrenceId: s.occurrenceId, activityId: "x", journeyDay: 9 }])).toBe(true);
    expect(slotDone(s, 3, [{ occurrenceId: "d03:anytime:other", activityId: s.activityId, journeyDay: 3 }])).toBe(true);
    expect(slotDone(s, 3, [{ occurrenceId: "d04:anytime:other", activityId: s.activityId, journeyDay: 4 }])).toBe(false);
  });
});
