import { describe, expect, test } from "vitest";
import { PILLAR_SLUGS } from "@domain/pillars";
import { PILLAR_PRACTICE } from "./pillar-practice";
import { sessionTabForParam } from "@/components/features/sessions/session-tabs";

describe("pillar → practice", () => {
  test("every pillar opens a practice that exists", () => {
    for (const slug of PILLAR_SLUGS) {
      const p = PILLAR_PRACTICE[slug];
      expect(p, slug).toBeDefined();
      expect(sessionTabForParam(p.key), `${slug} → ${p.key}`).toBeDefined();
    }
  });

  test("Sleep Optimization leads to the Sleep practice", () => {
    expect(PILLAR_PRACTICE["sleep-optimization"].key).toBe("sleep");
  });
});
