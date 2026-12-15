import { describe, expect, test } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { PRACTICE_CATALOG, practiceHref } from "./practice-catalog";
import { SESSION_TABS, sessionTabForParam } from "@/components/features/sessions/session-tabs";
import { badgeOf, libraryPractice, stepsOf } from "@/components/features/sessions/library/catalog";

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

  test("cards match the member Practice library", () => {
    for (const p of PRACTICE_CATALOG) {
      const lib = libraryPractice(p.token);
      expect(lib, p.token).toBeDefined();
      expect(p.kind, p.token).toBe(lib!.group);
      expect(p.tag, p.token).toBe(badgeOf(lib!));
      expect(p.detail, p.token).toBe(lib!.detail ?? `${stepsOf(lib!).length} steps`);
      expect(p.image, p.token).toBe(lib!.cover);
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
