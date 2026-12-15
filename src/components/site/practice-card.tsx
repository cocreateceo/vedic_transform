import Link from "next/link";
import Image from "next/image";
import { Clock, ListOrdered } from "lucide-react";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import type { CatalogPractice } from "./practice-catalog";
import { GUEST_PRACTICES, practiceHref } from "./practice-catalog";

// Public catalogue card, in the look of the member Practice library
// (2026-12 practice walkthrough): painted illustration with a duration tag,
// Lora title, "Group · N steps", then the blurb and the call to action.
export function PracticeCard({ practice, sizes }: { practice: CatalogPractice; sizes: string }) {
  const free = practice.token in GUEST_PRACTICES;
  const timed = /\bmin\b/.test(practice.tag);
  return (
    <Link
      href={practiceHref(practice.token)}
      className="group flex flex-col rounded-[14px] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#db8632] focus-visible:ring-offset-4"
    >
      <div className="relative aspect-[506/332] overflow-hidden rounded-[14px] bg-site-pale">
        {practice.image && (
          <Image
            src={practice.image}
            alt=""
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(.2,.7,.3,1)] group-hover:scale-[1.065] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        )}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,#00131949,transparent_40%)]" />
        {free && (
          <span className="absolute left-3 top-3 rounded-full bg-site-navy px-3 py-1 text-xs font-semibold text-white">
            Free to try, no account
          </span>
        )}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#061e2dad] px-3 py-1 text-[13px] font-semibold text-white backdrop-blur">
          {timed ? (
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {practice.tag}
        </span>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <h3 className={`${PRACTICE_SERIF_CLASS} text-[22px] leading-snug tracking-[-0.01em] text-site-ink`}>
          {practice.name}
        </h3>
        <p className="mt-0.5 text-[14px] text-site-mute">
          {practice.kind} <span aria-hidden="true">·</span> {practice.detail}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-site-mute">{practice.blurb}</p>
        <span className="mt-auto pt-3 text-sm font-semibold text-site-clay-text" aria-hidden="true">
          {free ? "Start now →" : "Open →"}
        </span>
      </div>
    </Link>
  );
}
