"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { isDemoMode } from "@/lib/demo-mode";
import { SIGNUP_HREF } from "@/components/site/site-nav";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
const usePreview = () => useSyncExternalStore(noop, isDemoMode, () => false);

function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">{title}</h1>
      {intro && <p className="mt-1 text-sm text-[var(--color-text-secondary)] sm:text-base">{intro}</p>}
    </div>
  );
}

export function RecordsLoading({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-7xl space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading {label}…</span>
      <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
      <div className="h-64 animate-pulse rounded-2xl bg-gray-100" />
    </div>
  );
}

/**
 * A records request failed. Members get Retry and a way back; the preview,
 * which has no records to load, says so instead of pretending to fail.
 */
export function LoadFailed({
  title,
  what,
  onRetry,
}: {
  title: string;
  what: string;
  onRetry: () => void;
}) {
  const preview = usePreview();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title={title} />
      <section className="vedic-card p-6" role={preview ? undefined : "alert"}>
        {preview ? (
          <>
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">The preview has no saved records</h2>
            <p className="mt-1 text-[var(--color-text-secondary)]">
              Members see {what} here, built from their own practice. Create a free account to start yours.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={SIGNUP_HREF} className="site-btn site-btn-primary">Create my free account</Link>
              <Link href="/dashboard/" className="site-btn site-btn-outline">Return to Today</Link>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">We couldn&apos;t load {what}</h2>
            <p className="mt-1 text-[var(--color-text-secondary)]">
              Nothing was lost. Check your connection and try again.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={onRetry} className="site-btn site-btn-dark">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Retry
              </button>
              <Link href="/dashboard/" className="site-btn site-btn-outline">Return to Today</Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/**
 * Before enrollment: explain what this page will hold and send the member
 * to Today, the one place a journey starts.
 */
export function NoJourneyYet({
  title,
  intro,
  unlocks,
}: {
  title: string;
  intro?: string;
  unlocks: string;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title={title} intro={intro} />
      <section className="vedic-card p-6">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">This fills in once your 48-day plan begins</h2>
        <p className="mt-1 text-[var(--color-text-secondary)]">{unlocks}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/dashboard/" className="site-btn site-btn-dark">Begin from Today</Link>
          <Link href="/sessions/?practice=meditation" className="site-btn site-btn-outline">Try one practice first</Link>
        </div>
      </section>
    </div>
  );
}
