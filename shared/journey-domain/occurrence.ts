// An occurrence is one prescribed (or ad-hoc) instance of an activity on
// one journey day in one window. Completion is recorded per occurrence, so
// the same activity can be done morning and evening and both count.

import { isActivityId, type ActivityId, type DayWindow } from "./activities";

const WINDOWS: readonly DayWindow[] = ["morning", "daytime", "evening", "anytime"];
const PATTERN = /^d(\d{2,}):(morning|daytime|evening|anytime):([a-z][a-z0-9-]*)$/;

export interface ParsedOccurrence {
  journeyDay: number;
  window: DayWindow;
  activityId: ActivityId;
}

export function makeOccurrenceId(
  journeyDay: number,
  window: DayWindow,
  activityId: ActivityId,
): string {
  const day = String(Math.max(0, Math.floor(journeyDay))).padStart(2, "0");
  return `d${day}:${window}:${activityId}`;
}

export function parseOccurrenceId(value: unknown): ParsedOccurrence | null {
  if (typeof value !== "string") return null;
  const m = PATTERN.exec(value);
  if (!m) return null;
  const window = m[2] as DayWindow;
  if (!WINDOWS.includes(window)) return null;
  if (!isActivityId(m[3])) return null;
  return { journeyDay: Number(m[1]), window, activityId: m[3] };
}
