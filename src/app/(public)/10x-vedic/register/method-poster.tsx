"use client";

// The 10x Vedic method one-pager on the registration page. The poster is
// text-dense, so it opens in a full-screen lightbox on tap — at phone
// widths the inline card alone would be unreadable.

import { useEffect, useState } from "react";
import Image from "next/image";
import { Expand, X } from "lucide-react";

const SRC = "/media/cohort/10x-vedic-method.webp";
const ALT =
  "10x Vedic method at a glance: the context of modern overwhelm; outcomes — energy, clarity, emotional balance, relationships, financial growth, spiritual fulfillment, purpose; the four steps Discover, Align, Transform, Elevate; and a community building a better world together.";

export function MethodPoster() {
  const [open, setOpen] = useState(false);

  // Escape closes; background scroll locks while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="View the 10x Vedic method poster full size"
        className="group relative block w-full rounded-2xl border border-[#FF9933]/20 bg-white shadow-md overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8860D]"
      >
        <Image
          src={SRC}
          alt={ALT}
          width={1536}
          height={1024}
          sizes="(max-width: 1024px) 100vw, 960px"
          className="w-full h-auto"
          loading="lazy"
        />
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#0F172A]/80 px-3 py-1.5 text-xs font-medium text-white opacity-90 group-hover:opacity-100">
          <Expand className="w-3.5 h-3.5" /> Tap to enlarge
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="10x Vedic method poster"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="w-5 h-5" />
          </button>
          {/* Full-resolution image; pinch/scroll zoom stays native. */}
          <div
            className="max-h-full max-w-6xl overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SRC} alt={ALT} className="w-full h-auto rounded-lg" />
          </div>
        </div>
      )}
    </>
  );
}
