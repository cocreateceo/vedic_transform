/**
 * Read-only demo mode (/demo). Lets reviewers (people or LLM browsing agents)
 * see the signed-in app without an account. It is purely client-side: no
 * credential exists, apiFetch sends no Authorization header, and the backend
 * still rejects every authenticated call — pages render their empty/fallback
 * states. A 401 never ends a demo session.
 */
export const DEMO_FLAG_KEY = "vedic-demo";
export const DEMO_TOKEN = "demo";
export const DEMO_USER = {
  id: "demo-user",
  email: "demo@10x.vedics.net",
  name: "Demo Visitor",
  onboardingCompleted: true,
  role: "user" as const,
};

export function isDemoMode(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(DEMO_FLAG_KEY) === "1";
}

export function startDemo(): void {
  localStorage.setItem(DEMO_FLAG_KEY, "1");
  localStorage.setItem("vedic-token", DEMO_TOKEN);
  localStorage.setItem("vedic-user", JSON.stringify(DEMO_USER));
}

export function endDemo(): void {
  localStorage.removeItem(DEMO_FLAG_KEY);
}
