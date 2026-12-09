"use client";

import { apiFetch } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { LoadFailed, RecordsLoading } from "@/components/features/records/record-states";
import { InsightsPageClient } from "./insights-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function loadInsights() {
  const res = await apiFetch("/data/insights");
  const insights = res?.insights || [];
  return {
    insights: insights.map((i: any) => ({
      id: i.id,
      type: i.insightType as "pattern" | "strength" | "weakness" | "recommendation" | "milestone",
      category: i.category || undefined,
      title: i.title,
      description: i.description,
      data: i.data ? (typeof i.data === "string" ? JSON.parse(i.data) : i.data) : undefined,
      isNew: !i.isRead,
      createdAt: i.createdAt,
    })),
    unreadCount: insights.filter((i: any) => !i.isRead).length,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export default function InsightsPage() {
  const { state, retry } = useLoad(loadInsights);
  if (state.status === "loading") return <RecordsLoading label="your insights" />;
  if (state.status === "failed") {
    return <LoadFailed title="Insights" what="your insights" onRetry={retry} />;
  }
  return (
    <InsightsPageClient
      initialInsights={state.data.insights}
      unreadCount={state.data.unreadCount}
    />
  );
}
