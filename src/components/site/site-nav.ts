// One source for the public site's navigation (2026-12 redesign kit):
// grouped by what a visitor wants to do — understand the program, practice,
// learn, or join a live event.
export const SITE_NAV = [
  { href: "/how-it-works/", label: "Program" },
  { href: "/practice/", label: "Practice" },
  { href: "/learn/", label: "Learn" },
  { href: "/events/", label: "Events" },
] as const;

export const SIGNUP_HREF = "/login/?tab=signup";
export const TRY_PRACTICE_HREF = "/practice/meditation/";

/** True when `pathname` is inside the section that `href` names. */
export function isActiveSection(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  const base = href.replace(/\/$/, "");
  return pathname === base || pathname.startsWith(`${base}/`);
}
