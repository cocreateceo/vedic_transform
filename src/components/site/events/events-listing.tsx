"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { eventsCtas } from "./member-ctas";

/** The public shape of GET /events (functions/lib/live-events.ts). */
export interface ListedEvent {
  id: string;
  title: string;
  summary: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  timezone: string;
  format: "online" | "in-person" | "hybrid";
  venue?: string;
  status: "open" | "waitlist" | "closed" | "cancelled";
  displayStatus: "open" | "waitlist" | "closed" | "cancelled" | "past";
  price?: string;
  registrationUrl?: string;
  sourceUrl?: string;
  scheduleNote?: string;
}

/**
 * Shown before the API answers and if it can't be reached, so the page never
 * goes blank. Mirrors the seeded row for the finished September cohort.
 */
const FALLBACK: ListedEvent[] = [
  {
    id: "live-cohort-2026-09",
    title: "Live 10x Vedic Cohort",
    summary: "48-day guided journey with live sessions and weekly Q&A.",
    startsAt: "2026-09-14",
    endsAt: "2026-10-31",
    allDay: true,
    timezone: "Asia/Kolkata",
    format: "online",
    status: "closed",
    displayStatus: "past",
    price: "$399",
    sourceUrl: "/10x-vedic/register/",
    scheduleNote: "Session times were sent to participants by email.",
  },
];

const API = process.env.NEXT_PUBLIC_API_URL || "";

const STATUS_LABEL: Record<ListedEvent["displayStatus"], string> = {
  open: "Registration open",
  waitlist: "Waitlist",
  closed: "Registration closed",
  cancelled: "Cancelled",
  past: "Past",
};

function zoneName(tz: string) {
  return tz.replace(/_/g, " ");
}

export function formatWhen(e: Pick<ListedEvent, "startsAt" | "endsAt" | "allDay" | "timezone">): string {
  if (e.allDay) {
    const d = (s: string) =>
      new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    return e.startsAt === e.endsAt ? d(e.startsAt) : `${d(e.startsAt)} – ${d(e.endsAt)}`;
  }
  const opts = { timeZone: e.timezone } as const;
  const day = new Date(e.startsAt).toLocaleDateString("en-US", { ...opts, weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const t = (s: string) => new Date(s).toLocaleTimeString("en-US", { ...opts, hour: "numeric", minute: "2-digit" });
  return `${day} · ${t(e.startsAt)}–${t(e.endsAt)} (${zoneName(e.timezone)})`;
}

function EventRow({ e }: { e: ListedEvent }) {
  const upcoming = e.displayStatus !== "past";
  const canRegister = upcoming && (e.displayStatus === "open" || e.displayStatus === "waitlist") && e.registrationUrl;
  const external = e.registrationUrl && !e.registrationUrl.startsWith("/");
  return (
    <li className="py-5" data-testid="event-row">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            e.displayStatus === "cancelled" ? "bg-red-100 text-red-800" : e.displayStatus === "open" ? "bg-site-navy text-white" : "bg-site-pale text-site-ink"
          }`}
        >
          {STATUS_LABEL[e.displayStatus]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-site-ink">{e.title}</p>
          <p className="text-sm text-site-mute">
            {formatWhen(e)} · {e.format === "in-person" ? e.venue || "In person" : e.format === "hybrid" ? `Online and ${e.venue || "in person"}` : "Online"}
            {e.price ? ` · ${e.price}` : ""}
          </p>
          {e.summary && <p className="mt-1 text-sm text-site-mute">{e.summary}</p>}
          {e.scheduleNote && <p className="mt-1 text-sm text-site-mute">{e.scheduleNote}</p>}
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {canRegister && (
              <a
                href={e.registrationUrl}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="site-btn site-btn-primary"
              >
                {e.displayStatus === "waitlist" ? "Join the waitlist" : "Register"}
              </a>
            )}
            {upcoming && e.displayStatus !== "cancelled" && (
              <a href={`${API}/events/${encodeURIComponent(e.id)}/calendar`} className="site-btn site-btn-outline" download>
                <CalendarPlus className="h-4 w-4" aria-hidden="true" /> Add to calendar
              </a>
            )}
            {e.sourceUrl && (
              <Link href={e.sourceUrl} className="site-link font-semibold">
                {upcoming ? "Details" : "View past cohort"} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export function EventsListing({ interest }: { interest: React.ReactNode }) {
  const [events, setEvents] = useState<ListedEvent[]>(FALLBACK);
  const { user, isLoading } = useAuth();
  const signedIn = !isLoading && !!user;
  const ctas = eventsCtas(signedIn);

  useEffect(() => {
    let live = true;
    fetch(`${API}/events`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => live && Array.isArray(d?.events) && d.events.length && setEvents(d.events))
      .catch(() => {
        /* keep the fallback listing */
      });
    return () => {
      live = false;
    };
  }, []);

  const upcoming = events.filter((e) => e.displayStatus !== "past");
  const past = events.filter((e) => e.displayStatus === "past");

  return (
    <>
      <section aria-labelledby="upcoming" className="site-wrap mt-14 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h2 id="upcoming" className="site-display text-[clamp(30px,3.2vw,44px)] text-site-ink">
            Upcoming
          </h2>
          {upcoming.length > 0 ? (
            <ul className="mt-4 divide-y divide-site-line border-y border-site-line">
              {upcoming.map((e) => (
                <EventRow key={e.id} e={e} />
              ))}
            </ul>
          ) : (
            <>
              <p className="mt-3 max-w-xl text-site-mute">
                No new live dates are confirmed yet. The next cohort will be
                announced here and in the Weekly Sankalpa letter.
              </p>
              <p className="mt-3 max-w-xl text-site-mute">
                {signedIn
                  ? "You don't need to wait: your self-paced 48-day plan carries on in the app."
                  : <>You don&apos;t need to wait: the same 48-day program is open now as
                    a free self-paced plan.</>}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {ctas.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    className={c.primary ? "site-btn site-btn-primary" : "site-btn site-btn-outline"}
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="rounded-md border border-site-line bg-site-paper p-6">{interest}</div>
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past" className="site-wrap mt-14">
          <h2 id="past" className="site-display text-3xl text-site-ink">
            Past
          </h2>
          <ul className="mt-5 divide-y divide-site-line border-y border-site-line">
            {past.map((e) => (
              <EventRow key={e.id} e={e} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
