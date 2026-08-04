"use client";

// Brahman Connection on the shared GuidedSessionEngine. The concentric-rings
// visual from the bespoke practice survives as clock-driven step decorations:
// rings grow through Expanding, hold full through Infinite, and gather back
// through Returning.

import {
  GuidedSessionEngine,
  type StepRenderApi,
} from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { BRAHMAN_SESSION } from "./definitions/brahman";

function Rings({
  elapsed,
  durationSeconds,
  mode,
}: {
  elapsed: number;
  durationSeconds: number;
  mode: "expanding" | "infinite" | "returning";
}) {
  const progress = durationSeconds > 0 ? Math.min(1, elapsed / durationSeconds) : 0;
  const scale =
    mode === "expanding"
      ? 0.5 + progress * 0.5
      : mode === "infinite"
        ? 1
        : 1 - progress * 0.5;

  return (
    <div className="relative w-56 h-56" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            border: `2px solid rgba(255,215,0,${0.5 - i * 0.1})`,
            transform: `scale(${scale * (1 - i * 0.18)})`,
            transition: "transform 1s ease-out",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: "40%",
          borderRadius: "50%",
          background: "radial-gradient(circle, #FFD700, #FF9933)",
          boxShadow: "0 0 50px #FFD700",
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className="text-3xl font-extrabold" style={{ color: "#FFD700" }}>ॐ</span>
      </div>
    </div>
  );
}

const ExpandingRings = (api: StepRenderApi) => (
  <Rings mode="expanding" elapsed={api.elapsed} durationSeconds={api.durationSeconds} />
);
const InfiniteRings = (api: StepRenderApi) => (
  <Rings mode="infinite" elapsed={api.elapsed} durationSeconds={api.durationSeconds} />
);
const ReturningRings = (api: StepRenderApi) => (
  <Rings mode="returning" elapsed={api.elapsed} durationSeconds={api.durationSeconds} />
);

const RENDERERS = {
  expanding: ExpandingRings,
  infinite: InfiniteRings,
  returning: ReturningRings,
};

export function BrahmanSession() {
  return (
    <GuidedSessionEngine
      definition={BRAHMAN_SESSION}
      intro={SESSION_INTROS.brahman}
      stepRenderers={RENDERERS}
    />
  );
}
