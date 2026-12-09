"use client";

import Link from "next/link";
import { BookOpen, GraduationCap, Sunrise, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIGNUP_HREF } from "@/components/site/site-nav";

/**
 * Today before a journey exists (2026-12 redesign kit, "three starting
 * states"). A preview visitor gets a practice they can actually finish; a
 * new member can try one practice first or start the 48-day plan. Starting
 * the plan is the only action that changes anything.
 */
export function StartToday({
  preview,
  starting,
  startError,
  onStart,
}: {
  preview: boolean;
  starting: boolean;
  startError: string | null;
  onStart: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--color-text-secondary)]">
        {preview ? "Read-only preview" : "Today"}
      </p>

      {preview ? (
        <section className="vedic-card p-6 sm:p-8">
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">Try a guided meditation</h1>
          <p className="mt-2 max-w-xl text-[var(--color-text-secondary)]">
            Five minutes, start to finish. You can explore everything here;
            nothing you do in the preview is saved.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/sessions/?practice=meditation&duration=5" className="site-btn site-btn-primary">
              <Timer className="h-4 w-4" aria-hidden="true" /> Try a 5-minute practice
            </Link>
            <Link href={SIGNUP_HREF} className="site-btn site-btn-outline">
              Create my free account
            </Link>
          </div>
        </section>
      ) : (
        <section className="vedic-card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-700 sm:flex">
              <Sunrise className="h-6 w-6 text-white" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">Begin your 48-day plan</h1>
              <p className="mt-2 max-w-xl text-[var(--color-text-secondary)]">
                About 30 minutes for the mind and 30 for the body each day.
                Starting the plan sets today as day 1 and turns on your
                streak, daily pillars and progress reports.
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={onStart} isLoading={starting}>
              Start my 48-day journey
            </Button>
            <Link href="/sessions/?practice=meditation" className="site-btn site-btn-outline">
              Try one practice first
            </Link>
          </div>
          {startError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {startError}
            </p>
          )}
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/training/introduction/" className="vedic-card flex items-start gap-3 p-5 hover:border-[var(--color-primary)]">
          <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
          <span>
            <span className="block font-semibold text-[var(--color-text-primary)]">Learn</span>
            <span className="block text-sm text-[var(--color-text-secondary)]">Open the free introduction to the course.</span>
          </span>
        </Link>
        <Link href="/journal/" className="vedic-card flex items-start gap-3 p-5 hover:border-[var(--color-primary)]">
          <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
          <span>
            <span className="block font-semibold text-[var(--color-text-primary)]">Journal</span>
            <span className="block text-sm text-[var(--color-text-secondary)]">Write a gratitude, an intention or a reflection.</span>
          </span>
        </Link>
      </div>
    </div>
  );
}
