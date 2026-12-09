"use client";

import { useState } from "react";
import { Lock, Printer } from "lucide-react";
import type { CertificateState } from "@domain/completion";
import { CERTIFICATE_MIN_PRACTICE_DAYS } from "@domain/completion";
import { JourneyCertificate } from "./journey-certificate";
import { StartNewCycleButton } from "./start-new-cycle";

export interface CycleView {
  id: string;
  startDate: string;
  lastDay: string;
  isActive: boolean;
  cycleDay: number;
  practicedDays: number;
  finished: boolean;
  certificate: CertificateState;
}

const fmt = (d: string) =>
  new Date(d.length === 10 ? `${d}T12:00:00Z` : d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/**
 * The certificate follows the server's decision for each cycle; this
 * component never re-derives eligibility. Only one certificate is mounted
 * in the print area at a time, so Print always prints the one chosen.
 */
export function CycleCertificates({
  cycles,
  userName,
  totalKarma,
}: {
  cycles: CycleView[];
  userName: string;
  totalKarma: number;
}) {
  const current = cycles.find((c) => c.isActive) ?? null;
  const previous = cycles.filter((c) => !c.isActive);
  const earned = (c: CycleView) => c.certificate.status === "eligible";
  const [shownId, setShownId] = useState<string | null>(
    () => (current && earned(current) ? current.id : previous.find(earned)?.id) ?? null,
  );
  const shown = cycles.find((c) => c.id === shownId && earned(c)) ?? null;

  const print = (id: string) => {
    setShownId(id);
    // Let React mount the chosen certificate before the print dialog opens.
    requestAnimationFrame(() => {
      document.body.classList.add("printing-cert");
      const cleanup = () => {
        document.body.classList.remove("printing-cert");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    });
  };

  return (
    <section aria-labelledby="cert-heading" className="space-y-4">
      <h2 id="cert-heading" className="text-xl font-semibold text-[var(--color-text-primary)]">
        Completion certificate
      </h2>

      {current && (
        <div className="vedic-card space-y-4 p-6" data-testid="current-cycle">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--color-accent-text)]">
            Current cycle · started {fmt(current.startDate)}
          </p>
          <CurrentStatus cycle={current} onPrint={() => print(current.id)} />
          {current.finished && (
            <div className="border-t border-[var(--color-border)] pt-4">
              <p className="mb-3 text-sm text-[var(--color-text-secondary)]">
                Ready for the next 48 days? This cycle&apos;s report and certificate stay
                below under Previous cycles.
              </p>
              <StartNewCycleButton />
            </div>
          )}
        </div>
      )}

      {previous.length > 0 && (
        <div className="vedic-card p-6" data-testid="previous-cycles">
          <h3 className="font-semibold text-[var(--color-text-primary)]">Previous cycles</h3>
          <ul className="mt-3 divide-y divide-[var(--color-border)]">
            {previous.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-[var(--color-text-primary)]">
                    {fmt(c.startDate)} – {fmt(c.lastDay)}
                  </p>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Practiced {c.practicedDays} of 48 days ·{" "}
                    {earned(c) ? "Certificate earned" : "Certificate not earned"}
                  </p>
                </div>
                {earned(c) && (
                  <button type="button" onClick={() => print(c.id)} className="site-btn site-btn-outline">
                    <Printer className="h-4 w-4" aria-hidden="true" /> Print certificate
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {shown && (
        <div className="cert-print-area" data-testid="certificate">
          <JourneyCertificate
            userName={userName}
            startDate={new Date(shown.startDate)}
            endDate={new Date(`${shown.lastDay}T12:00:00Z`)}
            totalKarma={totalKarma}
            completionRate={Math.round((shown.practicedDays / 48) * 100)}
            practicedDays={shown.practicedDays}
          />
        </div>
      )}
    </section>
  );
}

function CurrentStatus({ cycle, onPrint }: { cycle: CycleView; onPrint: () => void }) {
  const c = cycle.certificate;
  if (c.status === "eligible") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-lg font-semibold text-[var(--color-text-primary)]">Certificate earned</p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            You practiced on {cycle.practicedDays} of the 48 days.
          </p>
        </div>
        <button type="button" onClick={onPrint} className="site-btn site-btn-primary">
          <Printer className="h-4 w-4" aria-hidden="true" /> Print certificate
        </button>
      </div>
    );
  }
  if (c.status === "not-earned") {
    return (
      <div>
        <p className="text-lg font-semibold text-[var(--color-text-primary)]">Certificate not earned this cycle</p>
        <p className="text-sm text-[var(--color-text-secondary)]">
          You practiced on {c.practicedDays} of the 48 days; the certificate asks for{" "}
          {c.needed === 48 ? "all 48" : c.needed}. Every practice is still in your records.
        </p>
      </div>
    );
  }
  const stillNeeded = Math.max(0, CERTIFICATE_MIN_PRACTICE_DAYS - cycle.practicedDays);
  return (
    <div className="flex items-start gap-3">
      <Lock className="mt-1 h-5 w-5 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
      <div>
        <p className="text-lg font-semibold text-[var(--color-text-primary)]">
          Unlocks after day 48 · {c.daysLeft} {c.daysLeft === 1 ? "day" : "days"} left
        </p>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Day {cycle.cycleDay} of 48. You&apos;ve practiced on {cycle.practicedDays}{" "}
          {cycle.practicedDays === 1 ? "day" : "days"}; the certificate asks for practice on{" "}
          {CERTIFICATE_MIN_PRACTICE_DAYS === 48 ? "every one of the 48 days" : `${CERTIFICATE_MIN_PRACTICE_DAYS} of the 48 days`}
          {stillNeeded === 0
            ? ", and you're there."
            : stillNeeded > c.daysLeft
              ? ". This cycle has missed days, so it can't earn the certificate, but every practice still counts and the next cycle can."
              : `, so ${stillNeeded} more to go.`}
        </p>
      </div>
    </div>
  );
}
