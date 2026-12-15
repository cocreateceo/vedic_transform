"use client";

// Breathing on the shared GuidedSessionEngine — a real-time phase trainer.
//
// The engine owns the lifecycle (intro → prepare → run → reflect → seal);
// this wrapper contributes what breathing specifically needs: pattern and
// guidance-level choice on the prepare screen (with safety copy and the
// chest-rise technique visual), and the live trainer as the cycles stage.
// The gentlest no-hold pattern is the recommended default — holds are
// opt-in, never a prerequisite.

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils/cn";
import {
  GuidedSessionEngine,
  type StepRenderApi,
} from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import {
  BREATH_PATTERNS,
  PREPARATION_COPY,
  SAFETY_COPY,
  buildBreathingDefinition,
} from "./definitions/breathing";
import { BreathingTrainer, type GuidanceMode } from "./breathing-trainer";

const GUIDANCE_MODES: Array<{ id: GuidanceMode; label: string; hint: string }> = [
  { id: "full", label: "Full guidance", hint: "Voice on early and final cycles, reminders between" },
  { id: "light", label: "Light", hint: "Voice on the first and final cycles only" },
  { id: "sound-only", label: "Sound only", hint: "Gentle tones, no spoken cues" },
];

export function BreathingSession() {
  const [patternId, setPatternId] = useState(
    BREATH_PATTERNS.find((p) => p.recommended)?.id ?? BREATH_PATTERNS[0].id,
  );
  const [guidance, setGuidance] = useState<GuidanceMode>("full");
  const [skipAt, setSkipAt] = useState<number | null>(null);

  const pattern =
    BREATH_PATTERNS.find((p) => p.id === patternId) ?? BREATH_PATTERNS[0];

  const definition = useMemo(() => buildBreathingDefinition(pattern), [pattern]);

  const stepRenderers = useMemo(
    () => ({
      cycles: function CyclesStage(api: StepRenderApi) {
        return (
          <BreathingTrainer
            {...api}
            pattern={pattern}
            guidance={guidance}
            skipAt={skipAt}
            onSkipHolds={setSkipAt}
            onResetSkip={() => setSkipAt(null)}
          />
        );
      },
    }),
    [pattern, guidance, skipAt],
  );

  const prepareExtras = (
    <div className="flex flex-col items-center gap-6 w-full max-w-xl">
      {/* Pattern choice */}
      <div className="w-full">
        <p className="text-sm text-[var(--color-text-secondary)] text-center mb-2">
          Choose a rhythm
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {BREATH_PATTERNS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPatternId(p.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition-all",
                patternId === p.id
                  ? "border-[#ffca7a] bg-[#ffca7a]/15 ring-1 ring-[#ffca7a]"
                  : "border-[var(--color-border)] bg-[var(--color-card-bg)] hover:bg-white/10",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {p.title}
                </span>
                {p.recommended && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                    Recommended
                  </span>
                )}
                {p.difficulty === "advanced" && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">
                    Advanced
                  </span>
                )}
              </span>
              <span className="block text-lg font-bold tabular-nums text-[#ffca7a] mt-0.5">
                {p.timing}
              </span>
              <span className="block text-xs text-[var(--color-text-secondary)] mt-0.5">
                {p.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Guidance level */}
      <div className="flex flex-col items-center gap-2">
        <p className="text-sm text-[var(--color-text-secondary)]">Voice guidance</p>
        <div className="flex flex-wrap justify-center gap-2">
          {GUIDANCE_MODES.map((g) => (
            <button
              key={g.id}
              onClick={() => setGuidance(g.id)}
              title={g.hint}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                guidance === g.id
                  ? "bg-[#ffca7a] text-[#152f33] border-[#ffca7a]"
                  : "bg-[var(--color-card-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-white/10",
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Technique visual + posture and safety copy */}
      <div className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-bg)] p-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- static WebP under public/ */}
        <img
          src="/media/sessions/breathing/chest-rise.webp"
          alt="Three side-view frames of a torso showing resting breath, diaphragm inhale with ribs expanding, and slow exhale"
          width={1600}
          height={900}
          loading="lazy"
          className="w-full rounded-xl"
        />
        <p className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
          {PREPARATION_COPY}
        </p>
        <p className="mt-2 text-xs text-amber-700 leading-relaxed">{SAFETY_COPY}</p>
      </div>
    </div>
  );

  return (
    <GuidedSessionEngine
      definition={definition}
      intro={SESSION_INTROS.breathing}
      stepRenderers={stepRenderers}
      prepareExtras={prepareExtras}
    />
  );
}
