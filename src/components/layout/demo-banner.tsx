"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { exitDemo, isDemoMode } from "@/lib/demo-mode";
import { SIGNUP_HREF } from "@/components/site/site-nav";

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/** Leaves the preview; a member who opened /demo gets their session back. */
export function leavePreview(): void {
  const restored = exitDemo();
  window.location.href = restored ? "/dashboard/" : "/";
}

export function DemoBanner() {
  const demo = useSyncExternalStore(subscribe, isDemoMode, () => false);
  if (!demo) return null;
  return (
    <div role="region" aria-label="Preview mode" className="bg-[#142832] text-white">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Eye className="h-4 w-4" aria-hidden="true" /> Preview
        </span>
        <span className="text-[#e9e4d6]">You&apos;re exploring a sample account. Nothing you do here is saved.</span>
        <span className="ml-auto flex items-center gap-2">
          <Link href={SIGNUP_HREF} onClick={() => exitDemo()} className="rounded-full bg-[#fff4df] px-4 py-1.5 font-semibold text-[#152833] hover:bg-white">
            Create my free account
          </Link>
          <button
            type="button"
            onClick={leavePreview}
            className="rounded-full border border-white/50 px-4 py-1.5 font-semibold hover:bg-white/10"
          >
            Exit preview
          </button>
        </span>
      </div>
    </div>
  );
}
