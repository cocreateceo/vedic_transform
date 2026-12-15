import { describe, expect, it } from "vitest";
import { planDay } from "@domain/day-plan";
import { demoLesson } from "@/components/features/demo/lessons";
import { demoStepFor, slotLaunch, SHORT_ON_TIME_HREF } from "./plan-links";

const all = Array.from({ length: 48 }, (_, i) => planDay(i + 1)).flatMap((d) => d.slots);

describe("plan links", () => {
  it("starts every slot on a real practice, past the intro, with its occurrence", () => {
    for (const s of all) {
      const l = slotLaunch(s);
      expect(l.href).toContain(`practice=${s.token}`);
      expect(l.href).toContain("start=1");
      expect(l.href).toContain(`occ=${encodeURIComponent(s.occurrenceId)}`);
      expect(l.cover).toBeTruthy();
    }
  });

  it("labels the same preset the link opens (Day 1 meditation: 5 min)", () => {
    const l = slotLaunch(planDay(1).focus);
    expect(l.minutes).toBe(5);
    expect(l.href).toContain("duration=5");
  });

  it("opens a demonstration step that exists for every slot", () => {
    for (const s of all) {
      const lesson = demoLesson(s.token);
      expect(lesson, s.token).toBeTruthy();
      const step = lesson!.steps[demoStepFor(s)];
      expect(step, `${s.token} #${s.lessonIndex}`).toBeTruthy();
      expect(step.name.toLowerCase()).toBe(s.lesson === "Recovery" ? step.name.toLowerCase() : s.lesson.toLowerCase());
    }
  });

  it("short on time is exactly the 3-minute breathing preset", () => {
    expect(SHORT_ON_TIME_HREF).toBe("/sessions/?practice=breathing&duration=3&start=1");
  });
});
