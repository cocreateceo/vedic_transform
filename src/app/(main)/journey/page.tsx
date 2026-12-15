"use client";

import { Suspense } from "react";
import { JourneyMap } from "@/components/features/today/journey-map";

export default function JourneyPage() {
  return (
    <Suspense fallback={null}>
      <JourneyMap />
    </Suspense>
  );
}
