"use client";

// Standalone Gratitude on the shared GuidedSessionEngine. The Savor stage
// displays only COMMITTED entries (never drafts) beneath the three-orb
// motif; skipped prompts stay visually quiet. Private text renders here
// and in the engine's save review only.

import { GuidedSessionEngine, type StepRenderApi } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { STANDALONE_GRATITUDE_SESSION } from "./definitions/standalone-gratitude";

const SLOTS = [
  { ids: ["quick-entry", "person"], label: "Person / Gratitude" },
  { ids: ["moment"], label: "Moment" },
  { ids: ["support"], label: "Support" },
];

function SavorStage({ committedValues }: StepRenderApi) {
  const entries = SLOTS.map((slot) => {
    const id = slot.ids.find((i) => committedValues[i]?.trim());
    return id ? { label: slot.label, text: committedValues[id] } : null;
  });
  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="flex items-center gap-3" aria-hidden="true">
        {entries.map((e, i) => (
          <span
            key={i}
            className={`w-3 h-3 rounded-full transition-all duration-700 ${
              e
                ? "bg-gradient-to-br from-orange-400 to-amber-500 shadow-md shadow-orange-400/40 scale-125"
                : "bg-amber-200/60"
            }`}
          />
        ))}
      </div>
      <div className="w-full space-y-2 text-left">
        {entries.filter(Boolean).map((e) => (
          <blockquote
            key={e!.label}
            dir="auto"
            className="rounded-xl border border-[#DAA520]/30 bg-[#FFF9F3] px-4 py-3 text-sm italic text-[#8B6914] whitespace-pre-wrap"
          >
            {e!.text}
          </blockquote>
        ))}
      </div>
    </div>
  );
}

const RENDERERS = { savor: SavorStage };

export function StandaloneGratitudeSession() {
  return (
    <GuidedSessionEngine
      definition={STANDALONE_GRATITUDE_SESSION}
      intro={SESSION_INTROS["standalone-gratitude"]}
      stepRenderers={RENDERERS}
    />
  );
}
