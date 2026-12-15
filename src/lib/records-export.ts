/**
 * "Download my records" — gathers the signed-in member's own records from the
 * existing GET endpoints into one JSON document. Each source is fetched
 * independently: a failing endpoint is listed under `errors` and never blocks
 * the rest of the export.
 */

export type RecordsFetcher = (path: string) => Promise<unknown>;

export interface RecordSource {
  /** Key the result is stored under in `records`. */
  key: string;
  /** API path (GET). */
  path: string;
  /** Plain-language description included in the file. */
  label: string;
}

// Paths are the real routes in sst.config.ts / functions/data. Limits are
// generous so a full 48-day journey (and more) comes back in one request.
export const RECORD_SOURCES: RecordSource[] = [
  { key: "profile", path: "/data/user", label: "Your profile and settings" },
  { key: "journey", path: "/data/journey", label: "Your 48-day journeys" },
  { key: "checkins", path: "/data/checkin?all=true", label: "Every pillar check-in" },
  { key: "mood", path: "/data/mood?days=3650", label: "Mood logs" },
  {
    key: "journal",
    path: "/data/journal?limit=1000",
    label: "Journal entries, gratitude, intentions and manifestations",
  },
  { key: "activityCompletions", path: "/data/activity-completion?all=true", label: "Every completed activity" },
  { key: "goals", path: "/data/goals", label: "Weekly goals" },
  { key: "assessments", path: "/data/assessment", label: "Self-assessments" },
];

export interface RecordsExport {
  format: "10x-vedic-records";
  version: 1;
  exportedAt: string;
  note: string;
  sources: Record<string, string>;
  records: Record<string, unknown>;
  errors: { source: string; path: string; message: string }[];
}

function messageOf(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "string") return e;
  return "Unknown error";
}

export async function collectRecords(
  fetcher: RecordsFetcher,
  now: Date = new Date(),
  sources: RecordSource[] = RECORD_SOURCES,
): Promise<RecordsExport> {
  const settled = await Promise.allSettled(sources.map((s) => fetcher(s.path)));
  const out: RecordsExport = {
    format: "10x-vedic-records",
    version: 1,
    exportedAt: now.toISOString(),
    note: "This file contains your private entries. Keep it somewhere safe.",
    sources: Object.fromEntries(sources.map((s) => [s.key, s.label])),
    records: {},
    errors: [],
  };
  settled.forEach((r, i) => {
    const s = sources[i];
    if (r.status === "fulfilled") out.records[s.key] = r.value ?? null;
    else out.errors.push({ source: s.key, path: s.path, message: messageOf(r.reason) });
  });
  return out;
}

/** `10x-vedic-records-2026-12-15.json`, using the member's local date. */
export function recordsFilename(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `10x-vedic-records-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/** Browser-only: save the export as a file without a server round-trip. */
export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
