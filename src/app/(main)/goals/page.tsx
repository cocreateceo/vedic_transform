"use client";

import { apiFetch } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { LoadFailed, NoJourneyYet, RecordsLoading } from "@/components/features/records/record-states";
import { PILLARS, TOTAL_JOURNEY_DAYS } from "@/constants/pillars";
import { GoalsPageClient } from "./goals-client";

export default function GoalsPage() {
  const { state, retry } = useLoad(loadGoals);

  if (state.status === "loading") return <RecordsLoading label="your goals" />;
  if (state.status === "failed") {
    return <LoadFailed title="Goals" what="your goals" onRetry={retry} />;
  }
  const data = state.data;
  if (!data.hasJourney) {
    return (
      <NoJourneyYet
        title="Goals"
        intro="Set and track your weekly transformation goals"
        unlocks="Weekly goals and focus pillars follow the plan's week numbers, so they open once day 1 is set. Each goal can name the pillar it supports."
      />
    );
  }

  return (
    <GoalsPageClient
      initialGoals={data.goals}
      goalsByWeek={data.goalsByWeek}
      focusPillarIds={data.focusPillarIds}
      allPillars={data.allPillars}
      pillarList={data.pillarList}
      currentWeek={data.currentWeek}
      totalWeeks={data.totalWeeks}
      stats={data.stats}
    />
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function loadGoals() {
        const [journeyData, goalsRes, focusRes, checkinsRes] = await Promise.all([
          apiFetch("/data/journey"),
          apiFetch("/data/goals"),
          apiFetch("/data/focus-pillars"),
          apiFetch("/data/checkin?all=true"),
        ]);

        const journey = journeyData?.journey;
        const hasJourney = !!journey;
        const goals = goalsRes?.goals || [];
        const focusPillars = focusRes?.focusPillars || [];
        const checkins = checkinsRes?.checkins || [];

        // Calculate current day and week
        const currentDay = journey
          ? Math.min(
              Math.floor(
                (new Date().getTime() - new Date(journey.startDate).getTime()) /
                  (1000 * 60 * 60 * 24)
              ) + 1,
              TOTAL_JOURNEY_DAYS
            )
          : 0;

        const currentWeek = Math.max(1, Math.ceil(currentDay / 7));
        const totalWeeks = Math.ceil(TOTAL_JOURNEY_DAYS / 7);

        // Sort goals
        goals.sort((a: any, b: any) => {
          if (b.weekNumber !== a.weekNumber) return b.weekNumber - a.weekNumber;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        // Pillars with stats
        const pillarsWithStats = PILLARS.map((pillar) => {
          // Match both the new shape (numeric pillarId + pillarSlug) and the
          // legacy shape where pillarId held the slug string.
          const completedDays = checkins.filter((c: any) =>
            c.pillarId === pillar.id ||
            c.pillarSlug === pillar.slug ||
            c.pillarId === pillar.slug
          ).length;
          const completionRate = currentDay > 0 ? Math.round((completedDays / currentDay) * 100) : 0;
          return {
            id: pillar.id,
            name: pillar.name,
            description: pillar.description,
            category: pillar.category,
            icon: "🎯",
            completionRate: Math.min(100, completionRate),
          };
        });

        // Stats
        const totalGoals = goals.length;
        const completedGoals = goals.filter((g: any) => g.isCompleted).length;

        const weeklyStats: Record<number, { total: number; completed: number }> = {};
        goals.forEach((g: any) => {
          if (!weeklyStats[g.weekNumber]) weeklyStats[g.weekNumber] = { total: 0, completed: 0 };
          weeklyStats[g.weekNumber].total++;
          if (g.isCompleted) weeklyStats[g.weekNumber].completed++;
        });

        const weeklyCompletion = Array.from({ length: currentWeek }, (_, i) => {
          const weekData = weeklyStats[i + 1];
          return weekData && weekData.total > 0
            ? Math.round((weekData.completed / weekData.total) * 100)
            : 0;
        });

        let streak = 0;
        for (let w = currentWeek; w >= 1; w--) {
          const weekData = weeklyStats[w];
          if (weekData && weekData.total > 0 && weekData.completed === weekData.total) {
            streak++;
          } else {
            break;
          }
        }

        const goalsByWeek: Record<number, any[]> = {};
        goals.forEach((g: any) => {
          if (!goalsByWeek[g.weekNumber]) goalsByWeek[g.weekNumber] = [];
          goalsByWeek[g.weekNumber].push(g);
        });

        const pillarList = PILLARS.map((p) => ({ id: p.id.toString(), name: p.name }));

        return {
          hasJourney,
          goals,
          goalsByWeek,
          focusPillarIds: focusPillars.map((fp: any) => fp.pillarId.toString()),
          allPillars: pillarsWithStats,
          pillarList,
          currentWeek,
          totalWeeks,
          stats: { totalGoals, completedGoals, streak, weeklyCompletion },
        };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

