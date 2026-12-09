"use client";

import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { LoadFailed, NoJourneyYet, RecordsLoading } from "@/components/features/records/record-states";
import { ReportsPageClient } from "./reports-client";

export default function ReportsPage() {
  const { user } = useAuth();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { state, retry } = useLoad<any>(() => apiFetch("/data/reports"));

  if (state.status === "loading") return <RecordsLoading label="your reports" />;
  if (state.status === "failed" || !state.data) {
    return <LoadFailed title="Reports" what="your reports" onRetry={retry} />;
  }
  const data = state.data;
  if (!data.journey) {
    return (
      <NoJourneyYet
        title="Reports"
        intro="Download and print your journey progress"
        unlocks="Your journey report, CSV export and, from day 48, your completion certificate are built from the check-ins you record during the plan."
      />
    );
  }

  return (
    <ReportsPageClient
      hasJourney
      currentDay={data.currentDay || 0}
      currentWeek={data.currentWeek || 1}
      stats={{
        totalCheckins: data.totalCheckins || 0,
        totalKarma: data.totalKarma || 0,
        currentStreak: data.streak?.currentStreak || 0,
        badgesEarned: data.badgesEarned || 0,
        completionRate: data.completionRate || 0,
      }}
      journeyStartDate={data.journeyStartDate || new Date().toISOString()}
      userName={user?.name || "Journey Traveler"}
      cycles={data.cycles || []}
    />
  );
}
