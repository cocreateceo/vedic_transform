// App-side view of the shared phases: the same data plus the Tailwind
// tones and gradients the dashboard and pillar page paint with. The data
// itself lives in shared/journey-domain/phases.ts.

import {
  ALL_PHASES as DOMAIN_PHASES,
  getJourneyPhase as domainPhase,
  isPhaseTransitionDay,
  phaseLastDays,
  type JourneyPhase as DomainPhase,
  type PhaseId,
} from "@domain/phases";

export type { PhaseId };
export { isPhaseTransitionDay, phaseLastDays };

export interface JourneyPhase extends DomainPhase {
  /** Subtle background tone for chips/badges. */
  tone: string;
  /** Full-weight gradient for the dashboard banner. */
  bannerGradient: string;
}

const UI: Record<PhaseId, { tone: string; bannerGradient: string }> = {
  foundation: {
    tone: "bg-amber-50 text-amber-800 border-amber-200",
    bannerGradient: "from-amber-500 to-orange-500",
  },
  cleansing: {
    tone: "bg-sky-50 text-sky-800 border-sky-200",
    bannerGradient: "from-sky-500 to-cyan-500",
  },
  integration: {
    tone: "bg-violet-50 text-violet-800 border-violet-200",
    bannerGradient: "from-violet-500 to-indigo-500",
  },
  expansion: {
    tone: "bg-pink-50 text-pink-800 border-pink-200",
    bannerGradient: "from-pink-500 to-rose-500",
  },
  manifestation: {
    tone: "bg-emerald-50 text-emerald-800 border-emerald-200",
    bannerGradient: "from-emerald-500 to-teal-500",
  },
  completion: {
    tone: "bg-orange-50 text-orange-900 border-orange-300",
    bannerGradient: "from-amber-600 to-amber-900",
  },
  completed: {
    tone: "bg-gradient-to-r from-amber-50 to-violet-50 text-amber-900 border-amber-200",
    bannerGradient: "from-amber-500 via-orange-500 to-violet-500",
  },
};

function withUi(p: DomainPhase): JourneyPhase {
  return { ...p, ...UI[p.id] };
}

export const ALL_PHASES: JourneyPhase[] = DOMAIN_PHASES.map(withUi);

export function getJourneyPhase(day: number): JourneyPhase {
  return withUi(domainPhase(day));
}
