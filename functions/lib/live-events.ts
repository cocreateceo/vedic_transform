// Live events (cohorts, classes) — the one listing behind /events, Learn and
// Today. Same approach as the Vedic Astro consultations in this AWS account:
// rows in our own DynamoDB table, edited by an admin, with a calendar file
// whose UID is fixed per event so an update replaces the entry instead of
// duplicating it.

export const EVENT_STATUSES = ["open", "waitlist", "closed", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];
export const EVENT_FORMATS = ["online", "in-person", "hybrid"] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];

export interface LiveEvent {
  /** Stable key (slug). Saving the same id updates; it never duplicates. */
  id: string;
  title: string;
  summary: string;
  /** All-day: `YYYY-MM-DD`. Timed: ISO instant (UTC). */
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  /** IANA zone the organiser schedules in, shown beside every time. */
  timezone: string;
  format: EventFormat;
  venue?: string;
  organizer: string;
  status: EventStatus;
  price?: string;
  registrationUrl?: string;
  /** Original listing; preserved so old links keep working. */
  sourceUrl?: string;
  /** Free text such as "Session times are emailed to participants". */
  scheduleNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type DisplayStatus = EventStatus | "past";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,79}$/;

function isZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function safeUrl(v: unknown): string | undefined {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const s = v.trim();
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/**
 * Validates an admin's input. Returns the event to store, or the list of
 * problems. `existing` keeps createdAt when the same id is saved again.
 */
export function normalizeEvent(
  input: Record<string, unknown>,
  now: Date,
  existing?: Pick<LiveEvent, "createdAt"> | null,
): { ok: true; event: LiveEvent } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const str = (k: string) => (typeof input[k] === "string" ? (input[k] as string).trim() : "");
  const title = str("title");
  const allDay = input.allDay === true;
  const startsAt = str("startsAt");
  const endsAt = str("endsAt") || startsAt;
  const timezone = str("timezone") || "Asia/Kolkata";
  const id = str("id") || slugify(`${title} ${startsAt.slice(0, 10)}`);

  if (!title) errors.push("Title is required.");
  if (!SLUG_RE.test(id)) errors.push("Id must be lowercase letters, numbers and dashes.");
  if (!isZone(timezone)) errors.push("Time zone must be an IANA name such as Asia/Kolkata.");
  const okDate = (v: string) => (allDay ? DATE_RE.test(v) : !Number.isNaN(Date.parse(v)));
  if (!okDate(startsAt)) errors.push(allDay ? "Start date must be YYYY-MM-DD." : "Start time is not a valid date and time.");
  if (!okDate(endsAt)) errors.push(allDay ? "End date must be YYYY-MM-DD." : "End time is not a valid date and time.");
  if (okDate(startsAt) && okDate(endsAt) && endsAt < startsAt && Date.parse(endsAt) < Date.parse(startsAt)) {
    errors.push("The event cannot end before it starts.");
  }
  const status = str("status") as EventStatus;
  if (!EVENT_STATUSES.includes(status)) errors.push(`Status must be one of ${EVENT_STATUSES.join(", ")}.`);
  const format = (str("format") || "online") as EventFormat;
  if (!EVENT_FORMATS.includes(format)) errors.push(`Format must be one of ${EVENT_FORMATS.join(", ")}.`);
  const registrationUrl = safeUrl(input.registrationUrl);
  if (str("registrationUrl") && !registrationUrl) errors.push("Registration link must be an https:// address or a site path.");
  if (status === "open" && !registrationUrl) errors.push("An open event needs a registration link.");

  if (errors.length) return { ok: false, errors };

  const iso = (v: string) => (allDay ? v : new Date(v).toISOString());
  const nowIso = now.toISOString();
  return {
    ok: true,
    event: {
      id,
      title: title.slice(0, 140),
      summary: str("summary").slice(0, 600),
      startsAt: iso(startsAt),
      endsAt: iso(endsAt),
      allDay,
      timezone,
      format,
      venue: str("venue") || undefined,
      organizer: str("organizer") || "10X Vedic",
      status,
      price: str("price") || undefined,
      registrationUrl,
      sourceUrl: safeUrl(input.sourceUrl),
      scheduleNote: str("scheduleNote") || undefined,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    },
  };
}

/** Finished events read as Past whatever their stored status, except Cancelled. */
export function displayStatus(e: Pick<LiveEvent, "status" | "endsAt" | "allDay">, now: Date): DisplayStatus {
  if (e.status === "cancelled") return "cancelled";
  const endMs = e.allDay ? Date.parse(`${e.endsAt}T23:59:59Z`) : Date.parse(e.endsAt);
  return endMs < now.getTime() ? "past" : e.status;
}

/** Upcoming soonest-first, then past most-recent-first. */
export function sortForListing<T extends Pick<LiveEvent, "status" | "startsAt" | "endsAt" | "allDay">>(events: T[], now: Date) {
  const past = (e: T) => displayStatus(e, now) === "past";
  return [
    ...events.filter((e) => !past(e)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    ...events.filter(past).sort((a, b) => b.startsAt.localeCompare(a.startsAt)),
  ];
}

// ── Calendar file (RFC 5545) ───────────────────────────────────────────

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsTime = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const icsDate = (d: string) => d.replace(/-/g, "");
const nextDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch, "utf8") > 74) {
      out.push(cur);
      cur = " ";
    }
    cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

export function eventIcs(e: LiveEvent, siteUrl = "https://10x.vedics.net"): string {
  const page = `${siteUrl}/events/`;
  const desc = [e.summary, e.scheduleNote, e.price ? `Fee: ${e.price}` : "", e.registrationUrl ? `Register: ${e.registrationUrl.startsWith("/") ? siteUrl + e.registrationUrl : e.registrationUrl}` : "", page]
    .filter(Boolean)
    .join("\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//10X Vedic//Events//EN",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:event-${e.id}@10x.vedics.net`,
    `SEQUENCE:${Math.floor(Date.parse(e.updatedAt) / 1000)}`,
    `DTSTAMP:${icsTime(Date.parse(e.updatedAt))}`,
    // A multi-week cohort is a date range: no session times are invented.
    ...(e.allDay
      ? [`DTSTART;VALUE=DATE:${icsDate(e.startsAt)}`, `DTEND;VALUE=DATE:${icsDate(nextDay(e.endsAt))}`]
      : [`DTSTART:${icsTime(Date.parse(e.startsAt))}`, `DTEND:${icsTime(Date.parse(e.endsAt))}`]),
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(desc)}`,
    e.venue ? `LOCATION:${icsText(e.venue)}` : "",
    `URL:${page}`,
    `STATUS:${e.status === "cancelled" ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).map(fold);
  return lines.join("\r\n") + "\r\n";
}

/** The finished September 2026 cohort, as verified on the public site. */
export const SEPTEMBER_2026_COHORT = {
  id: "live-cohort-2026-09",
  title: "Live 10x Vedic Cohort",
  summary: "48-day guided journey with live sessions and weekly Q&A.",
  startsAt: "2026-09-14",
  endsAt: "2026-10-31",
  allDay: true,
  timezone: "Asia/Kolkata",
  format: "online",
  organizer: "10X Vedic",
  status: "closed",
  price: "$399",
  sourceUrl: "/10x-vedic/register/",
  scheduleNote: "Session times were sent to participants by email.",
} as const;
