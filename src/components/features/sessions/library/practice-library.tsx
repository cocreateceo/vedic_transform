"use client";

// The Practice library — /sessions with no ?practice=.
//
// Built from the 2026-12 practice walkthrough: a "Today's practice" hero,
// every practice as an illustrated card with search, group and duration
// filters, a Saved collection (bookmarks, kept per account on this device)
// and a Journal of recorded sessions read from the member's check-ins.
// Choosing a card opens its setup dialog; starting goes to the session.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Flower2,
  Headphones,
  ListOrdered,
  Play,
  Search,
  SlidersHorizontal,
  Sunrise,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import { PILLAR_TO_SESSION } from "@/lib/practice-routes";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import {
  LIBRARY_HERO_IMAGE,
  LIBRARY_PRACTICES,
  PRACTICE_GROUPS,
  badgeOf,
  durationsOf,
  libraryPractice,
  shortestMinutes,
  stepsOf,
  type LibraryPractice,
  type PracticeGroup,
} from "./catalog";
import { PracticeSetupDialog, practiceStartHref } from "./practice-setup-dialog";
import { PracticeJournal } from "./practice-journal";

type Tab = "practices" | "saved" | "journal";
const TABS: { id: Tab; label: string; icon: typeof Flower2 }[] = [
  { id: "practices", label: "Practices", icon: Flower2 },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "journal", label: "Journal", icon: BookOpen },
];

const LIMITS: { value: number; label: string }[] = [
  { value: 0, label: "Any duration" },
  { value: 3, label: "Up to 3 min" },
  { value: 5, label: "Up to 5 min" },
  { value: 10, label: "Up to 10 min" },
  { value: 15, label: "Up to 15 min" },
  { value: -1, label: "Self-paced" },
];

const HERO_TOKEN = "morning-routine";
const HERO_DURATION = "12";

export function PracticeLibrary() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams?.get("tab");
  const tab: Tab = tabParam === "saved" || tabParam === "journal" ? tabParam : "practices";

  const [category, setCategory] = useState<"All" | PracticeGroup>("All");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(0);
  const [setupToken, setSetupToken] = useState<string | null>(null);
  const { saved, toggleSaved } = useSavedPractices();
  const sessionDone = useDoneToday();

  const setTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (next === "practices") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIBRARY_PRACTICES.filter((p) => {
      if (tab === "saved" && !saved.includes(p.token)) return false;
      if (category !== "All" && p.group !== category) return false;
      if (limit !== 0) {
        const m = shortestMinutes(p);
        if (limit < 0 ? m !== null : m === null || m > limit) return false;
      }
      if (!q) return true;
      return [p.name, p.token, p.group, p.keywords ?? ""].join(" ").toLowerCase().includes(q);
    });
  }, [tab, saved, category, limit, query]);

  const hero = libraryPractice(HERO_TOKEN)!;
  const setup = libraryPractice(setupToken);

  return (
    <div className={"practice-library -mx-1 sm:mx-0"}>
      {/* In-page navigation: Practices · Saved · Journal */}
      <nav
        aria-label="Practice"
        className="mb-6 flex items-center gap-1 border-b border-[var(--pl-line)] sm:gap-4"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex min-h-[48px] items-center gap-2 px-3 text-[15px] font-medium transition-colors",
                active
                  ? "text-[var(--pl-accent)] after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full after:bg-[var(--pl-accent)]"
                  : "text-[var(--pl-sub)] hover:text-[var(--pl-ink)]",
              )}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              {label}
              {id === "saved" && saved.length > 0 && (
                <span className="rounded-full bg-[var(--pl-pale)] px-1.5 text-[11px] font-semibold text-[var(--pl-ink)]">
                  {saved.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {tab === "practices" && (
        <LibraryHero
          practice={hero}
          done={sessionDone(hero.token)}
          onViewSteps={() => setSetupToken(hero.token)}
        />
      )}

      {tab === "journal" ? (
        <PracticeJournal />
      ) : (
        <section className={cn(tab === "practices" && "mt-10")}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={cn(PRACTICE_SERIF_CLASS, "text-[30px] font-normal leading-tight tracking-[-0.02em] text-[var(--pl-ink)] sm:text-[34px]")}>
              {tab === "practices" ? "Explore practices" : "Saved practices"}
            </h2>
            <label className="relative flex w-full items-center sm:w-[260px]">
              <Search className="pointer-events-none absolute left-4 h-[18px] w-[18px] text-[var(--pl-sub)]" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search practices"
                placeholder="Search practices"
                className="h-11 w-full rounded-full border border-[var(--pl-line)] bg-[var(--pl-panel)] pl-11 pr-4 text-[15px] text-[var(--pl-ink)] placeholder:text-[var(--pl-sub)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#db8632]"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by group">
              {(["All", ...PRACTICE_GROUPS] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "min-h-[44px] rounded-full border px-5 text-[14px] font-medium transition-colors",
                    category === c
                      ? "border-[var(--pl-active)] bg-[var(--pl-active)] text-white"
                      : "border-[var(--pl-line)] bg-[var(--pl-panel)] text-[var(--pl-ink)] hover:border-[var(--pl-active)]",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <label className="relative inline-flex items-center">
              <Clock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--pl-sub)]" aria-hidden="true" />
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                aria-label="Filter by duration"
                className="h-11 appearance-none rounded-full border border-[var(--pl-line)] bg-[var(--pl-panel)] pl-10 pr-9 text-[14px] text-[var(--pl-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#db8632]"
              >
                {LIMITS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 h-4 w-4 text-[var(--pl-sub)]" aria-hidden="true" />
            </label>
          </div>

          {list.length > 0 ? (
            <ul className="mt-6 grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {list.map((p) => (
                <li key={p.token}>
                  <PracticeCard
                    practice={p}
                    saved={saved.includes(p.token)}
                    done={sessionDone(p.token)}
                    onOpen={() => setSetupToken(p.token)}
                    onToggleSave={() => toggleSaved(p.token)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-[var(--pl-line)] px-6 py-14 text-center">
              <Bookmark className="h-8 w-8 text-[var(--pl-sub)]" aria-hidden="true" />
              <h3 className={cn(PRACTICE_SERIF_CLASS, "mt-4 text-2xl text-[var(--pl-ink)]")}>
                {tab === "saved" && saved.length === 0 ? "Your collection starts here" : "No matching practices"}
              </h3>
              <p className="mt-2 max-w-sm text-[15px] text-[var(--pl-sub)]">
                {tab === "saved" && saved.length === 0
                  ? "Use the bookmark on a practice to find it here."
                  : "Try a different name or clear your filters."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("All");
                  setLimit(0);
                  setTab("practices");
                }}
                className="mt-6 min-h-[44px] rounded-full bg-[var(--pl-active)] px-6 text-[15px] font-semibold text-white hover:brightness-110"
              >
                All practices
              </button>
            </div>
          )}
        </section>
      )}

      <p className="mt-12 flex items-center justify-center gap-2 border-t border-[var(--pl-line)] pt-6 text-[13.5px] text-[var(--pl-sub)]">
        <Flower2 className="h-4 w-4" aria-hidden="true" />
        Finished sessions are recorded to your account. Bookmarks stay on this device.
      </p>
      {/* An outside companion for learners who want to build their own
          sequence, which the guided practices above don't offer. */}
      <p className="mt-3 text-center text-[13.5px] text-[var(--pl-sub)]">
        Prefer to build your own sequence? Anukrama is a free meditation timer with timed steps.{" "}
        <a
          href="https://bodepudi.com/anukrama/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center whitespace-nowrap font-semibold text-[var(--pl-accent)] underline-offset-4 hover:underline"
        >
          Explore Anukrama
          <span className="sr-only"> (opens bodepudi.com in a new tab)</span>
        </a>
      </p>

      <PracticeSetupDialog practice={setup} onClose={() => setSetupToken(null)} />
    </div>
  );
}

function LibraryHero({
  practice,
  done,
  onViewSteps,
}: {
  practice: LibraryPractice;
  done: boolean;
  onViewSteps: () => void;
}) {
  const steps = stepsOf(practice, HERO_DURATION);
  const minutes = durationsOf(practice).find((d) => d.id === HERO_DURATION)?.minutes ?? 12;
  return (
    <section className="relative isolate overflow-hidden rounded-[22px] bg-[#0c2c33] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LIBRARY_HERO_IMAGE}
        alt=""
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_50%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(92deg,rgba(5,30,41,.82)_0%,rgba(6,34,45,.6)_32%,rgba(11,38,47,.12)_60%,transparent_75%),linear-gradient(0deg,#00141c66,transparent_30%)] max-sm:bg-[linear-gradient(180deg,rgba(5,30,41,.55),rgba(5,30,41,.88))]"
      />
      <div className="px-6 py-10 sm:px-12 sm:py-14 lg:py-16">
        <p className="flex items-center gap-2.5 text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#ffca7a]">
          {done ? <Check className="h-5 w-5" aria-hidden="true" /> : <Sunrise className="h-5 w-5" aria-hidden="true" />}
          {done ? "Done today · practice again any time" : "Today’s practice"}
        </p>
        <h1
          className={cn(
            PRACTICE_SERIF_CLASS,
            "mt-4 max-w-[620px] text-[40px] font-normal leading-[1.05] tracking-[-0.045em] sm:text-[58px]",
          )}
        >
          {practice.name}
        </h1>
        <p className="mt-3 max-w-[460px] text-[16.5px] text-white/90">{practice.description}</p>
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] font-medium text-white/90">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" /> {minutes} min
          </span>
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-white/60" />
          <span className="inline-flex items-center gap-1.5">
            <ListOrdered className="h-4 w-4" aria-hidden="true" /> {steps.length} steps
          </span>
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-white/60" />
          <span className="inline-flex items-center gap-1.5">
            <Headphones className="h-4 w-4" aria-hidden="true" /> Guided
          </span>
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href={practiceStartHref(practice.token, HERO_DURATION)}
            className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-[#ffca7a] px-6 text-[16px] font-bold text-[#152f33] transition hover:bg-[#ffd796]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Start practice
          </Link>
          <button
            type="button"
            onClick={onViewSteps}
            className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full border border-white/60 bg-[#0c26323d] px-6 text-[16px] font-semibold text-white backdrop-blur transition hover:bg-[#153644ba]"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> View steps
          </button>
        </div>
      </div>
      <Link
        href={practiceStartHref("breathing", "3")}
        className="absolute bottom-5 right-5 hidden min-h-[44px] items-center gap-2 rounded-full border border-white/60 bg-[#0c26323d] px-5 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-[#153644ba] sm:inline-flex"
      >
        <Wind className="h-[18px] w-[18px]" aria-hidden="true" /> 3 min breathing
      </Link>
    </section>
  );
}

function PracticeCard({
  practice: p,
  saved,
  done,
  onOpen,
  onToggleSave,
}: {
  practice: LibraryPractice;
  saved: boolean;
  done: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
}) {
  const timed = durationsOf(p).length > 0;
  const steps = stepsOf(p);
  return (
    <article className="group relative">
      <button
        type="button"
        onClick={onOpen}
        className="block w-full rounded-[14px] text-left focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#db8632] focus-visible:ring-offset-4"
      >
        <span className="relative block aspect-[506/290] overflow-hidden rounded-[14px] bg-[var(--pl-pale)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.cover}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.2,.7,.3,1)] group-hover:scale-[1.065] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,#00131949,transparent_40%)]" />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#061e2dad] px-3 py-1 text-[13px] font-semibold text-white backdrop-blur">
            {timed ? <Clock className="h-3.5 w-3.5" aria-hidden="true" /> : <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />}
            {badgeOf(p)}
          </span>
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-[40%] items-center justify-center rounded-full bg-[#061e2dad] text-white opacity-0 backdrop-blur transition duration-300 group-hover:-translate-y-1/2 group-hover:opacity-100"
          >
            <Play className="h-5 w-5 translate-x-px fill-current" />
          </span>
        </span>
        <span className={cn(PRACTICE_SERIF_CLASS, "mt-3 block text-[22px] leading-snug tracking-[-0.01em] text-[var(--pl-ink)]")}>
          {p.name}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-[14px] text-[var(--pl-sub)]">
          {p.group}
          <span aria-hidden="true">·</span>
          {p.detail ?? `${steps.length} steps`}
          {done && (
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-[var(--pl-pale)] px-2 py-0.5 text-[12px] font-semibold text-[var(--pl-active-text)]">
              <Check className="h-3 w-3" aria-hidden="true" /> Done today
            </span>
          )}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
        title={saved ? "Saved" : "Save"}
        className={cn(
          "absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full backdrop-blur transition",
          saved ? "bg-[#ffca7a] text-[#283831]" : "bg-white/85 text-[#152f33] hover:bg-[#ffca7a]",
        )}
      >
        <Bookmark className={cn("h-[18px] w-[18px]", saved && "fill-current")} aria-hidden="true" />
      </button>
    </article>
  );
}

/** Bookmarks, per account, on this device. */
function useSavedPractices() {
  const { user } = useAuth();
  const key = `vedic-practice-saved:${(user as { id?: string } | null)?.id ?? "guest"}`;
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
      setSaved(Array.isArray(raw) ? raw.filter((t) => typeof t === "string" && libraryPractice(t)) : []);
    } catch {
      setSaved([]);
    }
  }, [key]);

  const toggleSaved = useCallback(
    (token: string) => {
      setSaved((prev) => {
        const next = prev.includes(token) ? prev.filter((t) => t !== token) : [...prev, token];
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [key],
  );

  return { saved, toggleSaved };
}

/**
 * Which practices are done today. A practice counts only when it is THE
 * practice for its pillar (PILLAR_TO_SESSION): three practices record
 * against healing-meditation, and finishing one doesn't finish the others.
 */
function useDoneToday() {
  const [donePillars, setDonePillars] = useState<Set<string>>(new Set());
  useEffect(() => {
    let alive = true;
    apiFetch("/data/checkin")
      .then((res) => {
        if (alive) setDonePillars(new Set<string>(res?.completedPillars ?? []));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return useCallback(
    (token: string) => {
      const pillar = Object.keys(PILLAR_TO_SESSION).find((p) => PILLAR_TO_SESSION[p] === token);
      return pillar ? donePillars.has(pillar) : false;
    },
    [donePillars],
  );
}
