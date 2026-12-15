"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { isDemoMode } from "@/lib/demo-mode";
import { collectRecords, downloadJson, recordsFilename } from "@/lib/records-export";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Status =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "done"; failed: number }
  | { kind: "error" };

const noop = () => () => {};

/**
 * Journal → "Your data": download the member's own records as one JSON file.
 * Export only — account deletion is deliberately not offered here.
 */
export function YourDataCard() {
  // Demo mode lives in localStorage: false on the server, read on the client.
  const demo = useSyncExternalStore(noop, isDemoMode, () => false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const download = async () => {
    setStatus({ kind: "working" });
    try {
      const now = new Date();
      const data = await collectRecords((path) => apiFetch(path), now);
      downloadJson(data, recordsFilename(now));
      setStatus({ kind: "done", failed: data.errors.length });
    } catch {
      setStatus({ kind: "error" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-gray-500" aria-hidden="true" />
          <CardTitle id="your-data-heading">Your data</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <section aria-labelledby="your-data-heading" className="space-y-4">
          <p className="text-sm text-gray-700">
            Download a copy of your journal entries, check-ins, mood logs, goals and journey progress as one file.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={download}
              disabled={demo || status.kind === "working"}
              aria-describedby={demo ? "your-data-demo your-data-note" : "your-data-note"}
              className="min-h-[44px]"
            >
              <Download className="w-4 h-4 mr-2" aria-hidden="true" />
              {status.kind === "working" ? "Preparing your file…" : "Download my records (JSON)"}
            </Button>
            {demo && (
              <p id="your-data-demo" className="text-sm text-gray-600">Preview accounts have no saved records.</p>
            )}
          </div>
          <p id="your-data-note" className="text-sm text-gray-600">
            This file contains your private entries. Keep it somewhere safe.
          </p>
          <div aria-live="polite" className="text-sm">
            {status.kind === "done" && status.failed === 0 && (
              <p className="text-green-800">Your records were downloaded.</p>
            )}
            {status.kind === "done" && status.failed > 0 && (
              <p className="text-amber-800">
                Downloaded, but {status.failed === 1 ? "one part" : `${status.failed} parts`} couldn&apos;t be
                fetched. The file lists what&apos;s missing under &ldquo;errors&rdquo;; try again later for a
                complete copy.
              </p>
            )}
            {status.kind === "error" && (
              <p role="alert" className="text-red-700">
                The download couldn&apos;t be created. Check your connection and try again.
              </p>
            )}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
