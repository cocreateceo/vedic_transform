"use client";

// A practice's setup sheet: its art, what it is, the duration choices it
// really has, and the steps it will run at that duration. Starting goes to
// the session with the duration preselected and the intro skipped
// (?start=1) — the dialog already did the intro's job.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import {
  LIBRARY_HERO_IMAGE,
  defaultDurationOf,
  durationsOf,
  formatSeconds,
  stepsOf,
  type LibraryPractice,
} from "./catalog";

export function practiceStartHref(token: string, durationId?: string): string {
  const params = new URLSearchParams({ practice: token });
  if (durationId) params.set("duration", durationId);
  params.set("start", "1");
  return `/sessions/?${params.toString()}`;
}

export function PracticeSetupDialog({
  practice,
  onClose,
}: {
  practice: LibraryPractice | undefined;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [durationId, setDurationId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (practice) {
      setDurationId(defaultDurationOf(practice));
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    } else if (dialog.open) {
      dialog.close();
    }
  }, [practice]);

  const durations = practice ? durationsOf(practice) : [];
  const steps = practice ? stepsOf(practice, durationId) : [];
  const chosen = durations.find((d) => d.id === durationId);
  const engine = !!practice?.definition;
  const startLabel = chosen
    ? `Start ${chosen.label.replace(/^About /, "")} practice`
    : engine
      ? "Begin practice"
      : "Open practice";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop (the dialog box itself, outside the sheet).
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="practice-setup-title"
      className={cn(
                "practice-library m-auto w-[min(500px,calc(100vw-24px))] max-h-[calc(100dvh-48px)] overflow-hidden rounded-[22px] bg-[var(--pl-panel)] p-0 text-[var(--pl-ink)] shadow-2xl",
        "backdrop:bg-[#051e27a8] backdrop:backdrop-blur-[5px] open:animate-[practiceAppear_.25s_both]",
      )}
    >
      {practice && (
        <div className="flex max-h-[calc(100dvh-48px)] flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div
              className="relative h-[146px] bg-cover bg-center"
              style={{
                backgroundImage: `url(${practice.token === "morning-routine" ? LIBRARY_HERO_IMAGE : practice.cover})`,
              }}
            >
              <button
                type="button"
                onClick={() => ref.current?.close()}
                aria-label="Close"
                autoFocus
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#133239] shadow hover:bg-white focus-visible:outline-[3px] focus-visible:outline-[#db8632]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="px-6 pb-6 pt-6 sm:px-8">
              <h2 id="practice-setup-title" className={cn(PRACTICE_SERIF_CLASS, "text-[30px] leading-tight tracking-[-0.02em]")}>
                {practice.name}
              </h2>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--pl-sub)]">{practice.description}</p>

              {durations.length > 1 && (
                <>
                  <p className="mt-6 text-[15px] font-bold">Duration</p>
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Duration">
                    {durations.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={d.id === durationId}
                        onClick={() => setDurationId(d.id)}
                        className={cn(
                          "min-h-[44px] rounded-full border px-5 text-[14.5px] font-medium transition-colors",
                          d.id === durationId
                            ? "border-[var(--pl-active)] bg-[var(--pl-active)] font-semibold text-white"
                            : "border-[var(--pl-line)] text-[var(--pl-ink)] hover:border-[var(--pl-active)]",
                        )}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {steps.length > 0 && (
                <>
                  <p className="mt-6 text-[15px] font-bold">
                    {practice.token === "dosha" ? "Questions" : "Session steps"}
                  </p>
                  <ol className="mt-2">
                    {steps.map((s, i) => (
                      <li key={`${s.name}-${i}`} className="flex min-h-[38px] items-center gap-3 text-[15px]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--pl-line)] text-[12px] text-[var(--pl-sub)]">
                          {i + 1}
                        </span>
                        <span className="flex-1">{s.name}</span>
                        {s.seconds > 0 && (
                          <span className="tabular-nums text-[14px] text-[var(--pl-sub)]">{formatSeconds(s.seconds)}</span>
                        )}
                      </li>
                    ))}
                  </ol>
                </>
              )}

              {practice.note && (
                <p className="mt-5 border-t border-[var(--pl-line)] pt-4 text-[13.5px] leading-relaxed text-[var(--pl-sub)]">
                  {practice.note}
                </p>
              )}
              {engine && (
                <p className="mt-4 text-[13.5px] leading-relaxed text-[var(--pl-sub)]">
                  Voice guidance, ambience and captions can be switched on or off while you practice.
                </p>
              )}
            </div>
          </div>
          <div className="border-t border-[var(--pl-line)] bg-[var(--pl-panel)] px-6 py-4 sm:px-8">
            <Link
              href={practiceStartHref(practice.token, chosen?.id)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--pl-active)] text-[16px] font-bold text-white transition hover:brightness-110"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" /> {startLabel}
            </Link>
          </div>
        </div>
      )}
    </dialog>
  );
}
