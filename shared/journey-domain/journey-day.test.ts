import { describe, expect, test } from "vitest";
import {
  DAY_MS,
  TOTAL_JOURNEY_DAYS,
  dateKeyFor,
  displayJourneyDay,
  journeyDayFor,
} from "./journey-day";

const NOW = new Date("2026-09-10T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY_MS).toISOString();

describe("journeyDayFor", () => {
  test("start today is day 1", () => {
    expect(journeyDayFor(daysAgo(0), NOW)).toBe(1);
  });
  test("start seven days ago is day 8", () => {
    expect(journeyDayFor(daysAgo(7), NOW)).toBe(8);
  });
  test("is uncapped past 48", () => {
    expect(journeyDayFor(daysAgo(60), NOW)).toBe(61);
  });
  test("accepts a Date start", () => {
    expect(journeyDayFor(new Date(daysAgo(2)), NOW)).toBe(3);
  });
  test("returns 0 for missing, invalid, or future start", () => {
    expect(journeyDayFor(null, NOW)).toBe(0);
    expect(journeyDayFor(undefined, NOW)).toBe(0);
    expect(journeyDayFor("not a date", NOW)).toBe(0);
    expect(journeyDayFor(daysAgo(-3), NOW)).toBe(0);
  });
  test("returns 0 when now is invalid", () => {
    expect(journeyDayFor(daysAgo(3), new Date("garbage"))).toBe(0);
  });
  test("partial days floor, matching the four call sites it replaces", () => {
    const start = new Date(NOW.getTime() - 1.9 * DAY_MS).toISOString();
    expect(journeyDayFor(start, NOW)).toBe(2);
  });
});

describe("displayJourneyDay", () => {
  test("caps at TOTAL_JOURNEY_DAYS", () => {
    expect(displayJourneyDay(daysAgo(60), NOW)).toBe(TOTAL_JOURNEY_DAYS);
    expect(displayJourneyDay(daysAgo(10), NOW)).toBe(11);
  });
});

describe("dateKeyFor", () => {
  test("is the UTC calendar date", () => {
    expect(dateKeyFor(new Date("2026-09-10T23:59:59Z"))).toBe("2026-09-10");
    expect(dateKeyFor(new Date("2026-09-10T00:00:01Z"))).toBe("2026-09-10");
  });
});
