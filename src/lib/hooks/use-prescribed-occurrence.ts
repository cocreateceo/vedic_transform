"use client";

import { useSearchParams } from "next/navigation";
import type { ActivityId } from "@domain/activities";
import { parseOccurrenceId } from "@domain/occurrence";

/**
 * The prescribed occurrence for one activity, read from `?occ=`. Returns
 * undefined unless the value parses and names exactly this activity, so a
 * page with two forms (Journal) never sends the wrong activity's occurrence.
 */
export function usePrescribedOccurrence(activityId: ActivityId): string | undefined {
  const params = useSearchParams();
  const occ = params?.get("occ") ?? null;
  const parsed = parseOccurrenceId(occ);
  return parsed && parsed.activityId === activityId ? (occ as string) : undefined;
}
