"use client";

// Sleep wind-down on the shared GuidedSessionEngine.

import { GuidedSessionEngine } from "./engine/guided-session-engine";
import { SESSION_INTROS } from "./session-intros";
import { SLEEP_SESSION } from "./definitions/sleep";

export function SleepSession() {
  return <GuidedSessionEngine definition={SLEEP_SESSION} intro={SESSION_INTROS.sleep} />;
}
