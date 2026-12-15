"use client";

// /sessions is now two screens, not one.
//
// With no ?practice= it is the index: every practice, its duration, and what
// is already done today. With one, it is that practice and nothing else —
// a back link, the session, and no permanent chrome.
//
// What went: the page's own <h1>Guided Sessions</h1>, the sixteen-button tab
// strip (142–148px, three wrapped rows on a phone, on screen even while a
// timer ran), and the outer card that double-padded every session against the
// component's own padding. Between them they cost ~250px in every state.

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Play } from "lucide-react";
import { DemoStudio } from "@/components/features/demo/demo-studio";
import { demoLesson } from "@/components/features/demo/lessons";
import { parseTrainingReturnContext } from "@/lib/training-return-context";
import { TrainingReturnProvider } from "@/components/features/sessions/training-return-provider";
import { PracticeLibrary } from "@/components/features/sessions/library/practice-library";
import { sessionTabForParam } from "@/components/features/sessions/session-tabs";
import { PageContainer } from "@/components/layout/page-container";
import { libraryPractice } from "@/components/features/sessions/library/catalog";
import { PracticeStage } from "@/components/features/sessions/engine/practice-stage";

export default function SessionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [demoOpen, setDemoOpen] = useState(false);
  const tab = sessionTabForParam(searchParams?.get("practice"));

  // Parsed through the central validator. Anything malformed — hand-edited
  // URLs, a missing step, an unknown chapter — comes back null and this
  // behaves as an ordinary Sessions visit.
  const trainingReturn = parseTrainingReturnContext(searchParams);

  if (!tab) {
    return (
      <PageContainer width="wide">
        <PracticeLibrary />
      </PageContainer>
    );
  }

  const ActiveComponent = tab.component;

  // Practices on the guided-session engine take the full-screen stage
  // themselves once past their intro. The bespoke ones (Yoga, Fasting,
  // Movement, Mantra…) run inside the same stage from the start.
  const practice = libraryPractice(tab.key ?? tab.slug);
  if (practice && !practice.definition) {
    return (
      <PracticeStage
        title={practice.name}
        onExit={() => router.push(trainingReturn?.originHref ?? "/sessions/")}
        exitLabel={trainingReturn ? "Back to chapter" : "Exit"}
      >
        {demoLesson(practice.token) && (
          <div className="mx-auto mb-4 flex w-full max-w-3xl justify-end">
            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#8fe3cf]/60 px-4 text-[15px] font-semibold text-[#bff3e6] transition hover:bg-white/10"
              data-testid="show-me-how"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Show me how
            </button>
          </div>
        )}
        {demoOpen && (
          <DemoStudio open token={practice.token} backLabel="Back to practice" onClose={() => setDemoOpen(false)} />
        )}
        <div className="stage-paper mx-auto w-full min-w-0 max-w-3xl overflow-x-hidden rounded-[22px] bg-[#fffefa] px-1 py-3 shadow-2xl sm:rounded-[26px] sm:p-8">
          <TrainingReturnProvider value={trainingReturn}>
            <ActiveComponent />
          </TrainingReturnProvider>
        </div>
      </PracticeStage>
    );
  }

  return (
    <PageContainer width="reading">
      {/* One back link, and it says where it goes. A learner sent here by a
          chapter returns to the chapter; everyone else returns to the index. */}
      {trainingReturn ? (
        <Link
          href={trainingReturn.originHref}
          className="mb-5 inline-flex items-center gap-2 rounded-xl border border-[#DAA520]/40 bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-2.5 text-sm font-semibold text-[#8B6914] transition-colors hover:border-[#DAA520]"
        >
          <ArrowLeft className="h-4 w-4" />
          {trainingReturn.label}
          <span className="font-normal text-[#B8860B]">
            · part of your learning cycle
          </span>
        </Link>
      ) : (
        <Link
          href="/sessions"
          className="mb-3 inline-flex min-h-[44px] w-fit items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[#B8860B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Practices
        </Link>
      )}

      {/* The provider is the only channel through which a session learns it
          was launched by Training. */}
      <TrainingReturnProvider value={trainingReturn}>
        <ActiveComponent />
      </TrainingReturnProvider>
    </PageContainer>
  );
}
