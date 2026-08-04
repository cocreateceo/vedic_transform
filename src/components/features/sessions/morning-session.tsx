"use client";

// Morning Routine on the shared GuidedSessionEngine. The sunrise
// illustration that opened the bespoke version decorates the Wake Up step.

import { GuidedSessionEngine } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { MORNING_SESSION } from "./definitions/morning";
import { SunriseIllustration } from "./sunrise-illustration";

function WakeStage() {
  return <SunriseIllustration className="w-full max-w-[260px] mx-auto h-[160px]" />;
}

const RENDERERS = { wake: WakeStage };

export function MorningSession() {
  return (
    <GuidedSessionEngine
      definition={MORNING_SESSION}
      intro={SESSION_INTROS.morning}
      stepRenderers={RENDERERS}
    />
  );
}
