"use client";

// Sandhya on the shared GuidedSessionEngine. The 108-bead mala renders as a
// custom step so its tap-driven counting, haptics, and juncture picker
// survive exactly as they were.

import {
  GuidedSessionEngine,
  type StepRenderApi,
} from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { SANDHYA_SESSION } from "./definitions/sandhya";
import { SandhyaMala } from "./sandhya-mala";

function MalaStep({ advance }: StepRenderApi) {
  return <SandhyaMala onComplete={advance} />;
}

const RENDERERS = { mala: MalaStep };

export function SandhyaSession() {
  return (
    <GuidedSessionEngine
      definition={SANDHYA_SESSION}
      intro={SESSION_INTROS.sandhya}
      stepRenderers={RENDERERS}
    />
  );
}
