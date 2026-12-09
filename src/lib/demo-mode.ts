/**
 * Read-only demo mode (/demo). Lets reviewers (people or LLM browsing agents)
 * see the signed-in app without an account. It is purely client-side: no
 * credential exists, apiFetch sends no Authorization header, and the backend
 * still rejects every authenticated call — pages render their empty/fallback
 * states. A 401 never ends a demo session.
 *
 * A signed-in member who opens /demo keeps their account: their session is
 * set aside under backup keys and restored by Exit preview, so the preview
 * can never replace a member's identity.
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

const TOKEN_KEY = "vedic-token";
const USER_KEY = "vedic-user";
const BACKUP_TOKEN_KEY = "vedic-demo-backup-token";
const BACKUP_USER_KEY = "vedic-demo-backup-user";

export function isDemoMode(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(DEMO_FLAG_KEY) === "1";
}

export function startDemo(): void {
  if (!isDemoMode()) {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    if (token && user) {
      localStorage.setItem(BACKUP_TOKEN_KEY, token);
      localStorage.setItem(BACKUP_USER_KEY, user);
    }
  }
  localStorage.setItem(DEMO_FLAG_KEY, "1");
  localStorage.setItem(TOKEN_KEY, DEMO_TOKEN);
  localStorage.setItem(USER_KEY, JSON.stringify(DEMO_USER));
}

/**
 * Leaves the preview and puts back whatever session existed before it.
 * Returns true when a member session was restored.
 */
export function exitDemo(): boolean {
  const token = localStorage.getItem(BACKUP_TOKEN_KEY);
  const user = localStorage.getItem(BACKUP_USER_KEY);
  localStorage.removeItem(DEMO_FLAG_KEY);
  localStorage.removeItem(BACKUP_TOKEN_KEY);
  localStorage.removeItem(BACKUP_USER_KEY);
  if (token && user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, user);
    return true;
  }
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  return false;
}

/**
 * Drops demo state without restoring anything — used when a real sign-in
 * or sign-out replaces the session anyway.
 */
export function endDemo(): void {
  localStorage.removeItem(DEMO_FLAG_KEY);
  localStorage.removeItem(BACKUP_TOKEN_KEY);
  localStorage.removeItem(BACKUP_USER_KEY);
}
