"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { isDemoMode } from "@/lib/demo-mode";

/**
 * Closes a finished cycle and opens day 1 of the next. The server refuses
 * while a cycle is still running, and keeps the finished one's records.
 */
export function StartNewCycleButton({ className = "site-btn site-btn-dark" }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (isDemoMode()) {
      setError("The preview can't start a cycle. Create a free account to begin your own.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/data/journey", {
        method: "POST",
        body: JSON.stringify({ action: "new-cycle" }),
      });
      window.location.assign("/dashboard/");
    } catch (e) {
      setBusy(false);
      setError(
        e instanceof Error && /still running/i.test(e.message)
          ? e.message
          : "A new cycle could not be started. Check your connection and try again.",
      );
    }
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={start} disabled={busy} className={className}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        {busy ? "Starting…" : "Start another Mandala"}
      </button>
      {error && (
        <p role="alert" className="inline-block rounded-md bg-white px-2 py-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
