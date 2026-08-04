"use client";

// Meditation, running on the shared GuidedSessionEngine. This replaces the
// bespoke MeditationTimer in the Sessions catalogue; the training flow's
// inline meditate step is unchanged and migrates separately.

import { GuidedSessionEngine } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { MEDITATION_SESSION } from "./definitions/meditation";

export function MeditationSession() {
  return (
    <GuidedSessionEngine definition={MEDITATION_SESSION} intro={SESSION_INTROS.meditation} />
  );
}
