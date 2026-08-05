// Pure section logic for the SessionPhaseRail — resolved against the ACTIVE
// duration variant, since a section list serves every variant of a session.

import type {
  SessionSectionDefinition,
  SessionStep,
} from "./types";

export type SessionSectionStatus =
  | "completed"
  | "completed-with-skip"
  | "active"
  | "upcoming"
  | "skipped"
  | "disabled";

export interface ResolvedSection extends SessionSectionDefinition {
  /** stepIds intersected with the active variant's steps. */
  presentStepIds: string[];
}

/** Sections that exist in this variant (≥1 of their steps present), with
 *  their stepIds narrowed to what the variant actually contains. */
export function resolveSections(
  sections: SessionSectionDefinition[] | undefined,
  steps: SessionStep[],
): ResolvedSection[] {
  const stepIds = new Set(steps.map((s) => s.id));
  if (!sections?.length) {
    // Fallback: every step is its own rail item.
    return steps.map((s) => ({
      id: s.id,
      label: s.title,
      icon: "circle" as const,
      stepIds: [s.id],
      presentStepIds: [s.id],
    }));
  }
  return sections
    .map((sec) => ({
      ...sec,
      presentStepIds: sec.stepIds.filter((id) => stepIds.has(id)),
    }))
    .filter((sec) => sec.presentStepIds.length > 0);
}

export function sectionIndexForStep(
  sections: ResolvedSection[],
  stepId: string,
): number {
  return sections.findIndex((s) => s.presentStepIds.includes(stepId));
}

export function getSectionStatus(
  section: ResolvedSection,
  sectionIndex: number,
  activeSectionIndex: number,
  completedStepIds: ReadonlySet<string>,
  skippedStepIds: ReadonlySet<string>,
): SessionSectionStatus {
  if (sectionIndex === activeSectionIndex) return "active";
  const done = (id: string) => completedStepIds.has(id) || skippedStepIds.has(id);
  if (section.presentStepIds.every(done)) {
    const allSkipped = section.presentStepIds.every((id) => skippedStepIds.has(id));
    const anySkipped = section.presentStepIds.some((id) => skippedStepIds.has(id));
    // A mix of completed and skipped steps is neither fully completed nor
    // fully skipped — say so distinctly.
    return allSkipped ? "skipped" : anySkipped ? "completed-with-skip" : "completed";
  }
  if (sectionIndex > activeSectionIndex && !section.allowJumpAhead)
    return "disabled";
  return "upcoming";
}

/** Internal step progress is a property of the ACTIVE section: show it
 *  only when that section spans several steps — a one-step section's strip
 *  would just repeat the rail. */
export function sectionShowsInternalProgress(
  section: ResolvedSection | undefined,
): boolean {
  return (section?.presentStepIds.length ?? 0) > 1;
}

/** A section is a navigation target only when it's behind the user (or
 *  jump-ahead is allowed) and revisiting isn't disabled. */
export function canNavigateToSection(
  status: SessionSectionStatus,
  section: ResolvedSection,
): boolean {
  if (status === "active") return false;
  if (status === "disabled") return false;
  if (
    (status === "completed" || status === "completed-with-skip" || status === "skipped") &&
    section.canRevisit === false
  )
    return false;
  if (status === "upcoming" && !section.allowJumpAhead) return false;
  return true;
}
