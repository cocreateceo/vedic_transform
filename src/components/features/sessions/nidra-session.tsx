"use client";

// Yoga Nidra on the shared GuidedSessionEngine.

import { GuidedSessionEngine } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { NIDRA_SESSION } from "./definitions/nidra";

export function NidraSession() {
  return <GuidedSessionEngine definition={NIDRA_SESSION} intro={SESSION_INTROS.nidra} />;
}
