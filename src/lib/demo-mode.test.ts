import { beforeEach, describe, expect, test, vi } from "vitest";
import { endDemo, exitDemo, isDemoMode, startDemo } from "./demo-mode";

// Minimal in-memory localStorage; the module only needs get/set/remove.
const store = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
vi.stubGlobal("localStorage", localStorage);
vi.stubGlobal("window", {});

beforeEach(() => localStorage.clear());

describe("demo mode", () => {
  test("a visitor enters and exits the preview with nothing left behind", () => {
    startDemo();
    expect(isDemoMode()).toBe(true);
    expect(localStorage.getItem("vedic-token")).toBe("demo");
    expect(exitDemo()).toBe(false);
    expect(isDemoMode()).toBe(false);
    expect(localStorage.getItem("vedic-token")).toBeNull();
    expect(localStorage.getItem("vedic-user")).toBeNull();
  });

  test("a signed-in member gets their own session back on exit", () => {
    localStorage.setItem("vedic-token", "real-token");
    localStorage.setItem("vedic-user", '{"id":"u1"}');
    startDemo();
    expect(localStorage.getItem("vedic-token")).toBe("demo");
    startDemo(); // re-entering must not back up the demo session over the real one
    expect(exitDemo()).toBe(true);
    expect(localStorage.getItem("vedic-token")).toBe("real-token");
    expect(localStorage.getItem("vedic-user")).toBe('{"id":"u1"}');
  });

  test("a real sign-in during the preview discards the backup", () => {
    localStorage.setItem("vedic-token", "old");
    localStorage.setItem("vedic-user", '{"id":"old"}');
    startDemo();
    endDemo();
    expect(isDemoMode()).toBe(false);
    expect(exitDemo()).toBe(false);
  });
});
