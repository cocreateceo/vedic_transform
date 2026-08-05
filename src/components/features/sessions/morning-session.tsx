"use client";

// Morning Routine on the shared GuidedSessionEngine. The sunrise
// illustration that opened the bespoke version decorates the Wake Up step.

import { useEffect, useState } from "react";
import { GuidedSessionEngine } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { MORNING_SESSION } from "./definitions/morning";
import { SunriseIllustration } from "./sunrise-illustration";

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

const RENDERERS = { wake: WakeStage, hydrate: HydrateStage };

export function MorningSession() {
  return (
    <GuidedSessionEngine
      definition={MORNING_SESSION}
      intro={SESSION_INTROS.morning}
      stepRenderers={RENDERERS}
    />
  );
}
