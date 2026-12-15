import { describe, it, expect } from "vitest";
import { collectRecords, recordsFilename, RECORD_SOURCES } from "./records-export";

describe("collectRecords", () => {
  const now = new Date(2026, 11, 15, 9, 30);

  it("stores every source's response under its key", async () => {
    const out = await collectRecords(async (p) => ({ from: p }), now);
    expect(out.errors).toEqual([]);
    for (const s of RECORD_SOURCES) expect(out.records[s.key]).toEqual({ from: s.path });
    expect(out.exportedAt).toBe(now.toISOString());
    expect(out.note).toMatch(/private entries/);
  });

  it("lists failures in errors without dropping the other sources", async () => {
    const out = await collectRecords(async (p) => {
      if (p.startsWith("/data/mood")) throw new Error("Request failed with status 500");
      if (p === "/data/goals") throw "offline";
      return { ok: true };
    }, now);
    expect(out.errors).toEqual([
      { source: "mood", path: "/data/mood?days=3650", message: "Request failed with status 500" },
      { source: "goals", path: "/data/goals", message: "offline" },
    ]);
    expect(out.records.mood).toBeUndefined();
    expect(out.records.journal).toEqual({ ok: true });
    expect(Object.keys(out.records)).toHaveLength(RECORD_SOURCES.length - 2);
  });

  it("still produces a file when every source fails", async () => {
    const out = await collectRecords(async () => {
      throw new Error("down");
    }, now);
    expect(out.records).toEqual({});
    expect(out.errors).toHaveLength(RECORD_SOURCES.length);
  });
});

describe("recordsFilename", () => {
  it("uses the local date, zero-padded", () => {
    expect(recordsFilename(new Date(2026, 0, 5, 23, 59))).toBe("10x-vedic-records-2026-01-05.json");
  });
});
