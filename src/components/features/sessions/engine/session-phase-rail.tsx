"use client";

// The shared Session Phase Rail â€” one component, every session.
//
// Purely presentational: it receives resolved items with a status and knows
// nothing about Meditation, Sleep, or Breathing. It renders macro-sections
// only â€” never per-cue, per-cycle, or per-second detail. Semantic
// <nav><ol> with aria-current="step", visible checkmarks (never color
// alone), 44px touch targets, and a horizontally scrollable strip that
// centers the active item (respecting reduced motion).

import { useEffect, useRef } from "react";
import {
  Activity,
  BookOpenText,
  Check,
  Circle,
  Droplets,
  Eye,
  Flower2,
  Heart,
  Infinity as InfinityIcon,
  Moon,
  Music2,
  SkipForward,
  Sparkles,
  Sunrise,
  Target,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { SessionSectionIcon } from "./types";
import type { SessionSectionStatus } from "./section-status";

const ICONS: Record<SessionSectionIcon, React.ComponentType<{ className?: string }>> = {
  sunrise: Sunrise,
  water: Droplets,
  wind: Wind,
  eye: Eye,
  heart: Heart,
  target: Target,
  moon: Moon,
  lotus: Flower2,
  sparkles: Sparkles,
  book: BookOpenText,
  activity: Activity,
  check: Check,
  music: Music2,
  infinity: InfinityIcon,
  circle: Circle,
};

export interface PhaseRailItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: SessionSectionIcon;
  status: SessionSectionStatus;
  /** Whether selecting this item navigates. */
  canNavigate: boolean;
}

export function SessionPhaseRail({
  items,
  dark = false,
  onSelect,
}: {
  items: PhaseRailItem[];
  dark?: boolean;
  onSelect?: (id: string) => void;
}) {
  const activeRef = useRef<HTMLLIElement | null>(null);

  // Keep the active section visible on narrow rails.
  useEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [items.findIndex((i) => i.status === "active")]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeIndex = items.findIndex((i) => i.status === "active");

  return (
    <nav aria-label="Session progress">
      <ol className="relative flex items-start gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x">
        {items.map((item, i) => {
          // completed-with-skip shares the completed treatment plus a
          // small skip badge â€” never color alone.
          const status =
            item.status === "completed-with-skip" ? "completed" : item.status;
          const withSkip = item.status === "completed-with-skip";
          const Icon = status === "completed" ? Check : ICONS[item.icon] ?? Circle;
          const active = status === "active";
          const clickable = !!onSelect && item.canNavigate;
          return (
            <li
              key={item.id}
              ref={active ? activeRef : undefined}
              className="flex-1 min-w-[64px] snap-center"
            >
              <button
                onClick={clickable ? () => onSelect(item.id) : undefined}
                disabled={!clickable}
                aria-current={active ? "step" : undefined}
                aria-disabled={status === "disabled" || undefined}
                title={
                  status === "disabled"
                    ? "Complete the current section first."
                    : item.label
                }
                className={cn(
                  "w-full flex flex-col items-center gap-1 rounded-xl py-1 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
                  clickable ? "cursor-pointer" : "cursor-default",
                )}
              >
                <span
                  className={cn(
                    "relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 shrink-0 border",
                    active
                      ? "bg-gradient-to-br from-orange-500 to-amber-500 text-white border-transparent shadow-lg shadow-orange-500/25"
                      : status === "completed"
                        ? dark
                          ? "bg-amber-300/20 text-amber-200 border-amber-300/40"
                          : "bg-amber-100 text-amber-800 border-amber-300"
                        : status === "skipped"
                          ? dark
                            ? "bg-white/10 text-white/50 border-white/20"
                            : "bg-gray-100 text-gray-400 border-gray-200"
                          : status === "disabled"
                            ? dark
                              ? "bg-white/5 text-white/30 border-white/10 opacity-60"
                              : "bg-[var(--color-card-bg)] text-[var(--color-text-secondary)] border-[var(--color-border)] opacity-50"
                            : dark
                              ? "bg-white/10 text-white/70 border-white/25"
                              : "bg-[var(--color-card-bg)] text-[var(--color-text-secondary)] border-[#DAA520]/40",
                  )}
                >
                  {status === "skipped" ? (
                    <SkipForward className="w-3.5 h-3.5" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  {withSkip && (
                    <span
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border",
                        dark
                          ? "bg-[#141235] border-white/30 text-white/70"
                          : "bg-white border-gray-300 text-gray-500",
                      )}
                    >
                      <SkipForward className="w-2 h-2" />
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "text-[11px] leading-tight text-center",
                    active
                      ? cn("font-semibold", dark ? "text-white" : "text-[var(--color-text-primary)]")
                      : status === "disabled"
                        ? dark
                          ? "text-white/35"
                          : "text-[var(--color-text-secondary)] opacity-60"
                        : dark
                          ? "text-white/70"
                          : "text-[var(--color-text-secondary)]",
                  )}
                >
                  <span className="sm:hidden">{item.shortLabel ?? item.label}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
                <span className="sr-only">
                  {active
                    ? `Current section, step ${i + 1} of ${items.length}`
                    : `${item.label}: ${
                        item.status === "completed-with-skip"
                          ? "completed; some parts skipped"
                          : item.status
                      }`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

