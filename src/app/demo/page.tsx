"use client";

import { useEffect } from "react";
import { startDemo } from "@/lib/demo-mode";

/** Entry point for the read-only demo: seeds a demo session, then opens the
 *  dashboard with a full page load so AuthProvider hydrates from it. */
export default function DemoPage() {
  useEffect(() => {
    startDemo();
    window.location.replace("/dashboard/");
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FFFEF5] p-8 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Opening the 10x Vedic demo…</h1>
        <p className="mt-2 text-sm opacity-70">
          Read-only preview of the signed-in app. Nothing you do here is saved.
        </p>
        <noscript>
          <p className="mt-4">This demo needs JavaScript enabled.</p>
        </noscript>
      </div>
    </main>
  );
}
