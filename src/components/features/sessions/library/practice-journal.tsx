"use client";

// The library's Journal tab: recorded sessions, newest first, read from the
// member's check-ins. A check-in knows its pillar, not the exact practice,
// so each entry is titled by pillar and shows that pillar's practice art.
// Written reflections live in the full Journal, linked below.

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { apiFetch } from "@/lib/api";
import { isDemoMode } from "@/lib/demo-mode";
import { PILLAR_TO_SESSION } from "@/lib/practice-routes";
import { PILLAR_DATA } from "@domain/pillars";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import { libraryPractice } from "./catalog";

interface Checkin {
  id: string;
  pillarSlug?: string;
  checkinDate?: string;
  createdAt?: string;
  durationMinutes?: number | null;
  moodBefore?: string | null;
  moodAfter?: string | null;
}

const EXTRA_PILLAR_PRACTICE: Record<string, string> = {
  gratitude: "gratitude-practice",
  "thoughts-intention": "thought-reset",
};

const SHOWN = 30;

export function PracticeJournal() {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [entries, setEntries] = useState<Checkin[]>([]);

  useEffect(() => {
    let alive = true;
    if (isDemoMode()) {
      setState("ready");
      return;
    }
    apiFetch("/data/checkin?all=true")
      .then((res) => {
        if (!alive) return;
        const list: Checkin[] = Array.isArray(res?.checkins) ? res.checkins : [];
        list.sort((a, b) => stamp(b).localeCompare(stamp(a)));
        setEntries(list);
        setState("ready");
      })
      .catch(() => alive && setState("failed"));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className={cn(PRACTICE_SERIF_CLASS, "text-[30px] leading-tight tracking-[-0.02em] text-[var(--pl-ink)] sm:text-[34px]")}>
            Practice journal
          </h2>
          <p className="mt-1.5 text-[15.5px] text-[var(--pl-sub)]">Every session you finish, with how you felt before and after.</p>
        </div>
        <Link
          href="/journal/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--pl-line)] bg-[var(--pl-panel)] px-5 text-[14.5px] font-semibold text-[var(--pl-ink)] hover:border-[var(--pl-active)]"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" /> Written reflections
        </Link>
      </div>

      {state === "loading" && (
        <ul className="mt-6 space-y-3" aria-busy="true" aria-label="Loading your sessions">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-[92px] animate-pulse rounded-2xl bg-[var(--pl-pale)]" />
          ))}
        </ul>
      )}

      {state === "failed" && (
        <p role="alert" className="mt-6 rounded-2xl border border-[var(--pl-line)] bg-[var(--pl-panel)] p-5 text-[15px] text-[var(--pl-sub)]">
          Your sessions could not be loaded just now. Refresh the page to try again.
        </p>
      )}

      {state === "ready" && entries.length === 0 && (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-[var(--pl-line)] px-6 py-14 text-center">
          <BookOpen className="h-10 w-10 text-[var(--pl-sub)]" aria-hidden="true" />
          <h3 className={cn(PRACTICE_SERIF_CLASS, "mt-4 text-2xl text-[var(--pl-ink)]")}>A space to look back</h3>
          <p className="mt-2 max-w-sm text-[15px] text-[var(--pl-sub)]">
            Finish a practice and it appears here, with its time and how you felt.
          </p>
          <Link
            href="/sessions/"
            className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-[var(--pl-active)] px-6 text-[15px] font-semibold text-white hover:brightness-110"
          >
            Explore practices
          </Link>
        </div>
      )}

      {state === "ready" && entries.length > 0 && (
        <ul className="mt-6 divide-y divide-[var(--pl-line)] border-y border-[var(--pl-line)]">
          {entries.slice(0, SHOWN).map((c) => {
            const token = c.pillarSlug
              ? (PILLAR_TO_SESSION[c.pillarSlug] ?? EXTRA_PILLAR_PRACTICE[c.pillarSlug])
              : undefined;
            const practice = libraryPractice(token);
            const pillar = PILLAR_DATA.find((p) => p.slug === c.pillarSlug);
            const mood =
              c.moodBefore && c.moodAfter
                ? `${c.moodBefore} → ${c.moodAfter}`
                : (c.moodAfter ?? c.moodBefore ?? "");
            return (
              <li key={c.id} className="flex items-center gap-4 py-4">
                {practice ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={practice.cover} alt="" className="h-[60px] w-[86px] shrink-0 rounded-[10px] object-cover" />
                ) : (
                  <span className="h-[60px] w-[86px] shrink-0 rounded-[10px] bg-[var(--pl-pale)]" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[var(--pl-sub)]">{formatWhen(c)}</p>
                  <h3 className={cn(PRACTICE_SERIF_CLASS, "text-[19px] leading-snug text-[var(--pl-ink)]")}>
                    {pillar?.name ?? practice?.name ?? "Practice"}
                  </h3>
                  <p className="text-[14px] text-[var(--pl-sub)]">
                    {c.durationMinutes ? `${c.durationMinutes} min` : "Completed"}
                    {mood ? ` · ${mood}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {state === "ready" && entries.length > SHOWN && (
        <p className="mt-4 text-[14px] text-[var(--pl-sub)]">
          Showing your latest {SHOWN} of {entries.length} sessions. Your full record is on{" "}
          <Link href="/progress/" className="font-semibold underline underline-offset-4">
            Progress
          </Link>
          .
        </p>
      )}
    </section>
  );
}

function stamp(c: Checkin): string {
  return c.createdAt ?? c.checkinDate ?? "";
}

function formatWhen(c: Checkin): string {
  const raw = c.createdAt ?? (c.checkinDate ? `${c.checkinDate}T12:00:00` : "");
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return c.checkinDate ?? "";
  return c.createdAt
    ? d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
