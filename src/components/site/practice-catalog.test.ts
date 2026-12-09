import { describe, expect, test } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { PRACTICE_CATALOG, practiceHref } from "./practice-catalog";
import { SESSION_TABS, sessionTabForParam } from "@/components/features/sessions/session-tabs";

describe("public practice catalog", () => {
  test("lists every practice in the app exactly once", () => {
    expect(PRACTICE_CATALOG).toHaveLength(SESSION_TABS.length);
    expect(new Set(PRACTICE_CATALOG.map((p) => p.token)).size).toBe(SESSION_TABS.length);
  });

  test("names and durations match the app", () => {
    for (const p of PRACTICE_CATALOG) {
      const tab = sessionTabForParam(p.token);
      expect(tab, p.token).toBeDefined();
      expect(p.name).toBe(tab!.name);
      expect(p.duration).toBe(tab!.duration);
    }
  });

  test("images exist", () => {
    for (const p of PRACTICE_CATALOG) {
      if (p.image) expect(existsSync(join(process.cwd(), "public", p.image)), p.image).toBe(true);
    }
  });

  test("meditation opens the free guest page; others go through sign-in", () => {
    expect(practiceHref("meditation")).toBe("/practice/meditation/");
    expect(practiceHref("sleep")).toBe("/sessions/?practice=sleep");
  });
});
