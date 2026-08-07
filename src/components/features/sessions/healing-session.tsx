"use client";

// Healing on the shared GuidedSessionEngine. The stage renderers here are
// purely presentational — every guidance string comes from HEALING_COPY /
// compassionSegments in the definition layer, and the Compassion focus
// segments are clock-derived render states that never touch stepIndex, the
// rail, or the transition lock.
//
// Visual rules: no anatomical or repair imagery, no continuous pulsing of
// the center, and under reduced motion only static opacity / stroke-weight
// differences between states.

import { useEffect, useMemo, useRef, useState } from "react";
import { GuidedSessionEngine, type StepRenderApi } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import {
  HEALING_COPY,
  HEALING_SESSION,
  compassionSegments,
  type CompassionSegment,
} from "./definitions/healing";

const FOCUS_CHIP =
  "inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold uppercase tracking-wider";
const GUIDANCE = "max-w-md text-[var(--color-text-primary)]";
const SUPPORT = "max-w-md text-sm text-[var(--color-text-secondary)]";

function SettleStage({ elapsed }: StepRenderApi) {
  // The base gains subtle emphasis once the user has had a moment to
  // arrive — a single settled state change, never a loop.
  const settled = elapsed >= 10;
  return (
    <div className="flex flex-col items-center gap-4">
      <svg
        viewBox="0 0 160 110"
        className="w-36 h-auto"
        aria-hidden="true"
        role="presentation"
      >
        {/* Stable base */}
        <ellipse
          cx="80"
          cy="92"
          rx={settled ? 62 : 52}
          ry="10"
          fill="#DAA520"
          opacity={settled ? 0.4 : 0.22}
          className="motion-safe:transition-all motion-safe:duration-[2000ms]"
        />
        <line
          x1="24"
          y1="92"
          x2="136"
          y2="92"
          stroke="#1e3a5f"
          strokeWidth={settled ? 3 : 1.5}
          strokeLinecap="round"
          opacity="0.7"
          className="motion-safe:transition-all motion-safe:duration-[2000ms]"
        />
        {/* A resting form above the base — abstract, no face */}
        <rect x="55" y="44" width="50" height="44" rx="22" fill="#FFF3DC" stroke="#DAA520" strokeWidth="1.5" />
        <circle cx="80" cy="34" r="13" fill="#FFF3DC" stroke="#DAA520" strokeWidth="1.5" />
      </svg>
      <span className={FOCUS_CHIP}>{HEALING_COPY.settle.focus}</span>
      <p className={GUIDANCE}>{HEALING_COPY.settle.guidance}</p>
      <p className={SUPPORT}>{HEALING_COPY.settle.support}</p>
      <p className={SUPPORT}>{HEALING_COPY.settle.alternative}</p>
    </div>
  );
}

function BreatheStage() {
  // Presentation-only preference: switches the visual from the guided
  // rhythm to a static natural-breath state. Never skips the section or
  // marks it incomplete, and is deliberately not persisted anywhere.
  const [natural, setNatural] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <style>{`
        @keyframes healing-breath-ring {
          0%, 100% { transform: scale(1); }
          40% { transform: scale(0.88); }
        }
        .healing-breath-ring { animation: healing-breath-ring 10s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .healing-breath-ring { animation: none; }
        }
      `}</style>
      <div className="relative w-32 h-32 flex items-center justify-center" aria-hidden="true">
        <div className="absolute inset-0 rounded-full border border-amber-300/60" />
        <div
          className={`w-24 h-24 rounded-full border-2 border-amber-500/70 bg-gradient-to-br from-amber-50 to-orange-100 ${
            natural ? "" : "healing-breath-ring"
          }`}
        />
      </div>
      <span className={FOCUS_CHIP}>{HEALING_COPY.breathe.focus}</span>
      <p className={GUIDANCE}>{HEALING_COPY.breathe.guidance}</p>
      <p className={SUPPORT}>
        {natural ? HEALING_COPY.breathe.naturalActive : HEALING_COPY.breathe.support}
      </p>
      {!natural && <p className={SUPPORT}>{HEALING_COPY.breathe.optional}</p>}
      <button
        type="button"
        aria-pressed={natural}
        onClick={() => setNatural((n) => !n)}
        className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-border)] text-sm font-medium text-[var(--color-text-secondary)] hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        {HEALING_COPY.breathe.naturalLabel}
      </button>
    </div>
  );
}

/** One generic visual for the compassion journey and the integrate return.
 *  A warm center, two supportive arcs, an outer grounding ring — state
 *  changes are opacity and stroke-weight only. */
function HealingJourneyVisual({ focusId }: { focusId: CompassionSegment["id"] | "integrate" }) {
  const ringEmphasis = focusId !== "notice";
  const arcsVisible =
    focusId === "respondKindly" || focusId === "offerSupport" || focusId === "quietRest" || focusId === "integrate";
  const arcsClose = focusId === "offerSupport" || focusId === "quietRest" || focusId === "integrate";
  const transition = "motion-safe:transition-all motion-safe:duration-1000";
  return (
    <svg viewBox="0 0 200 200" className="w-40 h-40" aria-hidden="true" role="presentation">
      {/* Outer grounding ring */}
      <circle
        cx="100"
        cy="100"
        r="84"
        fill="none"
        stroke="#1e3a5f"
        strokeWidth={focusId === "integrate" ? 3 : ringEmphasis ? 2.25 : 1.25}
        opacity={focusId === "integrate" ? 0.85 : ringEmphasis ? 0.6 : 0.3}
        className={transition}
      />
      {/* Two supportive arcs, settling closer around the center */}
      <path
        d={arcsClose ? "M 58 128 A 52 52 0 0 1 58 72" : "M 44 140 A 70 70 0 0 1 44 60"}
        fill="none"
        stroke="#DAA520"
        strokeWidth="4"
        strokeLinecap="round"
        opacity={arcsVisible ? 0.8 : 0}
        className={transition}
      />
      <path
        d={arcsClose ? "M 142 72 A 52 52 0 0 1 142 128" : "M 156 60 A 70 70 0 0 1 156 140"}
        fill="none"
        stroke="#DAA520"
        strokeWidth="4"
        strokeLinecap="round"
        opacity={arcsVisible ? 0.8 : 0}
        className={transition}
      />
      {/* Warm center — steady, never pulsing */}
      <circle
        cx="100"
        cy="100"
        r="16"
        fill="#F59E0B"
        opacity={focusId === "notice" ? 0.9 : 0.75}
        className={transition}
      />
      <circle
        cx="100"
        cy="100"
        r="26"
        fill="#F59E0B"
        opacity="0.18"
        className={transition}
      />
    </svg>
  );
}

function CompassionStage({ elapsed, durationSeconds }: StepRenderApi) {
  const segments = useMemo(() => compassionSegments(durationSeconds), [durationSeconds]);
  const current =
    segments.find((s) => elapsed < s.endSeconds) ?? segments[segments.length - 1];
  // Announce a focus change exactly once — never per second.
  const [announcement, setAnnouncement] = useState("");
  const lastIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (lastIdRef.current !== null && lastIdRef.current !== current.id)
      setAnnouncement(current.label);
    lastIdRef.current = current.id;
  }, [current.id, current.label]);
  return (
    <div className="flex flex-col items-center gap-4">
      <HealingJourneyVisual focusId={current.id} />
      <span className={FOCUS_CHIP}>{current.label}</span>
      <p className={GUIDANCE}>{current.guidance}</p>
      {current.optionalLine && (
        <p className={SUPPORT}>
          If it helps, one phrase you might try: &ldquo;{current.optionalLine}&rdquo;
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

function IntegrateStage() {
  return (
    <div className="flex flex-col items-center gap-4">
      <HealingJourneyVisual focusId="integrate" />
      <span className={FOCUS_CHIP}>{HEALING_COPY.integrate.focus}</span>
      <p className={GUIDANCE}>{HEALING_COPY.integrate.guidance}</p>
      <p className={SUPPORT}>{HEALING_COPY.integrate.support}</p>
    </div>
  );
}

const RENDERERS = {
  settle: SettleStage,
  breathe: BreatheStage,
  compassion: CompassionStage,
  integrate: IntegrateStage,
};

export function HealingSession() {
  return (
    <GuidedSessionEngine
      definition={HEALING_SESSION}
      intro={SESSION_INTROS.healing}
      stepRenderers={RENDERERS}
    />
  );
}
