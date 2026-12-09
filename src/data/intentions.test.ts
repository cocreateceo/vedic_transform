import { describe, expect, test } from "vitest";
import { INTENTIONS } from "./intentions";
import { sessionTabForParam } from "@/components/features/sessions/session-tabs";

describe("intention cards", () => {
  test("every intention opens a real guided practice", () => {
    for (const i of INTENTIONS) {
      expect(sessionTabForParam(i.practice), i.key).toBeDefined();
    }
  });

  test("Calm opens Breathing and Deep Sleep opens Sleep", () => {
    const by = Object.fromEntries(INTENTIONS.map((i) => [i.key, sessionTabForParam(i.practice)?.name]));
    expect(by.calm).toBe("Breathing");
    expect(by.sleep).toBe("Sleep");
  });
});
