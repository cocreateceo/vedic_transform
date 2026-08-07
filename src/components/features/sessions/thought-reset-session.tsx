"use client";

// Thought Reset on the shared GuidedSessionEngine. Two light renderers:
// presentation-only lenses on Identify (never diagnosed, never journaled)
// and example reframes shown OUTSIDE the input on Reframe — the user's own
// wording is never rewritten.

import { useState } from "react";
import { GuidedSessionEngine } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { THOUGHT_RESET_SESSION } from "./definitions/thought-reset";

const LENSES = ["Worry", "Pressure", "Self-criticism", "Uncertainty", "Something else"];

function IdentifyStage() {
  const [lens, setLens] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap justify-center gap-2 max-w-md">
      {LENSES.map((l) => (
        <button
          key={l}
          onClick={() => setLens(lens === l ? null : l)}
          aria-pressed={lens === l}
          className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
            lens === l
              ? "bg-amber-100 text-amber-800 border-amber-300"
              : "bg-[var(--color-card-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-orange-50"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function ReframeStage() {
  return (
    <div className="max-w-md text-left rounded-xl border border-[#DAA520]/30 bg-[#FFF9F3] px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#B8860B] mb-1">
        Examples
      </p>
      <ul className="text-xs text-[var(--color-text-secondary)] space-y-1">
        <li>&ldquo;I do not know the outcome yet.&rdquo;</li>
        <li>&ldquo;I can handle the next part one step at a time.&rdquo;</li>
        <li>&ldquo;This is difficult, but it does not define the entire day.&rdquo;</li>
      </ul>
    </div>
  );
}

const RENDERERS = { identify: IdentifyStage, reframe: ReframeStage };

export function ThoughtResetSession() {
  return (
    <GuidedSessionEngine
      definition={THOUGHT_RESET_SESSION}
      intro={SESSION_INTROS["thought-reset"]}
      stepRenderers={RENDERERS}
    />
  );
}
