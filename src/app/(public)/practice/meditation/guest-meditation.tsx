"use client";

import { Suspense } from "react";
import { GuidedSessionEngine } from "@/components/features/sessions/engine/guided-session-engine";
import { MEDITATION_SESSION } from "@/components/features/sessions/definitions/meditation";
import { SESSION_INTROS } from "@/components/features/sessions/session-intros";
import { useAuth } from "@/context/auth-context";
import { SIGNUP_HREF } from "@/components/site/site-nav";

const GUEST = { signupHref: SIGNUP_HREF, signinHref: "/login/?next=%2Fsessions%2F%3Fpractice%3Dmeditation%26duration%3D5" };

/** The real guided meditation. Signed-out visitors get a sample run that is
 *  never saved; signed-in members record it as usual. */
export function GuestMeditation() {
  const { user, isLoading } = useAuth();
  const guest = !isLoading && user ? undefined : GUEST;
  return (
    <Suspense fallback={null}>
      <GuidedSessionEngine definition={MEDITATION_SESSION} intro={SESSION_INTROS.meditation} guest={guest} initialDurationId="5" />
    </Suspense>
  );
}
