"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { apiFetch } from "@/lib/api";
import { isDemoMode } from "@/lib/demo-mode";
import type { DaySlot } from "@domain/day-plan";

export interface LedgerCompletion {
  occurrenceId: string;
  activityId: string;
  journeyDay: number;
  dateKey?: string;
  source?: string;
}

/**
 * The member's completion ledger, plus "I practised on my own" ticks for
 * today's plan. Ticks are ledger-only on the server (no karma or streak).
 * In the preview nothing is sent: ticks live in memory for the visit.
 */
export function usePlanCompletions() {
  const [completions, setCompletions] = useState<LedgerCompletion[]>([]);
  const preview = useSyncExternalStore(noopSubscribe, isDemoMode, () => false);
  const [fetching, setLoading] = useState(true);
  const loading = preview ? false : fetching;
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preview) return;
    let live = true;
    apiFetch("/data/activity-completion?all=true")
      .then((r: { completions?: LedgerCompletion[] }) => {
        if (live) setCompletions(r?.completions ?? []);
      })
      .catch(() => live && setFailed(true))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [preview]);

  const tick = useCallback(async (slot: DaySlot, day: number) => {
    setError(null);
    const row: LedgerCompletion = {
      occurrenceId: slot.occurrenceId,
      activityId: slot.activityId,
      journeyDay: day,
      source: "self-report",
    };
    setCompletions((c) => [...c, row]);
    if (isDemoMode()) return;
    setPending(slot.occurrenceId);
    try {
      await apiFetch("/data/activity-completion", {
        method: "POST",
        body: JSON.stringify({
          activityId: slot.activityId,
          occurrenceId: slot.occurrenceId,
          selfReported: true,
        }),
      });
    } catch {
      setCompletions((c) => c.filter((x) => x !== row));
      setError("That tick wasn't saved. Check your connection and try again.");
    } finally {
      setPending(null);
    }
  }, []);

  const untick = useCallback(async (slot: DaySlot) => {
    setError(null);
    let removed: LedgerCompletion[] = [];
    setCompletions((c) => {
      removed = c.filter((x) => x.occurrenceId === slot.occurrenceId && x.source === "self-report");
      return c.filter((x) => !removed.includes(x));
    });
    if (isDemoMode()) return;
    setPending(slot.occurrenceId);
    try {
      await apiFetch(`/data/activity-completion?occ=${encodeURIComponent(slot.occurrenceId)}`, {
        method: "DELETE",
      });
    } catch {
      setCompletions((c) => [...c, ...removed]);
      setError("That change wasn't saved. Check your connection and try again.");
    } finally {
      setPending(null);
    }
  }, []);

  return { completions, loading, failed, pending, error, tick, untick, preview };
}

/** A slot's own self-reported tick (the only kind a member can undo). */
export function selfReportFor(slot: DaySlot, completions: readonly LedgerCompletion[]) {
  return completions.find((c) => c.occurrenceId === slot.occurrenceId && c.source === "self-report");
}

const noopSubscribe = () => () => {};
