import Link from "next/link";
import Image from "next/image";
import type { CatalogPractice } from "./practice-catalog";
import { GUEST_PRACTICES, practiceHref } from "./practice-catalog";

export function PracticeCard({ practice, sizes }: { practice: CatalogPractice; sizes: string }) {
  const free = practice.token in GUEST_PRACTICES;
  return (
    <Link
      href={practiceHref(practice.token)}
      className="group flex flex-col overflow-hidden rounded-md border border-site-line bg-site-paper transition hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(21,40,51,0.08)]"
    >
      <div className="relative aspect-[16/10] bg-site-pale">
        {practice.image && (
          <Image src={practice.image} alt="" fill sizes={sizes} className="object-cover" />
        )}
        {free && (
          <span className="absolute left-3 top-3 rounded-full bg-site-navy px-3 py-1 text-xs font-semibold text-white">
            Free to try, no account
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-site-mute">{practice.area} practice</p>
        <h3 className="site-display mt-1.5 text-2xl text-site-ink">{practice.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-site-mute">{practice.blurb}</p>
        <div className="mt-auto flex items-center justify-between pt-4 text-sm font-semibold text-site-ink">
          <span>{practice.duration}</span>
          <span className="text-site-clay-text" aria-hidden="true">
            {free ? "Start now →" : "Open →"}
          </span>
        </div>
      </div>
    </Link>
  );
}
