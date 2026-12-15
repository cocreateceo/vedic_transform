import type { DaySlot } from "@domain/day-plan";
import { durationsOf, libraryPractice } from "@/components/features/sessions/library/catalog";
import { practiceStartHref } from "@/components/features/sessions/library/practice-setup-dialog";

export interface SlotLaunch {
  href: string;
  /** Minutes of the preset the link opens; null for self-paced practices. */
  minutes: number | null;
  /** Practice name as the library shows it. */
  practiceName: string;
  cover: string | undefined;
}

/**
 * Where a plan slot starts: the practice's SHORTEST preset (the card label
 * and the player clock come from the same variant, so they always agree),
 * straight past the intro, with the slot's occurrence so the finished
 * session lands on this slot in the ledger.
 */
export function slotLaunch(slot: DaySlot): SlotLaunch {
  const practice = libraryPractice(slot.token);
  const durations = practice ? durationsOf(practice) : [];
  const shortest = durations.reduce<(typeof durations)[number] | undefined>(
    (best, d) => (!best || d.minutes < best.minutes ? d : best),
    undefined,
  );
  const base = practiceStartHref(slot.token, shortest?.id);
  return {
    href: `${base}&occ=${encodeURIComponent(slot.occurrenceId)}`,
    minutes: shortest ? shortest.minutes : null,
    practiceName: practice?.name ?? slot.token,
    cover: practice?.cover,
  };
}

/** The "Short on time?" practice: exactly the 3-minute breathing preset. */
export const SHORT_ON_TIME_HREF = practiceStartHref("breathing", "3");

export function fmtMinutes(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

/**
 * The demonstration step for a slot. The plan counts movement lessons over
 * the circuit's exercise + recovery pairs; the demo lists exercises only.
 */
export function demoStepFor(slot: DaySlot): number {
  return slot.practice === "movement" ? Math.floor(slot.lessonIndex / 2) : slot.lessonIndex;
}
