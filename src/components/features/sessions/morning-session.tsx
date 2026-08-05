"use client";

// Morning Routine on the shared GuidedSessionEngine. The sunrise
// illustration that opened the bespoke version decorates the Wake Up step.

import { useEffect, useMemo, useState } from "react";
import {
  GuidedSessionEngine,
  type StepRenderApi,
} from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import {
  MORNING_SESSION,
  MORNING_CENTERING,
  awarenessSegments,
  breathworkBookends,
} from "./definitions/morning";
import { SunriseIllustration } from "./sunrise-illustration";
import { BreathingTrainer } from "./breathing-trainer";

function WakeStage() {
  return <SunriseIllustration className="w-full max-w-[260px] mx-auto h-[160px]" />;
}

/** A glass that fills once on entry and settles — no looping waves, no
 *  restart on revisit (remount starts filled-adjacent within 2s), static
 *  under reduced motion. Decorative: the instruction text carries meaning. */
function HydrateStage() {
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setFilled(true);
      return;
    }
    const id = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <svg viewBox="0 0 120 160" className="w-36 h-44 mx-auto" aria-hidden="true">
      <defs>
        <clipPath id="hydrate-glass-clip">
          <path d="M32 22 L88 22 L81 138 L39 138 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#hydrate-glass-clip)">
        <g
          style={{
            transform: filled ? "translateY(0px)" : "translateY(118px)",
            transition: "transform 2s ease-out",
          }}
        >
          <rect x="20" y="34" width="80" height="110" fill="#7DD3FC" opacity="0.85" />
          <rect x="20" y="34" width="80" height="6" fill="#BAE6FD" />
        </g>
      </g>
      <path
        d="M32 22 L88 22 L81 138 L39 138 Z"
        fill="none"
        stroke="#0EA5E9"
        strokeWidth="3"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  );
}

/** Present-state observation: a still center point inside three rings —
 *  body (inner), experience (middle), surroundings (outer) — with the
 *  relevant ring emphasized per focus segment. Segments are pure
 *  presentation derived from the engine clock: they never touch engine
 *  navigation, the rail, or the transition lock. Static under reduced
 *  motion (opacity/border changes only — no scaling, no ripples). */
function AwarenessStage({ elapsed, durationSeconds }: StepRenderApi) {
  const segments = awarenessSegments(durationSeconds);
  const current =
    [...segments].reverse().find((s) => elapsed >= s.atSeconds) ?? segments[0];
  const emphasize = (ring: "inner" | "middle" | "outer") =>
    (current.id === "body" && ring === "inner") ||
    (current.id === "breath" && ring === "inner") ||
    (current.id === "mind" && ring === "middle") ||
    (current.id === "senses" && ring === "outer") ||
    current.id === "integrate";

  const ringCls = (on: boolean) =>
    `absolute rounded-full border-2 transition-all duration-1000 ${
      on ? "border-amber-500/70" : "border-[#DAA520]/25"
    }`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-44 h-44 flex items-center justify-center" aria-hidden="true">
        <div className={ringCls(emphasize("outer"))} style={{ inset: 0 }} />
        <div className={ringCls(emphasize("middle"))} style={{ inset: 22 }} />
        <div className={ringCls(emphasize("inner"))} style={{ inset: 44 }} />
        <div className="w-3 h-3 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 shadow-lg shadow-orange-500/40" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-[#B8860B]">
        {current.label}
      </p>
      <p className="max-w-md text-sm text-[var(--color-text-secondary)]" aria-live="polite">
        {current.text}
      </p>
    </div>
  );
}

export function MorningSession() {
  // Skip-holds is per-run state shared between renders of the trainer.
  const [skipAt, setSkipAt] = useState<number | null>(null);

  const stepRenderers = useMemo(
    () => ({
      wake: WakeStage,
      hydrate: HydrateStage,
      awareness: AwarenessStage,
      breathwork: function BreathworkStage(api: StepRenderApi) {
        const { prep, closing } = breathworkBookends(api.durationSeconds);
        return (
          <BreathingTrainer
            {...api}
            pattern={MORNING_CENTERING}
            guidance="light"
            skipAt={skipAt}
            onSkipHolds={setSkipAt}
            onResetSkip={() => setSkipAt(null)}
            prepSeconds={prep}
            closingSeconds={closing}
            prepText="Sit comfortably and let your shoulders soften. Keep the breath gentle — inhale for four, pause softly for two, and exhale for six."
            closingText="Release the count now. Let your breath return to its natural rhythm, and notice your face, shoulders, chest, and abdomen."
          />
        );
      },
    }),
    [skipAt],
  );

  return (
    <GuidedSessionEngine
      definition={MORNING_SESSION}
      intro={SESSION_INTROS.morning}
      stepRenderers={stepRenderers}
    />
  );
}
