import { describe, expect, test } from "vitest";
import { LIBRARY_PRACTICES } from "@/components/features/sessions/library/catalog";
import { DEMO_LESSONS, demoLesson } from "./lessons";
import { demoDuration, renderDemo } from "./scene";

describe("demonstration lessons", () => {
  test("every practice in the library has lessons", () => {
    for (const p of LIBRARY_PRACTICES) {
      const lesson = demoLesson(p.token);
      expect(lesson, p.token).toBeDefined();
      expect(lesson!.steps.length, p.token).toBeGreaterThan(0);
    }
    expect(DEMO_LESSONS).toHaveLength(LIBRARY_PRACTICES.length);
  });

  test("movement demonstrates the eight circuit exercises", () => {
    expect(demoLesson("movement")!.steps.map((s) => s.name)).toEqual([
      "Jumping Jacks",
      "Bodyweight Squats",
      "Push-ups",
      "Lunges",
      "Plank",
      "High Knees",
      "Mountain Climbers",
      "Burpees",
    ]);
  });

  test("every step renders non-empty SVG at the start and the middle", () => {
    for (const lesson of DEMO_LESSONS) {
      lesson.steps.forEach((_, i) => {
        const duration = demoDuration(lesson.token, i);
        expect(duration, `${lesson.token} ${i}`).toBeGreaterThan(0);
        for (const t of [0, duration / 2]) {
          const f = renderDemo(lesson.token, i, t, { idPrefix: "t" });
          expect(f, `${lesson.token} ${i} @${t}`).not.toBeNull();
          expect(f!.svg).toMatch(/^<svg[\s\S]+<\/svg>$/);
          expect(f!.svg.length).toBeGreaterThan(1000);
          expect(f!.svg).not.toMatch(/NaN|undefined/);
          expect(f!.label.length).toBeGreaterThan(0);
          expect(f!.duration).toBe(duration);
        }
        const still = renderDemo(lesson.token, i, 0, { still: true });
        expect(still!.svg, `${lesson.token} ${i} still`).not.toMatch(/NaN|undefined/);
      });
    }
  });

  test("SVG ids carry the instance prefix", () => {
    const a = renderDemo("yoga", 4, 3, { idPrefix: "one" })!.svg;
    const b = renderDemo("yoga", 4, 3, { idPrefix: "two" })!.svg;
    expect(a).toContain('id="one-skin"');
    expect(a).toContain("url(#one-");
    expect(a).not.toContain("url(#two-");
    expect(b).toContain('id="two-skin"');
    expect(a).not.toMatch(/url\(#(?!one-)/);
  });

  test("Warrior II shows both sides", () => {
    const d = demoDuration("yoga", 4);
    expect(renderDemo("yoga", 4, d * 0.25)!.side).toBe("first");
    expect(renderDemo("yoga", 4, d * 0.75)!.side).toBe("second");
  });

  test("unknown token or step returns null", () => {
    expect(renderDemo("nope", 0, 0)).toBeNull();
    expect(renderDemo("yoga", 99, 0)).toBeNull();
  });
});
