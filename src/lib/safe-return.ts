/**
 * Same-site return paths carried through sign-in (`/login/?next=...`) so a
 * visitor who picked a practice signed-out lands on that practice after
 * signing in or creating an account.
 *
 * Only plain same-origin paths are accepted: anything absolute, protocol-
 * relative (`//evil.example`), backslash-prefixed or pointing back into the
 * auth pages collapses to null, so `next` can never become an open redirect.
 */
const AUTH_PATHS = ["/login", "/register", "/onboarding"];

export function safeReturnPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return null;
  if (/[\u0000-\u001f]/.test(path)) return null;
  const bare = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (AUTH_PATHS.some((p) => bare === p || bare.startsWith(`${p}/`))) return null;
  return path.slice(0, 512);
}

/** Login URL that returns to `path` afterwards. */
export function loginUrlFor(path: string, tab?: "signup"): string {
  const params = new URLSearchParams();
  if (tab) params.set("tab", tab);
  const next = safeReturnPath(path);
  if (next) params.set("next", next);
  const qs = params.toString();
  return qs ? `/login/?${qs}` : "/login/";
}

/** Reads and validates `?next=` from the current URL (client only). */
export function returnPathFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  return safeReturnPath(new URLSearchParams(window.location.search).get("next"));
}
