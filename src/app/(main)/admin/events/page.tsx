"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import type { ListedEvent } from "@/components/site/events/events-listing";
import { formatWhen } from "@/components/site/events/events-listing";

type Draft = {
  id: string;
  title: string;
  summary: string;
  allDay: boolean;
  startsAt: string;
  endsAt: string;
  timezone: string;
  format: string;
  venue: string;
  status: string;
  price: string;
  registrationUrl: string;
  sourceUrl: string;
  scheduleNote: string;
};

const EMPTY: Draft = {
  id: "", title: "", summary: "", allDay: false, startsAt: "", endsAt: "",
  timezone: "Asia/Kolkata", format: "online", venue: "", status: "open",
  price: "", registrationUrl: "", sourceUrl: "", scheduleNote: "",
};

/** datetime-local value (in the event's zone) → ISO instant. */
function zonedToIso(local: string, tz: string): string {
  if (!local) return "";
  const asUtc = Date.parse(`${local}:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(asUtc));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const shown = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return new Date(asUtc - (shown - asUtc)).toISOString();
}

/** ISO instant → datetime-local value in the event's zone. */
function isoToZoned(iso: string, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(iso));
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")}T${g("hour")}:${g("minute")}`;
}

function Field({ label, id, children, hint }: { label: string; id: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-[var(--color-text-primary)]">{label}</label>
      {children}
      {hint && <p className="text-xs text-[var(--color-text-secondary)]">{hint}</p>}
    </div>
  );
}

const input = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm";

export default function AdminEventsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<ListedEvent[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.replace("/login");
    else if ((user as { role?: string }).role !== "admin") router.replace("/dashboard");
  }, [user, isLoading, router]);

  const load = useCallback(() => {
    apiFetch("/events")
      .then((d) => setEvents(d?.events ?? []))
      .catch(() => setMessage({ kind: "error", text: "Couldn't load events." }));
  }, []);
  useEffect(load, [load]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const edit = (e: ListedEvent) => {
    setMessage(null);
    setDraft({
      id: e.id, title: e.title, summary: e.summary || "", allDay: e.allDay,
      startsAt: e.allDay ? e.startsAt : isoToZoned(e.startsAt, e.timezone),
      endsAt: e.allDay ? e.endsAt : isoToZoned(e.endsAt, e.timezone),
      timezone: e.timezone, format: e.format, venue: e.venue || "", status: e.status,
      price: e.price || "", registrationUrl: e.registrationUrl || "", sourceUrl: e.sourceUrl || "",
      scheduleNote: e.scheduleNote || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const body = {
        ...draft,
        startsAt: draft.allDay ? draft.startsAt : zonedToIso(draft.startsAt, draft.timezone),
        endsAt: draft.allDay ? draft.endsAt || draft.startsAt : zonedToIso(draft.endsAt, draft.timezone),
      };
      const res = await apiFetch("/admin/events", { method: "POST", body: JSON.stringify(body) });
      setMessage({ kind: "ok", text: res?.updated ? `Updated “${res.event.title}”.` : `Added “${res?.event?.title}”.` });
      setDraft(EMPTY);
      load();
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Couldn't save the event." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-[var(--color-text-secondary)] hover:underline">← Admin</Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">Events</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          The listing on /events. Saving an event with the same id updates it — dates are never duplicated.
          Past events move to Past on their own.
        </p>
      </div>

      <form onSubmit={save} className="vedic-card grid gap-4 p-6 sm:grid-cols-2" aria-label={draft.id ? "Edit event" : "Add event"}>
        <h2 className="text-lg font-semibold sm:col-span-2">{draft.id ? `Edit: ${draft.title}` : "Add an event"}</h2>
        <Field label="Title" id="ev-title"><input id="ev-title" className={input} value={draft.title} onChange={(e) => set("title", e.target.value)} required /></Field>
        <Field label="Id (optional)" id="ev-id" hint="Leave empty to generate. Reuse an id to update that event.">
          <input id="ev-id" className={input} value={draft.id} onChange={(e) => set("id", e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Summary" id="ev-summary"><textarea id="ev-summary" rows={2} className={input} value={draft.summary} onChange={(e) => set("summary", e.target.value)} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={draft.allDay} onChange={(e) => set("allDay", e.target.checked)} />
          Date range only (a multi-week cohort without fixed session times)
        </label>
        <Field label="Time zone" id="ev-tz" hint="IANA name, e.g. Asia/Kolkata or America/Chicago">
          <input id="ev-tz" className={input} value={draft.timezone} onChange={(e) => set("timezone", e.target.value)} />
        </Field>
        <div />
        <Field label={draft.allDay ? "Start date" : `Starts (${draft.timezone})`} id="ev-start">
          <input id="ev-start" type={draft.allDay ? "date" : "datetime-local"} className={input} value={draft.startsAt} onChange={(e) => set("startsAt", e.target.value)} required />
        </Field>
        <Field label={draft.allDay ? "End date" : `Ends (${draft.timezone})`} id="ev-end">
          <input id="ev-end" type={draft.allDay ? "date" : "datetime-local"} className={input} value={draft.endsAt} onChange={(e) => set("endsAt", e.target.value)} />
        </Field>
        <Field label="Status" id="ev-status">
          <select id="ev-status" className={input} value={draft.status} onChange={(e) => set("status", e.target.value)}>
            <option value="open">Registration open</option>
            <option value="waitlist">Waitlist</option>
            <option value="closed">Registration closed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
        <Field label="Format" id="ev-format">
          <select id="ev-format" className={input} value={draft.format} onChange={(e) => set("format", e.target.value)}>
            <option value="online">Online</option>
            <option value="in-person">In person</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </Field>
        <Field label="Venue" id="ev-venue"><input id="ev-venue" className={input} value={draft.venue} onChange={(e) => set("venue", e.target.value)} /></Field>
        <Field label="Fee" id="ev-price" hint="As published, e.g. $399 or Free"><input id="ev-price" className={input} value={draft.price} onChange={(e) => set("price", e.target.value)} /></Field>
        <Field label="Registration link" id="ev-reg" hint="https:// address or a site path. Required while open.">
          <input id="ev-reg" className={input} value={draft.registrationUrl} onChange={(e) => set("registrationUrl", e.target.value)} />
        </Field>
        <Field label="Original listing" id="ev-src"><input id="ev-src" className={input} value={draft.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field label="Schedule note" id="ev-note" hint="e.g. Session times are emailed to participants.">
            <input id="ev-note" className={input} value={draft.scheduleNote} onChange={(e) => set("scheduleNote", e.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={saving} className="site-btn site-btn-primary">{saving ? "Saving…" : draft.id ? "Save changes" : "Add event"}</button>
          {draft !== EMPTY && <button type="button" className="site-btn site-btn-outline" onClick={() => setDraft(EMPTY)}>Clear</button>}
          {message && (
            <p role={message.kind === "error" ? "alert" : "status"} className={`text-sm ${message.kind === "error" ? "text-red-700" : "text-green-800"}`}>
              {message.text}
            </p>
          )}
        </div>
      </form>

      <section aria-labelledby="ev-list" className="vedic-card p-6">
        <h2 id="ev-list" className="text-lg font-semibold">All events</h2>
        <ul className="mt-3 divide-y divide-[var(--color-border)]">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{e.title} <span className="text-xs text-[var(--color-text-secondary)]">· {e.displayStatus}</span></p>
                <p className="text-sm text-[var(--color-text-secondary)]">{formatWhen(e)} · id {e.id}</p>
              </div>
              <button type="button" className="site-btn site-btn-outline" onClick={() => edit(e)}>Edit</button>
            </li>
          ))}
          {events.length === 0 && <li className="py-3 text-sm text-[var(--color-text-secondary)]">No events yet.</li>}
        </ul>
      </section>
    </div>
  );
}
