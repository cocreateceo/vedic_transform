import { describe, expect, test } from "vitest";
import { SEPTEMBER_2026_COHORT, displayStatus, eventIcs, normalizeEvent, sortForListing, type LiveEvent } from "./live-events";

const NOW = new Date("2026-12-09T10:00:00Z");
const base = { title: "Full-moon meditation", startsAt: "2027-01-03T13:30:00Z", endsAt: "2027-01-03T14:30:00Z", timezone: "Asia/Kolkata", status: "open", registrationUrl: "https://example.com/r" };

describe("normalizeEvent", () => {
  test("derives a stable id and keeps createdAt on update", () => {
    const a = normalizeEvent(base, NOW);
    expect(a.ok && a.event.id).toBe("full-moon-meditation-2027-01-03");
    const later = new Date("2026-12-10T00:00:00Z");
    const b = normalizeEvent({ ...base, id: "full-moon-meditation-2027-01-03" }, later, { createdAt: NOW.toISOString() });
    expect(b.ok && [b.event.createdAt, b.event.updatedAt]).toEqual([NOW.toISOString(), later.toISOString()]);
  });

  test("rejects bad input with readable reasons", () => {
    const r = normalizeEvent({ title: "", startsAt: "soon", status: "maybe", timezone: "Mars/Base", registrationUrl: "javascript:alert(1)" }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(" ")).toMatch(/Title/);
      expect(r.errors.join(" ")).toMatch(/Time zone/);
      expect(r.errors.join(" ")).toMatch(/Status/);
      expect(r.errors.join(" ")).toMatch(/Registration link/);
    }
  });

  test("an open event must say where to register", () => {
    const r = normalizeEvent({ ...base, registrationUrl: "" }, NOW);
    expect(r.ok).toBe(false);
  });

  test("the September cohort seed is valid", () => {
    expect(normalizeEvent({ ...SEPTEMBER_2026_COHORT }, NOW).ok).toBe(true);
  });
});

describe("status and order", () => {
  const ev = (o: Partial<LiveEvent>) => ({ status: "open", allDay: false, startsAt: "2027-01-01T00:00:00Z", endsAt: "2027-01-01T01:00:00Z", ...o }) as LiveEvent;

  test("a finished event reads as Past, a cancelled one stays Cancelled", () => {
    expect(displayStatus(ev({ status: "closed", allDay: true, startsAt: "2026-09-14", endsAt: "2026-10-31" }), NOW)).toBe("past");
    expect(displayStatus(ev({ status: "cancelled", endsAt: "2026-01-01T00:00:00Z" }), NOW)).toBe("cancelled");
    expect(displayStatus(ev({ status: "waitlist" }), NOW)).toBe("waitlist");
  });

  test("upcoming soonest first, then past newest first", () => {
    const list = sortForListing([
      ev({ startsAt: "2027-03-01T00:00:00Z", endsAt: "2027-03-01T01:00:00Z" }),
      ev({ startsAt: "2025-01-01T00:00:00Z", endsAt: "2025-01-01T01:00:00Z" }),
      ev({ startsAt: "2027-01-01T00:00:00Z" }),
      ev({ startsAt: "2026-06-01T00:00:00Z", endsAt: "2026-06-01T01:00:00Z" }),
    ], NOW).map((e) => e.startsAt.slice(0, 7));
    expect(list).toEqual(["2027-01", "2027-03", "2026-06", "2025-01"]);
  });
});

describe("calendar file", () => {
  test("multi-week cohort is a date range with a stable UID", () => {
    const r = normalizeEvent({ ...SEPTEMBER_2026_COHORT }, NOW);
    if (!r.ok) throw new Error("seed invalid");
    const ics = eventIcs(r.event);
    expect(ics).toContain("UID:event-live-cohort-2026-09@10x.vedics.net");
    expect(ics).toContain("DTSTART;VALUE=DATE:20260914");
    expect(ics).toContain("DTEND;VALUE=DATE:20261101"); // exclusive end
    expect(ics).toMatch(/\r\n$/);
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  });

  test("a cancelled timed event is marked cancelled", () => {
    const r = normalizeEvent({ ...base, status: "cancelled" }, NOW);
    if (!r.ok) throw new Error("invalid");
    const ics = eventIcs(r.event);
    expect(ics).toContain("STATUS:CANCELLED");
    expect(ics).toContain("DTSTART:20270103T133000Z");
  });
});
