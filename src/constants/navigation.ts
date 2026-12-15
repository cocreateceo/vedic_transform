// The one navigation model, shared by the desktop rail and the mobile nav.
//
// These used to be two hand-maintained arrays in two components, and they had
// already drifted: Training was a top-level item on desktop and a fourth-row
// entry inside a "More" sheet on mobile, and Goals and Journal had the same
// split. Two components, one model — they can't disagree again.
//
// The model is now two levels. Sixteen flat destinations made every subpage a
// primary one, which is why the sidebar needed its own scrollbar and why an
// icon rail was impossible — you cannot draw sixteen icons in one column and
// expect anyone to read it. Six sections carry the app; everything else lives
// under the section it belongs to and is still one click away.
//
// Nothing was dropped. navigation.test.ts pins the exact route list the flat
// model exposed and fails if any of it stops being reachable.
//
// Vocabulary (fixed — do not reuse these words for each other):
//   Journey  = the overall 48-day programme
//   Training = the educational / book experience
//   Parts    = the Training curriculum grouping
//   Pillars  = practice domains
//   Sessions = the actual practices

import {
  Bell,
  BookMarked,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Leaf,
  Quote,
  Settings,
  Shield,
  SmilePlus,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  FileText,
  Map as MapIcon,
} from "lucide-react";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Rendered only for users with Users.role === "admin". */
  adminOnly?: boolean;
}

export interface NavSection {
  name: string;
  /**
   * The section's own page. Absent for a section that is purely a grouping —
   * Explore has no landing page of its own, so it opens its children instead.
   */
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: NavItem[];
}

/**
 * The five places (2026-12 redesign kit): the same names on every device.
 *
 *   Today    — the day's plan, preview state and shortcuts
 *   Practice — the 18 guided practices and the 11 pillars behind them
 *   Learn    — the course plus the library of supporting material
 *   Events   — live cohorts (the public listing, shared with visitors)
 *   Progress — every record: journal, mood, goals, badges, insights, reports
 *
 * Journal is filed under Progress (the full record) and kept one tap from
 * Today by a shortcut on the dashboard.
 */
export const NAV_PRIMARY: NavSection[] = [
  {
    name: "Today",
    href: "/dashboard",
    icon: LayoutDashboard,
    children: [{ name: "Journey", href: "/journey", icon: MapIcon }],
  },
  {
    name: "Practice",
    href: "/sessions",
    icon: Timer,
    children: [{ name: "Pillars", href: "/pillars", icon: Layers }],
  },
  {
    name: "Learn",
    href: "/training",
    icon: GraduationCap,
    children: [
      { name: "Library", href: "/library", icon: BookMarked },
      { name: "Posters", href: "/posters", icon: ImageIcon },
      { name: "Wisdom", href: "/wisdom", icon: Quote },
      { name: "Dosha Quiz", href: "/dosha-assessment", icon: Leaf },
    ],
  },
  { name: "Events", href: "/events", icon: CalendarDays },
  {
    name: "Progress",
    href: "/progress",
    icon: TrendingUp,
    children: [
      { name: "Journal", href: "/journal", icon: BookOpen },
      { name: "Mood", href: "/mood", icon: SmilePlus },
      { name: "Goals", href: "/goals", icon: Target },
      { name: "Achievements", href: "/achievements", icon: Trophy },
      { name: "Insights", href: "/insights", icon: Sparkles },
      // Records of what happened, not things you do today.
      { name: "Reports", href: "/reports", icon: FileText },
    ],
  },
];

export const NAV_FOOTER: NavItem[] = [
  { name: "Reminders", href: "/reminders", icon: Bell },
  { name: "Settings", href: "/settings", icon: Settings },
  { name: "Admin", href: "/admin", icon: Shield, adminOnly: true },
];

/** The mobile bottom bar: the same five places, as thumb targets. */
export const MOBILE_TABS: NavItem[] = NAV_PRIMARY.map((s) => ({
  name: s.name,
  href: s.href!,
  icon: s.icon,
}));

const TAB_HREFS = new Set(MOBILE_TABS.map((t) => t.href));

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Every item a section contains, including the section's own page. */
export const sectionItems = (section: NavSection): NavItem[] => [
  ...(section.href
    ? [{ name: section.name, href: section.href, icon: section.icon }]
    : []),
  ...(section.children ?? []),
];

/**
 * What the mobile "More" sheet shows: one group per section, minus whatever
 * the bottom bar already covers, so no route appears twice on one screen.
 * Empty groups drop out.
 */
export const mobileMoreGroups = (isAdmin: boolean): NavGroup[] =>
  [
    ...NAV_PRIMARY.map((s) => ({ title: s.name, items: sectionItems(s) })),
    { title: "Account", items: NAV_FOOTER },
  ]
    .map((group) => ({
      title: group.title,
      items: group.items.filter(
        (item) => !TAB_HREFS.has(item.href) && (!item.adminOnly || isAdmin),
      ),
    }))
    .filter((group) => group.items.length > 0);

/** Every route the navigation exposes, for reachability checks. */
export const allNavHrefs = (): string[] => [
  ...MOBILE_TABS.map((i) => i.href),
  ...NAV_PRIMARY.flatMap((s) => sectionItems(s).map((i) => i.href)),
  ...NAV_FOOTER.map((i) => i.href),
];

/** Shared active-state rule, so every nav highlights identically. */
export const isNavItemActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(href + "/");

/**
 * The section a route belongs to.
 *
 * A section counts as active when its own page or any of its children match,
 * so /achievements lights up Progress even though Progress's own href does
 * not match. Longest match wins, which keeps /dashboard from being shadowed.
 */
export function activeSection(pathname: string): NavSection | undefined {
  let best: { section: NavSection; length: number } | undefined;
  for (const section of NAV_PRIMARY) {
    for (const item of sectionItems(section)) {
      if (isNavItemActive(pathname, item.href)) {
        if (!best || item.href.length > best.length) {
          best = { section, length: item.href.length };
        }
      }
    }
  }
  return best?.section;
}
