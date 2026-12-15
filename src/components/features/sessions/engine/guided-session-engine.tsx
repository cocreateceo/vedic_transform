"use client";

// The shared guided-session runtime.
//
// One engine, many practices: a SessionDefinition (see ./types) describes the
// steps, cues, and durations; this component runs any of them through the same
// predictable lifecycle:
//
//   idle → preparing → running (⇄ paused) → completing → completed
//
// The clock is anchored to Date.now() (see engine-core.elapsedSeconds), so a
// backgrounded tab or a sleeping device never desyncs the practice; cues that
// were missed while hidden fire once, together, with only the latest voiced.
//
// Dark practices (Sleep, Nidra, Sandhya) set definition.theme = "dark" and
// render light-on-gradient with a gentler completion — no bright celebration
// before bed. Practices with bespoke interactions (the Sandhya mala) keep
// them by passing `stepRenderers` keyed by step id.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PRACTICE_SERIF_CLASS } from "@/lib/practice-serif";
import { DemoStudio } from "@/components/features/demo/demo-studio";
import { demoLesson } from "@/components/features/demo/lessons";
import {
  PracticeStage,
  StageButton as Button,
  StagePlan,
  StageRing,
  type StagePlanItem,
} from "./practice-stage";
import {
  Captions,
  CaptionsOff,
  Check,
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Moon,
  Music,
  Music2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { apiFetch } from "@/lib/api";
import { SessionIntro, type SessionIntroContent } from "../session-intro";
import { MoodCheck, moodLabel, type MoodValue } from "../mood-check";
import { NextPracticeCta } from "../next-practice-cta";
import { useTrainingReturn } from "../training-return-provider";
import { isDemoMode } from "@/lib/demo-mode";
import { SIGNUP_HREF } from "@/components/site/site-nav";
import Link from "next/link";

const DEMO_GUEST = { signupHref: SIGNUP_HREF, signinHref: "/login/" };
import type { SessionCue, SessionDefinition, SessionStep } from "./types";
import { useAuth } from "@/context/auth-context";
import {
  breathPhaseAt,
  cueEnabledForVariant,
  cuesInWindow,
  elapsedSeconds,
  formatClock,
  isTimedStep,
  legacyResumeStorageKey,
  makeStoredRunEnvelope,
  resumeStorageKey,
  validateStoredRunEnvelope,
  variantTotalSeconds,
  type StoredRun,
} from "./engine-core";
import { activityForPractice } from "@domain/activities";
import { parseOccurrenceId } from "@domain/occurrence";
import { SessionAudio } from "./session-audio";
import { REFLECT_PLAN_ID, sessionPlan, timingLabel, variantTiming } from "../library/catalog";
import { SessionPhaseRail, type PhaseRailItem } from "./session-phase-rail";
import {
  canNavigateToSection,
  getSectionStatus,
  resolveSections,
  sectionIndexForStep,
  sectionShowsInternalProgress,
} from "./section-status";

type Phase = "idle" | "preparing" | "running" | "completing" | "completed";

/** Props a custom step component receives from the engine. A renderer on a
 *  `custom` step IS the stage; on a timed step it decorates the stage (e.g.
 *  Brahman's expanding rings above the countdown), driven by the clock. */
export interface StepRenderApi {
  advance: () => void;
  /** Navigate to the previous step (paused, voice stopped — same rules as
   *  the Back button). For guard screens like "Return to Set Intention". */
  goBack: () => void;
  paused: boolean;
  voiceOn: boolean;
  /** Seconds elapsed in the current step (0 for untimed steps). */
  elapsed: number;
  /** The step's duration, 0 when untimed. */
  durationSeconds: number;
  /** Current reflection/input values by step id (e.g. the committed
   *  intention shown during visualization). Private text — renderers must
   *  never log it, send it to analytics, or feed it to TTS. */
  answers: Record<string, string>;
  /** Values explicitly committed via each step's save action (same privacy
   *  rules as answers). Savor-style steps display THESE, never drafts. */
  committedValues: Record<string, string>;
}

export type StepRenderers = Record<string, ComponentType<StepRenderApi>>;

const TICK_MS = 250;
const STAGE_LINK_PRIMARY =
  "inline-flex min-h-[46px] items-center rounded-full bg-[#ffca7a] px-5 text-[15px] font-bold text-[#152f33] transition hover:bg-[#ffd796]";
const STAGE_LINK =
  "inline-flex min-h-[46px] items-center rounded-full border border-white/55 px-5 text-[15px] font-semibold text-white transition hover:bg-white/10";

function loadStoredRun(userScope: string, sessionId: string): StoredRun | null {
  try {
    const key = resumeStorageKey(userScope, sessionId);
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const run = validateStoredRunEnvelope(
      JSON.parse(raw),
      userScope,
      sessionId,
      Date.now(),
    );
    // Any failed check (owner mismatch, wrong session, bad schema, stale)
    // deletes the record — and its contents are never logged.
    if (!run) localStorage.removeItem(key);
    return run;
  } catch {
    return null;
  }
}

export function GuidedSessionEngine({
  definition,
  intro,
  stepRenderers,
  prepareExtras,
  guest: guestProp,
  initialDurationId,
}: {
  definition: SessionDefinition;
  intro: SessionIntroContent;
  stepRenderers?: StepRenderers;
  /** Extra controls on the preparing screen (pattern pickers, guidance
   *  levels, safety copy) between duration choice and the mood check. */
  prepareExtras?: ReactNode;
  /** Signed-out sample run (public /practice pages). Nothing is sent to the
   *  API and nothing is stored; completion shows an invitation to create an
   *  account instead of a recorded check-in. */
  guest?: { signupHref: string; signinHref: string };
  /** Duration preselected on this entry point (a "5-minute" page passes "5"). */
  initialDurationId?: string;
}) {
  // The /demo preview has no account either: run it like a guest so the
  // seal never fails against the API and the receipt says nothing was saved.
  const [demo] = useState(() => isDemoMode());
  const guest = guestProp ?? (demo ? DEMO_GUEST : undefined);
  const trainingReturn = useTrainingReturn();
  const router = useRouter();
  // ?start=1 comes from the library's setup dialog, which already showed
  // what the intro screen would: go straight to the session's set-up.
  const startParam = useSearchParams().get("start");
  const [phase, setPhase] = useState<Phase>(() => (startParam === "1" ? "preparing" : "idle"));
  // A link can preselect a duration (?duration=5 from a "5-minute" offer);
  // anything that isn't one of this practice's variants falls back.
  const initialDuration = useSearchParams().get("duration");
  const [variantId, setVariantId] = useState(() =>
    initialDuration && definition.durationVariants.some((v) => v.id === initialDuration)
      ? initialDuration
      : (initialDurationId ?? definition.defaultDurationId),
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [stepElapsed, setStepElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [caption, setCaption] = useState<SessionCue | null>(null);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [ambienceOn, setAmbienceOn] = useState(true);
  const [count, setCount] = useState(0);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [skippedIds, setSkippedIds] = useState<Set<string>>(new Set());
  // Values actually saved via the step's primary action. Drafts (answers)
  // are never journaled; only these are.
  const [committedValues, setCommittedValues] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [moodBefore, setMoodBefore] = useState<MoodValue | null>(null);
  const [moodAfter, setMoodAfter] = useState<MoodValue | null>(null);
  const [karmaAwarded, setKarmaAwarded] = useState<number | null>(null);
  const [sealed, setSealed] = useState(false);
  const [sealState, setSealState] = useState<
    "idle" | "sealing" | "error" | "conflict"
  >("idle");
  // Stable per-run identity for server idempotency keys. Survives refresh
  // via StoredRun; never regenerated during restoration.
  const runIdRef = useRef<string>("");
  // What this run fulfils. From the URL on a fresh start (?activity=,
  // ?occ=, or derived from ?practice=), from StoredRun on resume.
  const searchParams = useSearchParams();
  const prescriptionRef = useRef<{ activityId: string | null; occurrenceId: string | null }>({
    activityId: null,
    occurrenceId: null,
  });
  // Per-request success tracking so a Retry only re-sends what failed —
  // no duplicate journal records.
  const sealDoneRef = useRef<Set<string>>(new Set());
  const [storedRun, setStoredRun] = useState<StoredRun | null>(null);
  const [practicedSeconds, setPracticedSeconds] = useState(0);
  // One restrained live-region line per section transition — never per
  // second, never per animation frame.
  const [announcement, setAnnouncement] = useState("");

  // Clock anchors — refs, not state: they change on pause/resume, not per tick.
  const accumulatedRef = useRef(0);
  const resumedAtRef = useRef<number | null>(null);
  const prevElapsedRef = useRef(0);
  const firedRef = useRef<Set<string>>(new Set());
  const totalPracticedRef = useRef(0);
  const checkinFiredRef = useRef(false);
  const audioRef = useRef<SessionAudio | null>(null);
  // Transition lock: holds the step id an advance originated from. A second
  // activation from the same step — pointer, keyboard repeat, or touch — is
  // ignored until the engine has actually moved on. Cleared on arrival.
  const pendingAdvanceFromRef = useRef<string | null>(null);
  const voiceOnRef = useRef(voiceOn);
  useEffect(() => {
    voiceOnRef.current = voiceOn;
  }, [voiceOn]);

  // Storage scope: the authenticated user's immutable id. While auth is
  // loading there is NO scope — no reads, no writes, no legacy fallback.
  const { user, isLoading: authLoading } = useAuth();
  const userScope = !authLoading && user ? (user as { id: string }).id : null;
  const userScopeRef = useRef<string | null>(null);
  // Storage generation: incremented at every auth boundary so any stale
  // handler (pause, pagehide, beforeunload, queued callback) scheduled
  // under an earlier identity can never write — even for the same user id
  // after a sign-out/sign-in cycle.
  const scopeGenRef = useRef(0);
  useEffect(() => {
    // Auth boundary (remote sign-out, account switch, revocation — all
    // arrive here as a resolved user change; a same-user token refresh
    // keeps the same id and changes nothing): one central reset that
    // purges EVERY private value from memory and the DOM, stops media,
    // and returns the engine to idle before the new identity renders.
    if (userScopeRef.current && userScopeRef.current !== userScope) {
      scopeGenRef.current += 1;
      setAnswers({});
      setCommittedValues({});
      setCompletedIds(new Set());
      setSkippedIds(new Set());
      setStoredRun(null);
      setCaption(null);
      setAnnouncement("");
      setMoodBefore(null);
      setMoodAfter(null);
      setSealed(false);
      setSealState("idle");
      sealDoneRef.current = new Set();
      setStepIndex(0);
      setPaused(false);
      setPhase("idle");
      audioRef.current?.stopVoice();
      audioRef.current?.stopAmbience();
    }
    userScopeRef.current = userScope;
  }, [userScope]);

  // Bedtime sessions (Sleep, Nidra, Sandhya…) finish gently — no bell, no
  // bright celebration.
  const bedtime = definition.theme === "dark";
  // Everything past the intro runs on the night-teal stage, so it renders
  // light-on-dark whatever the session's theme.
  const staged = phase !== "idle";
  const dark = bedtime || staged;
  const tPrimary = dark ? "text-white" : "text-[var(--color-text-primary)]";
  const tSecondary = dark ? "text-[#d3ddd9]" : "text-[var(--color-text-secondary)]";
  const controlChip = dark
    ? "p-2 rounded-lg border border-white/25 text-white/85 hover:bg-white/10"
    : "p-2 rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-orange-50";

  const variant = useMemo(
    () =>
      definition.durationVariants.find((v) => v.id === variantId) ??
      definition.durationVariants[0],
    [definition, variantId],
  );
  const steps = variant.steps;
  const step: SessionStep | undefined = steps[stepIndex];
  const timed = step ? isTimedStep(step) : false;
  const stepDuration = step?.durationSeconds ?? 0;

  const audio = useCallback(() => {
    if (!audioRef.current) audioRef.current = new SessionAudio();
    return audioRef.current;
  }, []);

  useEffect(() => () => audioRef.current?.dispose(), []);

  useEffect(() => {
    if (!userScope) return; // auth loading or signed out: no restore
    // Legacy unscoped records can't prove their owner — delete unread.
    try {
      localStorage.removeItem(legacyResumeStorageKey(definition.id));
    } catch {}
    setStoredRun(loadStoredRun(userScope, definition.id));
  }, [definition.id, userScope]);

  const clearStoredRun = useCallback(() => {
    try {
      if (userScope)
        localStorage.removeItem(resumeStorageKey(userScope, definition.id));
    } catch {}
    setStoredRun(null);
  }, [definition.id, userScope]);

  const persistRun = useCallback(() => {
    // Capture scope AND generation; if either moved by the time this
    // executes (or there is no scope), the private draft is NOT written —
    // a stale lifecycle handler can never recreate a purged run.
    const scope = userScope;
    const gen = scopeGenRef.current;
    if (!scope || userScopeRef.current !== scope || scopeGenRef.current !== gen)
      return;
    try {
      const run: StoredRun = {
        variantId: variant.id,
        stepIndex,
        stepAccumulated: elapsedSeconds(
          Date.now(),
          accumulatedRef.current,
          resumedAtRef.current,
        ),
        moodBefore,
        savedAtMs: Date.now(),
        checked: Array.from(checked),
        count,
        answers,
        committedValues,
        sealDone: Array.from(sealDoneRef.current),
        runId: runIdRef.current || undefined,
        activityId: prescriptionRef.current.activityId ?? undefined,
        occurrenceId: prescriptionRef.current.occurrenceId ?? undefined,
      };
      localStorage.setItem(
        resumeStorageKey(scope, definition.id),
        JSON.stringify(makeStoredRunEnvelope(scope, definition.id, run)),
      );
    } catch {}
  }, [definition.id, variant.id, stepIndex, moodBefore, checked, count, answers, committedValues, userScope]);

  // A refresh mid-practice should offer Resume, not lose the run.
  useEffect(() => {
    if (phase !== "running") return;
    window.addEventListener("beforeunload", persistRun);
    return () => window.removeEventListener("beforeunload", persistRun);
  }, [phase, persistRun]);

  const resetStepClock = useCallback((startRunning: boolean) => {
    accumulatedRef.current = 0;
    resumedAtRef.current = startRunning ? Date.now() : null;
    prevElapsedRef.current = 0;
    firedRef.current = new Set();
    setStepElapsed(0);
    setCaption(null);
    setCount(0);
    setChecked(new Set());
  }, []);

  const enterStep = useCallback(
    (index: number) => {
      setStepIndex(index);
      // Timed steps run immediately; untimed steps wait for the user.
      resetStepClock(isTimedStep(steps[index]) && !paused);
    },
    [steps, paused, resetStepClock],
  );

  const finishSession = useCallback(() => {
    totalPracticedRef.current += elapsedSeconds(
      Date.now(),
      accumulatedRef.current,
      resumedAtRef.current,
    );
    audioRef.current?.stopVoice();
    audioRef.current?.stopAmbience();
    // The scoped StoredRun survives until the journal write SUCCEEDS at
    // seal — a failed submission must not cost the user their words.
    setPracticedSeconds(totalPracticedRef.current);
    setPhase("completing");
    // A completion voice when the session has one; otherwise a soft bell —
    // skipped for dark (bedtime) sessions.
    if (voiceOnRef.current) {
      if (definition.completionAudioSrc) audio().playVoice(definition.completionAudioSrc);
      else if (!bedtime) audioRef.current?.playBell(2.5, 0.35);
    }
  }, [clearStoredRun, bedtime, definition.completionAudioSrc, audio]);

  const advance = useCallback(
    // valueOverride replaces the step's draft at commit time — the choice
    // steps' "continue without choosing" passes "" so a stale selection
    // can never ride along through React's async state.
    (markSkipped = false, valueOverride?: string) => {
      // Real idempotence: reject any advance that originates from a step
      // that already has one in flight. State, not a time window.
      const fromStepId = steps[stepIndex]?.id ?? null;
      if (pendingAdvanceFromRef.current === fromStepId && fromStepId !== null) return;
      pendingAdvanceFromRef.current = fromStepId;
      // Bank the practiced time of the step we're leaving, and record how it
      // ended — the phase rail reads these to style its sections.
      totalPracticedRef.current += elapsedSeconds(
        Date.now(),
        accumulatedRef.current,
        resumedAtRef.current,
      );
      const leaving = steps[stepIndex];
      // A section-scoped skip resolves every step of the section as
      // skipped and jumps past it entirely.
      const sectionSkip = markSkipped && leaving?.skipScope === "section";
      const section = sectionSkip
        ? resolveSections(variant.sections ?? definition.sections, steps).find(
            (s) => s.presentStepIds.includes(leaving.id),
          )
        : undefined;
      const skipIds = section?.presentStepIds ?? (leaving ? [leaving.id] : []);
      let targetIndex = stepIndex + 1;
      if (section) {
        targetIndex =
          Math.max(...skipIds.map((id) => steps.findIndex((s) => s.id === id))) + 1;
      }
      // Steps that require SOMETHING committed to be meaningful (Savor with
      // nothing to savor) resolve as skipped on arrival — no empty timer.
      // Includes the value being committed right now (state is async).
      const effCommitted: Record<string, string> = { ...committedValues };
      if (!markSkipped && leaving?.journalField)
        effCommitted[leaving.id] = answers[leaving.id] ?? "";
      while (targetIndex < steps.length) {
        const t = steps[targetIndex];
        if (
          t.autoSkipIfNoneCommitted?.length &&
          !t.autoSkipIfNoneCommitted.some((id) => !!effCommitted[id]?.trim())
        ) {
          skipIds.push(t.id);
          setSkippedIds((prev) => new Set(prev).add(t.id));
          targetIndex += 1;
        } else break;
      }
      if (leaving) {
        let invalidated = false;
        if (!markSkipped && (leaving.journalField || leaving.type === "choice")) {
          const value = valueOverride ?? answers[leaving.id] ?? "";
          if (valueOverride !== undefined)
            setAnswers((a) => ({ ...a, [leaving.id]: valueOverride }));
          const prevCommitted = committedValues[leaving.id];
          // Re-saving a CHANGED value resets the steps that depended on the
          // old one (normalized comparison — an unchanged save resets
          // nothing). E.g. a new intention invalidates its visualization.
          if (
            prevCommitted !== undefined &&
            prevCommitted.trim() !== value.trim() &&
            leaving.invalidatesOnChange?.length
          ) {
            invalidated = true;
            const clear = new Set(leaving.invalidatesOnChange);
            setCompletedIds((prev) => new Set([...prev].filter((id) => !clear.has(id))));
            setSkippedIds((prev) => new Set([...prev].filter((id) => !clear.has(id))));
          }
          setCommittedValues((prev) => ({ ...prev, [leaving.id]: value }));
        }
        if (markSkipped) setSkippedIds((prev) => new Set([...prev, ...skipIds]));
        else setCompletedIds((prev) => new Set(prev).add(leaving.id));
        const next = steps[targetIndex];
        setAnnouncement(
          markSkipped
            ? `${section ? section.label : leaving.title} skipped. You can return to it later.`
            : invalidated
              ? (leaving.invalidateAnnouncement ??
                `${leaving.title} updated. Repeat the steps that depend on it.`)
              : `${leaving.title} completed.${next ? ` Moving to ${next.title}.` : ""}`,
        );
      }
      if (targetIndex >= steps.length) {
        finishSession();
        return;
      }
      enterStep(targetIndex);
      // Forward arrival is the one path that speaks a step's entry clip —
      // revisits and resumes re-enter paused and stay silent.
      const arrived = steps[targetIndex];
      if (arrived?.enterAudioSrc && voiceOnRef.current)
        audio().playVoice(arrived.enterAudioSrc);
    },
    [stepIndex, steps, enterStep, finishSession, audio, definition.sections, variant.sections, answers, committedValues],
  );

  /** Shared navigation for Back and rail selections: voice stops, the clock
   *  does NOT restart on its own — a timed step re-entered this way waits
   *  for an explicit Resume. */
  const navigateToStep = useCallback((index: number) => {
    audioRef.current?.stopVoice();
    setPaused(true);
    setStepIndex(index);
    resetStepClock(false);
  }, [resetStepClock]);

  const goBack = useCallback(() => {
    if (stepIndex === 0) return;
    navigateToStep(stepIndex - 1);
  }, [stepIndex, navigateToStep]);

  // Arriving anywhere (new step, new phase) releases the transition lock.
  useEffect(() => {
    pendingAdvanceFromRef.current = null;
  }, [stepIndex, phase]);

  // The tick: recompute elapsed from absolute time, fire crossed cues once.
  useEffect(() => {
    if (phase !== "running" || paused || !step) return;
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = elapsedSeconds(now, accumulatedRef.current, resumedAtRef.current);
      setStepElapsed(elapsed);

      const activeCues = step.cues?.filter((c) => cueEnabledForVariant(c, variant.id));
      const due = cuesInWindow(activeCues, prevElapsedRef.current, elapsed, firedRef.current);
      prevElapsedRef.current = elapsed;
      if (due.length > 0) {
        due.forEach((c) => firedRef.current.add(c.id));
        const latest = due[due.length - 1];
        setCaption(latest);
        if (voiceOnRef.current && latest.audioSrc) audio().playVoice(latest.audioSrc);
      }

      if (isTimedStep(step) && elapsed >= (step.durationSeconds ?? 0)) {
        // requireConfirm steps finish their clock and wait for the user's
        // explicit confirmation instead of auto-advancing.
        if (!step.requireConfirm) advance();
      }
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [phase, paused, step, advance, audio, variant.id]);

  // Ambience follows the running/paused state and its own toggle.
  useEffect(() => {
    if (phase === "running" && !paused && ambienceOn && definition.ambience) {
      audio().startAmbience(definition.ambience);
    } else {
      audioRef.current?.stopAmbience();
    }
  }, [phase, paused, ambienceOn, definition.ambience, audio]);

  const togglePause = useCallback(() => {
    if (paused) {
      resumedAtRef.current = Date.now();
      setPaused(false);
    } else {
      accumulatedRef.current = elapsedSeconds(
        Date.now(),
        accumulatedRef.current,
        resumedAtRef.current,
      );
      resumedAtRef.current = null;
      setPaused(true);
      audioRef.current?.stopVoice();
      persistRun();
    }
  }, [paused, persistRun]);

  // ── Show me how ────────────────────────────────────────────────────────
  // Opens the watch-only demonstration for the current step. The run pauses
  // first (which persists it); only "Back to practice" resumes, and only if
  // the demo was what paused it. The demo's own clock never advances the run.
  const [demoOpen, setDemoOpen] = useState(false);
  const pausedForDemoRef = useRef(false);
  const openDemo = useCallback(() => {
    pausedForDemoRef.current = phase === "running" && !paused;
    if (pausedForDemoRef.current) togglePause();
    setDemoOpen(true);
  }, [phase, paused, togglePause]);
  const closeDemo = useCallback(() => {
    setDemoOpen(false);
    pausedForDemoRef.current = false;
  }, []);
  const backFromDemo = useCallback(() => {
    setDemoOpen(false);
    if (pausedForDemoRef.current && phase === "running" && paused) togglePause();
    pausedForDemoRef.current = false;
  }, [phase, paused, togglePause]);

  // ── Transcript ─────────────────────────────────────────────────────────
  // Never an overlay on the stage: on lg it sits under the steps panel; on
  // small screens it's a sheet that covers the stage, so the practice pauses
  // while it's open (and resumes on close if the sheet paused it).
  const [transcriptMode, setTranscriptMode] = useState<null | "side" | "sheet">(null);
  const transcriptToggleRef = useRef<HTMLButtonElement | null>(null);
  const transcriptHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const pausedForTranscriptRef = useRef(false);
  const openTranscript = useCallback(() => {
    const side = window.matchMedia("(min-width: 1024px)").matches;
    pausedForTranscriptRef.current = false;
    if (!side && phase === "running" && !paused) {
      togglePause();
      pausedForTranscriptRef.current = true;
    }
    setTranscriptMode(side ? "side" : "sheet");
  }, [phase, paused, togglePause]);
  const closeTranscript = useCallback(() => {
    setTranscriptMode(null);
    if (pausedForTranscriptRef.current && phase === "running" && paused) togglePause();
    pausedForTranscriptRef.current = false;
    transcriptToggleRef.current?.focus();
  }, [phase, paused, togglePause]);
  useEffect(() => {
    if (transcriptMode) transcriptHeadingRef.current?.focus();
  }, [transcriptMode]);
  useEffect(() => {
    if (transcriptMode !== "sheet") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTranscript();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [transcriptMode, closeTranscript]);

  const startRun = useCallback(
    (resume: StoredRun | null) => {
      checkinFiredRef.current = false;
      totalPracticedRef.current = 0;
      // A resumed run keeps its seal ledger — successes from a crashed
      // seal are never re-sent. A fresh run starts clean.
      sealDoneRef.current = new Set(resume?.sealDone ?? []);
      runIdRef.current =
        resume?.runId ??
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `run-${Math.random().toString(36).slice(2)}`);
      // Every ?practice= token maps to exactly one activity, so the activity
      // is derived from the token; a separate ?activity= param is not read.
      const practice = searchParams?.get("practice") ?? null;
      const urlOcc = searchParams?.get("occ");
      const activityId = resume?.activityId ?? activityForPractice(practice)?.id ?? null;
      const parsedOcc = parseOccurrenceId(urlOcc);
      const occurrenceId =
        resume?.occurrenceId ??
        (parsedOcc && parsedOcc.activityId === activityId ? urlOcc! : null);
      prescriptionRef.current = { activityId, occurrenceId };
      setSealState("idle");
      setSealed(false);
      setKarmaAwarded(null);
      setMoodAfter(null);
      setPaused(false);
      setAnnouncement("");
      if (resume) {
        setVariantId(resume.variantId);
        if (resume.moodBefore) setMoodBefore(resume.moodBefore as MoodValue);
        // A step that requires another step's COMMITTED value (draft never
        // counts) cannot be resumed without it — re-enter that step instead
        // so no timer or audio starts on an invalid state.
        let resumeIndex = resume.stepIndex;
        const target = steps[resumeIndex];
        if (
          target?.requiresStepId &&
          !(resume.committedValues?.[target.requiresStepId] ?? "").trim()
        ) {
          const reqIdx = steps.findIndex((s) => s.id === target.requiresStepId);
          if (reqIdx >= 0) resumeIndex = reqIdx;
        }
        setStepIndex(resumeIndex);
        setCommittedValues(resume.committedValues ?? {});
        // Steps behind the resume point count as completed for the rail.
        setCompletedIds(new Set(steps.slice(0, resumeIndex).map((s) => s.id)));
        setSkippedIds(new Set());
        const banked = resumeIndex === resume.stepIndex ? resume.stepAccumulated : 0;
        accumulatedRef.current = banked;
        resumedAtRef.current = Date.now();
        prevElapsedRef.current = banked;
        firedRef.current = new Set();
        setStepElapsed(banked);
        setCaption(null);
        setCount(resume.count ?? 0);
        setChecked(new Set(resume.checked ?? []));
        if (resume.answers) setAnswers(resume.answers);
      } else {
        clearStoredRun();
        setStepIndex(0);
        setCompletedIds(new Set());
        setSkippedIds(new Set());
        resetStepClock(isTimedStep(steps[0]));
        // Start is a user gesture — the first step's entry clip may speak.
        if (steps[0]?.enterAudioSrc && voiceOnRef.current)
          audio().playVoice(steps[0].enterAudioSrc);
      }
      setPhase("running");
    },
    [steps, clearStoredRun, resetStepClock, audio, searchParams],
  );

  const sealSession = useCallback(async (withJournal = true) => {
    if (sealed || sealState === "sealing") return;
    if (guest) {
      // Sample run: there is no account to record it against.
      setPhase("completed");
      return;
    }
    setSealState("sealing");

    // Only COMMITTED values from completed (never skipped) steps are
    // journaled. One Gratitude response stays exactly one entry —
    // gratitude1 carries the full (possibly multiline) text, never split.
    const tasks: Array<{ key: string; send: () => Promise<unknown> }> = [];
    const thought: Record<string, string> = {};
    for (const s of steps) {
      if (!withJournal) break;
      // includeInPayload: false is a hard refusal — even a step that
      // (wrongly) carried a journalField could never be sent.
      if (s.includeInPayload === false) continue;
      if (!s.journalField || !completedIds.has(s.id)) continue;
      const text = committedValues[s.id]?.trim();
      if (!text) continue;
      // Thought-reset and positional gratitude fields collect into single
      // structured requests below.
      if (s.journalField.startsWith("thought")) {
        thought[s.journalField] = text;
        continue;
      }
      if (/^gratitude[123]$/.test(s.journalField)) continue;
      const body =
        s.journalField === "gratitude"
          ? { type: "gratitude", gratitude1: text, gratitude2: null, gratitude3: null }
          : { type: "intention", intentionText: text };
      tasks.push({
        key: `journal:${s.id}`,
        send: () =>
          apiFetch("/data/journal", {
            method: "POST",
            headers: { "Idempotency-Key": `${runIdRef.current}:${s.journalField}` },
            body: JSON.stringify(body),
          }),
      });
    }
    // Positional standalone gratitude: skipped prompts keep their exact
    // field null — values are never compacted forward, newlines intact.
    const positional = (field: string): string | null => {
      const s = steps.find((x) => x.journalField === field);
      if (!s || !completedIds.has(s.id)) return null;
      return committedValues[s.id]?.trim() ? committedValues[s.id] : null;
    };
    if (withJournal && steps.some((s) => /^gratitude[123]$/.test(s.journalField ?? ""))) {
      const g1 = positional("gratitude1");
      const g2 = positional("gratitude2");
      const g3 = positional("gratitude3");
      if (g1 || g2 || g3) {
        tasks.push({
          key: "journal:standalone-gratitude",
          send: () =>
            apiFetch("/data/journal", {
              method: "POST",
              headers: {
                "Idempotency-Key": `${runIdRef.current}:standalone-gratitude`,
              },
              body: JSON.stringify({
                type: "standalone-gratitude",
                schemaVersion: 1,
                variantId: variant.id,
                gratitude1: g1,
                gratitude2: g2,
                gratitude3: g3,
              }),
            }),
        });
      }
    }
    if (thought.thoughtOriginal && thought.thoughtReframe) {
      tasks.push({
        key: "journal:thought-reset",
        send: () =>
          apiFetch("/data/journal", {
            method: "POST",
            headers: { "Idempotency-Key": `${runIdRef.current}:thought-reset` },
            body: JSON.stringify({
              type: "thought-reset",
              originalThought: thought.thoughtOriginal,
              balancedReframe: thought.thoughtReframe,
              nextAction: thought.thoughtAction ?? null,
            }),
          }),
      });
    }
    if (definition.pillarSlug) {
      tasks.push({
        key: "checkin",
        send: () =>
          apiFetch("/data/checkin", {
            method: "POST",
            headers: { "Idempotency-Key": `${runIdRef.current}:checkin` },
            body: JSON.stringify({
              pillarSlug: definition.pillarSlug,
              durationMinutes: Math.max(1, Math.round(totalPracticedRef.current / 60)),
              moodBefore: moodLabel(moodBefore),
              moodAfter: moodLabel(moodAfter),
              ...(prescriptionRef.current.activityId
                ? {
                    activityId: prescriptionRef.current.activityId,
                    occurrenceId: prescriptionRef.current.occurrenceId ?? undefined,
                    runId: runIdRef.current,
                  }
                : {}),
            }),
          }).then((res) => setKarmaAwarded(res?.karmaAwarded ?? 0)),
      });
    }

    let failed = false;
    let conflict = false;
    for (const task of tasks) {
      if (sealDoneRef.current.has(task.key)) continue; // retry sends only failures
      try {
        await task.send();
        sealDoneRef.current.add(task.key);
        // Persist the success marker BEFORE the next request, so a refresh
        // or crash mid-seal restores the ledger and never re-sends this.
        persistRun();
      } catch (e) {
        failed = true; // no payload details — never log private text
        // The server refused the key because it was already used with
        // DIFFERENT data — never auto-retried, never claimed as success.
        if (
          e &&
          typeof e === "object" &&
          "status" in e &&
          (e as { status: number }).status === 409
        )
          conflict = true;
      }
    }

    if (conflict) {
      setSealState("conflict");
      return;
    }
    if (failed) {
      // Everything is preserved: answers, committed values, and the
      // user-scoped StoredRun. The lock releases so Retry works.
      setSealState("error");
      return;
    }
    setSealState("idle");
    setSealed(true);
    checkinFiredRef.current = true;
    // Journal write succeeded — only now does the scoped draft go away.
    clearStoredRun();
    setPhase("completed");
  }, [steps, completedIds, committedValues, definition.pillarSlug, moodBefore, moodAfter, sealed, sealState, clearStoredRun, persistRun, variant.id, guest]);

  // â”€â”€ Phase rail â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const resolvedSections = useMemo(
    () => resolveSections(variant.sections ?? definition.sections, steps),
    [variant.sections, definition.sections, steps],
  );
  const activeSectionIndex = step ? sectionIndexForStep(resolvedSections, step.id) : -1;

  const railItems: PhaseRailItem[] = useMemo(() => {
    const inReflect = phase === "completing";
    const done = phase === "completed";
    // Past the last step, every real section sits behind the virtual
    // Reflect item — index length pushes them all into completed/skipped.
    const effectiveActive =
      inReflect || done ? resolvedSections.length : activeSectionIndex;
    const items: PhaseRailItem[] = resolvedSections.map((sec, i) => {
      const status = getSectionStatus(sec, i, effectiveActive, completedIds, skippedIds);
      return {
        id: sec.id,
        label: sec.label,
        shortLabel: sec.shortLabel,
        icon: sec.icon,
        status,
        canNavigate: phase === "running" && canNavigateToSection(status, sec),
      };
    });
    items.push({
      id: REFLECT_PLAN_ID,
      label: definition.reflectSectionLabel ?? "Reflect",
      icon: "sparkles",
      status: done ? "completed" : inReflect ? "active" : "disabled",
      canNavigate: false,
    });
    return items;
  }, [resolvedSections, activeSectionIndex, completedIds, skippedIds, phase, definition.reflectSectionLabel]);

  const onSelectSection = useCallback(
    (id: string) => {
      const sec = resolvedSections.find((s) => s.id === id);
      if (!sec) return;
      const idx = steps.findIndex((s) => s.id === sec.presentStepIds[0]);
      if (idx >= 0) navigateToStep(idx);
    },
    [resolvedSections, steps, navigateToStep],
  );

  // ── The stage ───────────────────────────────────────────────────────────
  // The side panel lists sessionPlan() — the same items, labels and timings
  // the library card and setup dialog count — with live status from the rail.
  const plan = useMemo(() => sessionPlan(definition, variant), [definition, variant]);
  const railById = new Map(railItems.map((item) => [item.id, item]));
  const planItems: StagePlanItem[] = plan.map((p) => {
    const rail = railById.get(p.id);
    return {
      id: p.id,
      label: p.name,
      status: rail?.status ?? "disabled",
      canNavigate: rail?.canNavigate ?? false,
      seconds: p.seconds,
    };
  });
  const { timedSeconds: runTotalSeconds, allTimed } = variantTiming(variant);
  const runElapsedSeconds =
    steps.slice(0, stepIndex).reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0) +
    Math.min(stepElapsed, stepDuration);
  const exitHref = guestProp
    ? "/practice/"
    : trainingReturn
      ? trainingReturn.originHref
      : "/sessions/";

  /** Save & exit: a running practice pauses first, which stores the run so
   *  the next visit offers Resume. */
  const exitStage = () => {
    if (phase === "running") {
      if (!paused) togglePause();
      else persistRun();
    }
    audioRef.current?.stopVoice();
    audioRef.current?.stopAmbience();
    router.push(exitHref);
  };

  const stageStatus =
    phase === "preparing"
      ? "Set up"
      : phase === "completing"
        ? "Reflect"
        : phase === "completed"
          ? "Complete"
          : // Only clock-driven steps have a known length: when some steps are
            // self-paced, say so rather than imply the run ends in N minutes.
            timingLabel(
              Math.max(0, runTotalSeconds - runElapsedSeconds),
              allTimed,
              true,
              runTotalSeconds > 0,
            );

  const shell = (node: ReactNode) => (
    <PracticeStage
      title={definition.title}
      status={stageStatus}
      onExit={exitStage}
      exitLabel={
        phase === "running" ? "Save & exit" : phase === "completed" ? "Close" : "Exit"
      }
      paused={paused}
    >
      {node}
    </PracticeStage>
  );

  // â”€â”€ Screens â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  if (phase === "idle") {
    return <SessionIntro {...intro} onBegin={() => setPhase("preparing")} />;
  }

  if (phase === "preparing") {
    return shell(
      <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center gap-7 rounded-[26px] border border-white/15 bg-[#0d2a33]/75 px-5 py-9 text-center backdrop-blur-md sm:px-10">
        <div>
          <p className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#ffca7a]">Before you begin</p>
          <h1 className={cn(PRACTICE_SERIF_CLASS, "mt-2 text-[36px] leading-tight tracking-[-0.03em] text-white sm:text-[44px]")}>
            {definition.title}
          </h1>
        </div>

        {storedRun && (
          <div
            className={cn(
              "w-full max-w-md rounded-2xl border p-4 text-center",
              dark ? "border-white/25 bg-white/10" : "border-amber-300 bg-amber-50",
            )}
          >
            <p className={cn("text-sm", dark ? "text-white/90" : "text-amber-800")}>
              You have a practice in progress —{" "}
              <span className="font-semibold">step {storedRun.stepIndex + 1}</span>,{" "}
              {formatClock(storedRun.stepAccumulated)} in.
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <Button size="sm" onClick={() => startRun(storedRun)}>
                <Play className="w-4 h-4 mr-1.5" /> Resume
              </Button>
              <Button size="sm" variant="outline" onClick={clearStoredRun}>
                Start over
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center gap-2">
          <p id="duration-label" className={cn("text-sm", tSecondary)}>How long today?</p>
          <div role="group" aria-labelledby="duration-label" className="flex flex-wrap items-center justify-center gap-2">
            {definition.durationVariants.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={variantId === v.id}
                onClick={() => setVariantId(v.id)}
                className={cn(
                  "min-h-[42px] rounded-full border px-5 text-[15px] font-medium transition-colors",
                  variantId === v.id
                    ? "border-[#ffca7a] bg-[#ffca7a] font-bold text-[#152f33]"
                    : "border-white/35 bg-white/5 text-white/90 hover:bg-white/15",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {prepareExtras}

        <MoodCheck
          value={moodBefore}
          onChange={setMoodBefore}
          prompt="Before you begin — how do you feel?"
          light={dark}
        />

        <Button size="lg" onClick={() => startRun(null)} className="min-w-[180px]">
          <Play className="w-5 h-5 mr-2" /> Start
        </Button>
      </div>,
    );
  }

  if (phase === "completing" || phase === "completed") {
    const minutes = Math.max(1, Math.round(practicedSeconds / 60));
    // A practice with no journalable steps completes — it never "seals words".
    const journalCapable = steps.some(
      (s) => s.journalField && s.includeInPayload !== false,
    );
    // Definition-label echo of one committed choice (e.g. "Your next
    // support: Rest briefly"). Fixed option labels only — never user text.
    const choiceNoteStep = definition.completionChoiceNote
      ? steps.find((s) => s.id === definition.completionChoiceNote!.stepId)
      : undefined;
    const choiceNoteValue = choiceNoteStep ? committedValues[choiceNoteStep.id] : "";
    const choiceNoteLabel = choiceNoteStep?.options?.find(
      (o) => o.id === choiceNoteValue,
    )?.label;
    return shell(
      <div className="mx-auto grid w-full max-w-[1180px] flex-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center">
      <div className="flex flex-col items-center gap-6 py-6 text-center">
        <div className="w-full lg:hidden">
          <SessionPhaseRail items={railItems} dark />
        </div>
        <p className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#ffca7a]">
          {phase === "completing" ? "A moment to reflect" : "Practice complete"}
        </p>
        {bedtime ? (
          <div className="w-20 h-20 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
            <Moon className="w-9 h-9 text-[#ffd796]" />
          </div>
        ) : (
          <StageRing progress={1} className="h-[170px] w-[170px] sm:h-[200px] sm:w-[200px]" />
        )}
        <h1 className={cn(PRACTICE_SERIF_CLASS, "text-[34px] leading-tight tracking-[-0.03em] text-white sm:text-[42px]")}>
          {definition.completionTitle ?? `${definition.title} complete`}
        </h1>
        <p className={cn("text-center max-w-md", tSecondary)}>
          {definition.completionText ??
            `You practiced for ${minutes} minute${minutes === 1 ? "" : "s"}. Take a breath before you return.`}
        </p>
        {definition.completionChoiceNote && choiceNoteLabel && (
          <p className={cn("text-sm", tSecondary)}>
            {definition.completionChoiceNote.prefix}{" "}
            <span className={cn("font-semibold", tPrimary)}>{choiceNoteLabel}</span>
          </p>
        )}

        {phase === "completing" ? (
          <div className="flex flex-col items-center gap-5 w-full max-w-md">
            {/* Review — exactly what sealing will journal. Private text
                renders here only; it never reaches logs or analytics. */}
            {steps.some(
              (s) => s.journalField && completedIds.has(s.id) && committedValues[s.id]?.trim(),
            ) && (
              <div
                className={cn(
                  "w-full rounded-2xl border p-4 text-left space-y-2",
                  dark ? "border-white/20 bg-white/[0.06]" : "border-[#DAA520]/40 bg-[#FFF9F3]",
                )}
              >
                <p className={cn("text-xs font-semibold uppercase tracking-wide", tSecondary)}>
                  Will be added to your journal
                </p>
                {steps
                  .filter(
                    (s) =>
                      s.journalField && completedIds.has(s.id) && committedValues[s.id]?.trim(),
                  )
                  .map((s) => (
                    <p key={s.id} dir="auto" className={cn("text-sm", tPrimary)}>
                      <span className={cn("font-semibold", tSecondary)}>{s.title}: </span>
                      {committedValues[s.id]}
                    </p>
                  ))}
                {skippedIds.size > 0 && (
                  <p className={cn("text-xs", tSecondary)}>
                    Skipped steps are not journaled.
                  </p>
                )}
              </div>
            )}
            <MoodCheck
              value={moodAfter}
              onChange={setMoodAfter}
              prompt="How do you feel now?"
              light={dark}
            />
            {sealState === "error" && (
              <p className="text-sm text-red-600 text-center" role="alert">
                {journalCapable
                  ? "Your words are still here, but they could not be saved. Try again."
                  : "Your practice could not be recorded, but nothing is lost. Try again."}
              </p>
            )}
            {sealState === "conflict" && (
              <p className="text-sm text-amber-700 text-center" role="alert">
                This routine changed after part of it was already saved. Your
                words are still here. Review the entries before trying again.
              </p>
            )}
            {/* Nothing committed + an explicit no-save path: never send an
                all-null journal request — completing IS the action. */}
            {!steps.some(
              (s) => s.journalField && completedIds.has(s.id) && committedValues[s.id]?.trim(),
            ) && definition.completeWithoutSaveLabel ? (
              <>
                <p className={cn("text-sm text-center", tSecondary)}>
                  No entries are ready to save. You can return to a prompt from
                  the rail, or complete without saving.
                </p>
                <Button
                  size="lg"
                  onClick={() => sealSession(false)}
                  disabled={sealState === "sealing"}
                  className="min-w-[200px]"
                >
                  {sealState === "sealing"
                    ? "Completing…"
                    : definition.completeWithoutSaveLabel}
                </Button>
              </>
            ) : (
            <>
            <Button
              size="lg"
              onClick={() => sealSession()}
              disabled={sealState === "sealing"}
              className="min-w-[200px]"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {sealState === "sealing"
                ? journalCapable
                  ? "Sealing…"
                  : "Completing…"
                : sealState === "error"
                  ? "Retry"
                  : sealState === "conflict"
                    ? "Try Again"
                    : guest
                      ? "Finish practice"
                      : (definition.sealLabel ?? "Seal this session")}
            </Button>
            {definition.completeWithoutSaveLabel && sealState === "idle" && (
              <button
                onClick={() => sealSession(false)}
                className={cn(
                  "inline-flex min-h-[44px] items-center text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2",
                  dark ? "text-white/60" : "text-[var(--color-text-secondary)]",
                )}
              >
                {definition.completeWithoutSaveLabel}
              </button>
            )}
            </>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            {moodBefore && moodAfter && (
              <p className={tSecondary}>
                You moved from{" "}
                <span className={cn("font-semibold", tPrimary)}>
                  {moodLabel(moodBefore)}
                </span>{" "}
                to{" "}
                <span className={cn("font-semibold", dark ? "text-[#ffd796]" : "text-amber-600")}>
                  {moodLabel(moodAfter)}
                </span>
                .
              </p>
            )}
            {sealed && karmaAwarded !== null && karmaAwarded > 0 && (
              <p className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-medium">
                <Sparkles className="w-4 h-4" /> +{karmaAwarded} karma earned
              </p>
            )}
            {sealed && karmaAwarded === 0 && (
              <p className={cn("text-xs", dark ? "text-white/60" : "text-gray-500")}>
                Already checked in today — this practice is recorded.
              </p>
            )}
            {guest ? (
              <div
                className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 text-center"
                data-testid="guest-receipt"
              >
                <p className={cn("text-base font-semibold", tPrimary)}>
                  This sample practice was not saved.
                </p>
                <p className={cn("mt-2 text-sm leading-relaxed", tSecondary)}>
                  Create a free account to record each practice, keep your
                  streak and follow a daily plan across the 48-day Mandala.
                </p>
                <a href={guest.signupHref} className="site-btn site-btn-primary mt-5 w-full">
                  Create my free account
                </a>
                <p className={cn("mt-3 text-sm", tSecondary)}>
                  Already a member?{" "}
                  <a href={guest.signinHref} className="font-semibold underline underline-offset-4">
                    Sign in
                  </a>
                </p>
              </div>
            ) : (
              <>
                {definition.pillarSlug && (
                  <NextPracticeCta justCompletedPillarSlug={definition.pillarSlug} />
                )}
                {/* A chapter handoff already offers "back to chapter". */}
                {!trainingReturn && (
                  <div className="flex flex-wrap justify-center gap-3" data-testid="member-receipt-links">
                    <Link href="/dashboard/" className={STAGE_LINK_PRIMARY}>
                      Return to Today
                    </Link>
                    <Link href="/sessions/?tab=journal" className={STAGE_LINK}>
                      Practice journal
                    </Link>
                    <Link href="/sessions/" className={STAGE_LINK}>
                      All practices
                    </Link>
                  </div>
                )}
              </>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setPhase("preparing");
                setMoodBefore(null);
              }}
            >
              <RotateCcw className="w-4 h-4 mr-2" /> Practice again
            </Button>
          </div>
        )}
      </div>
      <aside className="hidden lg:block">
        <StagePlan items={planItems} progress={1} />
      </aside>
      </div>,
    );
  }

  // â”€â”€ Running â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  if (!step) return null;
  const remaining = Math.max(0, stepDuration - stepElapsed);
  const stepProgress = timed && stepDuration > 0 ? Math.min(1, stepElapsed / stepDuration) : 0;
  const totalSeconds = variantTotalSeconds(variant);
  const StepExtra = stepRenderers?.[step.id];
  const allChecked = step.type === "checklist" && (step.items ?? []).length === checked.size;
  const split = step.layout === "split" && !!StepExtra;
  // Internal progress is a property of the ACTIVE section: it appears only
  // while the user is inside a section spanning several engine steps, and
  // its segments represent that section's steps alone — the rail already
  // tells the whole-session story.
  const activeSection = resolvedSections[activeSectionIndex];
  // The demonstration for this practice, opened at the step matching the
  // current section (by name), else the section's position.
  const demoToken = (() => {
    const t = searchParams?.get("practice") ?? definition.id;
    return demoLesson(t) ? t : null;
  })();
  const demoStep = demoToken
    ? demoStepIndex(demoToken, [step.title, activeSection?.label], Math.max(activeSectionIndex, 0))
    : 0;
  const activeSectionStepIndices = (activeSection?.presentStepIds ?? [])
    .map((id) => steps.findIndex((s) => s.id === id))
    .filter((i) => i >= 0);
  const showStepStrip = sectionShowsInternalProgress(activeSection);

  // Plain timed steps get the mandala ring as their visual; steps with a
  // renderer keep it (the renderer IS their visual).
  const showRing =
    !StepExtra &&
    (step.type === "timer" ||
      step.type === "silence" ||
      step.type === "transition" ||
      step.type === "instruction");
  const soundToggle = (on: boolean) =>
    cn(
      "inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition",
      on ? "bg-white/10 text-[#ffd796]" : "text-white/70 hover:text-white",
    );
  // Entry-audio lines plus every timed cue of the chosen variant.
  const transcriptSteps = steps.filter((s) => (s.cues?.length ?? 0) > 0 || s.enterAudioTranscript);
  const hasTranscript = transcriptSteps.length > 0;
  const transcriptPanel = (scrollClass: string) => (
    <div id="session-transcript" className="text-left">
      <div className="mb-3 flex items-center gap-3">
        <h2
          id="session-transcript-title"
          ref={transcriptHeadingRef}
          tabIndex={-1}
          className="flex-1 text-[13px] font-semibold uppercase tracking-wide text-[#d3ddd9] focus:outline-none"
        >
          Transcript · {variant.label} ({formatClock(totalSeconds)})
        </h2>
        <button
          type="button"
          onClick={closeTranscript}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/40 px-4 text-[14px] font-semibold text-white hover:bg-white/10 focus-visible:outline-[3px] focus-visible:outline-[#db8632]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Close
        </button>
      </div>
      <div className={cn("overflow-y-auto pr-1", scrollClass)}>
        {transcriptSteps.map((s) => (
          <div key={s.id} className="mb-3" aria-current={s.id === step.id ? "step" : undefined}>
            <p className={cn("text-[14px] font-semibold", s.id === step.id ? "text-[#ffca7a]" : "text-white")}>
              {s.title}
            </p>
            {s.enterAudioTranscript && <p className="text-[14px] text-[#d3ddd9]">{s.enterAudioTranscript}</p>}
            {(s.cues ?? []).map((c) => (
              <p key={c.id} className="text-[14px] text-[#d3ddd9]">
                <span className="tabular-nums text-[#ffca7a]">{formatClock(c.atSeconds)}</span> {c.text}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  return shell(
    <div className="mx-auto grid w-full max-w-[1180px] flex-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center">
    <section className="flex min-w-0 flex-col gap-5">
      {/* One count everywhere: the same numbering as the steps panel,
          which ends with the Reflect stage. */}
      <p className="text-center text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#ffca7a]">
        {activeSectionIndex >= 0 ? (
          <>
            Step {activeSectionIndex + 1} of {plan.length}
            {activeSection ? <> <span aria-hidden="true" className="px-1.5">·</span> {activeSection.label}</> : ""}
          </>
        ) : (
          <>Step {stepIndex + 1} of {steps.length}</>
        )}
        <span className="hidden sm:inline">
          {" "}
          <span aria-hidden="true" className="px-1.5">·</span> {variant.label}
        </span>
      </p>

      {/* On small screens the steps panel becomes the compact rail.
          Rail selections and Back share navigateToStep, so they can never
          disagree. */}
      <div className="lg:hidden">
        <SessionPhaseRail items={railItems} dark onSelect={onSelectSection} />
      </div>

      {/* Thin internal progress — only while the ACTIVE section spans
          several engine steps, and only for those steps. */}
      {showStepStrip && (
      <div className="flex items-center gap-1 -mt-2" aria-hidden="true">
        {activeSectionStepIndices.map((i) => (
          <div
            key={steps[i].id}
            className={cn(
              "h-1 flex-1 rounded-full overflow-hidden",
              dark ? "bg-white/15" : "bg-[var(--color-border)]",
            )}
          >
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-300"
              style={{
                width:
                  i < stepIndex ? "100%" : i === stepIndex ? `${stepProgress * 100}%` : "0%",
              }}
            />
          </div>
        ))}
      </div>
      )}

      {/* Stage */}
      <div
        className={cn(
          "py-2",
          split
            ? "grid gap-6 sm:grid-cols-5 sm:items-center"
            : "min-h-[320px] flex flex-col items-center justify-center gap-5 text-center",
        )}
      >
        {split && StepExtra && (
          <div className="sm:col-span-2 flex items-center justify-center" aria-hidden="true">
            <StepExtra
              advance={advance}
              goBack={goBack}
              paused={paused}
              voiceOn={voiceOn}
              elapsed={stepElapsed}
              durationSeconds={stepDuration}
              answers={answers}
              committedValues={committedValues}
            />
          </div>
        )}
        <div
          className={
            split
              ? "sm:col-span-3 flex flex-col items-center sm:items-start gap-4 text-center sm:text-left"
              : "contents"
          }
        >
        {showRing && (
          <StageRing
            progress={stepProgress}
            className={step.type === "instruction" ? "h-[200px] w-[200px] sm:h-[240px] sm:w-[240px]" : undefined}
          />
        )}
        <h1
          className={cn(
            PRACTICE_SERIF_CLASS,
            "text-[34px] leading-tight tracking-[-0.03em] text-white sm:text-[44px]",
          )}
        >
          {step.title}
        </h1>
        {step.affirmation && (
          <blockquote
            className={cn(
              "w-full max-w-[540px] rounded-2xl border px-6 py-5 text-lg font-medium italic",
              dark
                ? "border-amber-300/30 bg-amber-300/10 text-amber-100"
                : "border-[#DAA520]/40 bg-[#FFF9F3] text-[#8B6914]",
            )}
          >
            &ldquo;{step.affirmation}&rdquo;
          </blockquote>
        )}
        {step.instruction && (
          <p className="max-w-[460px] text-[17px] leading-relaxed text-white/90">{step.instruction}</p>
        )}

        {demoToken && (
          <button
            type="button"
            onClick={openDemo}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#8fe3cf]/60 px-4 text-[15px] font-semibold text-[#bff3e6] transition hover:bg-white/10"
            data-testid="show-me-how"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Show me how
          </button>
        )}
        {demoToken && demoOpen && (
          <DemoStudio
            open
            token={demoToken}
            initialStep={demoStep}
            onClose={closeDemo}
            onBack={backFromDemo}
            backLabel="Back to practice"
            kicker="Your practice is paused"
          />
        )}

        {!split && StepExtra && (
          <StepExtra
            advance={advance}
            goBack={goBack}
            paused={paused}
            voiceOn={voiceOn}
            elapsed={stepElapsed}
            durationSeconds={stepDuration}
            answers={answers}
            committedValues={committedValues}
          />
        )}

        {(step.type === "timer" || step.type === "silence" || step.type === "transition") &&
          (showRing ? (
            <p className="text-[15px] tabular-nums text-white/85">
              {paused ? "Paused · " : ""}
              {formatClock(remaining)} left in step
            </p>
          ) : (
            <p
              className={cn(
                "font-bold tabular-nums",
                tPrimary,
                step.type === "silence" ? "text-3xl opacity-60" : "text-5xl",
              )}
            >
              {formatClock(remaining)}
            </p>
          ))}

        {step.type === "breathing" && step.breath && !StepExtra && (
          <BreathingStage
            elapsed={stepElapsed}
            pattern={step.breath}
            remaining={remaining}
            secondaryClass={tSecondary}
          />
        )}

        {step.type === "counter" && (
          <div className="flex flex-col items-center gap-4">
            <p className={cn("text-5xl font-bold tabular-nums", tPrimary)}>
              {count}
              {step.targetCount ? (
                <span className={cn("text-xl", tSecondary)}> / {step.targetCount}</span>
              ) : null}
            </p>
            <Button size="lg" onClick={() => setCount((c) => c + 1)} className="min-w-[160px]">
              Count
            </Button>
          </div>
        )}

        {step.type === "checklist" && (
          <div className="w-full max-w-xl flex flex-col gap-2 text-left">
            {(step.items ?? []).map((item, i) => {
              const isDone = checked.has(i);
              return (
                <button
                  key={item.label}
                  onClick={() =>
                    setChecked((prev) => {
                      const next = new Set(prev);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      return next;
                    })
                  }
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl transition text-left border",
                    dark
                      ? isDone
                        ? "bg-emerald-500/10 border-emerald-400/30"
                        : "bg-white/[0.06] border-white/15 hover:bg-white/10"
                      : isDone
                        ? "bg-emerald-50 border-emerald-300"
                        : "bg-[var(--color-card-bg)] border-[var(--color-border)] hover:bg-orange-50",
                  )}
                >
                  <span
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2",
                      isDone
                        ? "bg-emerald-500 border-emerald-500"
                        : dark
                          ? "border-white/30"
                          : "border-[var(--color-border)]",
                    )}
                  >
                    {isDone && <Check className="w-3 h-3 text-white" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={cn(
                        "block text-sm font-semibold",
                        tPrimary,
                        isDone && "line-through opacity-60",
                      )}
                    >
                      {item.label}
                    </span>
                    {item.detail && (
                      <span className={cn("block text-xs", tSecondary)}>{item.detail}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {step.type === "choice" && (
          <div
            role="group"
            aria-label={step.title}
            className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-2"
          >
            {(step.options ?? []).map((o) => {
              const selected = answers[step.id] === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    // Tapping the selected option deselects it — choosing
                    // is always reversible, never required.
                    setAnswers((a) => ({ ...a, [step.id]: selected ? "" : o.id }))
                  }
                  className={cn(
                    "min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors text-left",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
                    selected
                      ? "border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-500/15"
                      : dark
                        ? "border-white/20 bg-white/[0.06] text-white/85 hover:bg-white/10"
                        : "border-[var(--color-border)] bg-[var(--color-card-bg)] text-[var(--color-text-secondary)] hover:bg-orange-50",
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center",
                        selected
                          ? "border-orange-500 bg-orange-500"
                          : dark
                            ? "border-white/40"
                            : "border-[var(--color-border)]",
                      )}
                    >
                      {selected && <Check className="w-2.5 h-2.5 text-white" />}
                    </span>
                    {o.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {(step.type === "input" || step.type === "reflection") && (
          <textarea
            value={answers[step.id] ?? ""}
            onChange={(e) => setAnswers((a) => ({ ...a, [step.id]: e.target.value }))}
            onKeyDown={(e) => {
              // Ctrl/Cmd+Enter saves — but never during IME composition,
              // and never past the validation rule.
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                if (
                  !(
                    step.journalField &&
                    (step.skipLabel || step.requireText) &&
                    !(answers[step.id]?.trim())
                  )
                )
                  advance();
              }
            }}
            dir="auto"
            aria-label={step.title}
            placeholder={step.inputPlaceholder ?? "Write here…"}
            rows={3}
            className={cn(
              "w-full max-w-md px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none",
              dark
                ? "border-white/20 bg-white/10 text-white placeholder:text-white/40"
                : "border-[var(--color-border)] bg-[var(--color-card-bg)] text-[var(--color-text-primary)]",
            )}
          />
        )}

        {/* Synchronized caption for the latest cue. aria-live is the one,
            restrained announcement channel — never per-second. */}
        <p
          aria-live="polite"
          className={cn(
            "min-h-[1.5rem] text-sm italic transition-opacity duration-500 max-w-md",
            captionsOn && caption ? "opacity-100" : "opacity-0",
            dark ? "text-[#ffd796]" : "text-amber-700",
          )}
        >
          {captionsOn && caption ? caption.text : ""}
        </p>

        {/* Quiet manual replay for the step's entry guidance — never changes
            progress, always a user gesture, ducks ambience like any voice. */}
        {step.enterAudioSrc && (
          <button
            onClick={() => audio().playVoice(step.enterAudioSrc!)}
            aria-label={`Replay ${step.title} guidance`}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded",
              dark ? "text-white/70" : "text-[var(--color-text-secondary)]",
            )}
          >
            <Play className="w-3 h-3" /> Replay guidance
          </button>
        )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          variant="outline"
          onClick={goBack}
          disabled={stepIndex === 0}
          aria-label="Previous step"
          title="Previous step"
          className="!min-h-[50px] w-[50px] !px-0"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {timed &&
          step.requireConfirm &&
          stepElapsed >= (step.minSeconds ?? stepDuration) ? (
            <Button onClick={() => advance()} className="min-w-[160px]">
              {stepElapsed >= stepDuration
                ? (step.continueLabel ?? "Continue")
                : "Continue When Ready"}{" "}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : timed ? (
            <>
              {/* minSeconds WITHOUT requireConfirm: an early-continue floor.
                  The clock still auto-advances at the full duration. */}
              {step.minSeconds !== undefined &&
                stepElapsed >= step.minSeconds &&
                stepElapsed < stepDuration && (
                  <Button onClick={() => advance()} className="min-w-[160px]">
                    Continue When Ready <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                )}
              <Button
                variant={
                  step.minSeconds !== undefined && stepElapsed >= step.minSeconds
                    ? "outline"
                    : "primary"
                }
                onClick={togglePause}
                className="min-w-[120px]"
              >
                {paused ? (
                  <>
                    <Play className="w-4 h-4 mr-2" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 mr-2" /> Pause
                  </>
                )}
              </Button>
              {step.skippable && (
                <Button variant="outline" onClick={() => advance(true)} title="Skip this step">
                  Skip step <SkipForward className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </>
          ) : step.type === "custom" ? (
            // Custom steps drive their own advance through the render API;
            // offer Skip only when the definition marks them skippable.
            step.skippable ? (
              <Button variant="outline" onClick={() => advance(true)}>
                <SkipForward className="w-4 h-4 mr-2" /> Skip
              </Button>
            ) : null
          ) : (
            <>
            <Button
              onClick={() => advance()}
              className="min-w-[140px]"
              disabled={
                (step.type === "counter" &&
                  !!step.targetCount &&
                  count < step.targetCount &&
                  !step.skippable) ||
                (step.type === "checklist" && !allChecked && !step.skippable) ||
                // A journaled input can't save whitespace — only when a
                // visible skip path exists, so nobody gets trapped.
                (step.type === "input" &&
                  !!step.journalField &&
                  (!!step.skipLabel || !!step.requireText) &&
                  !(answers[step.id]?.trim())) ||
                // A choice primary needs a selection; the quiet
                // continue-without-choosing path is always available.
                (step.type === "choice" && !(answers[step.id]?.trim()))
              }
            >
              {step.continueLabel ? (
                <>
                  {step.continueLabel} <ChevronRight className="w-4 h-4 ml-1" />
                </>
              ) : stepIndex === steps.length - 1 ? (
                <>
                  Complete <Check className="w-4 h-4 ml-1" />
                </>
              ) : (
                <>
                  Continue <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
            {step.type === "choice" ? (
              // Resolves the step WITHOUT a selection — completed, never
              // styled or announced as a negative skip.
              <button
                onClick={() => advance(false, "")}
                className={cn(
                  "inline-flex min-h-[44px] items-center text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2",
                  dark ? "text-white/60" : "text-[var(--color-text-secondary)]",
                )}
              >
                {step.skipLabel ?? "Continue without choosing"}
              </button>
            ) : step.skipLabel && step.skippable ? (
              <button
                onClick={() => advance(true)}
                className={cn(
                  "inline-flex min-h-[44px] items-center text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2",
                  dark ? "text-white/60" : "text-[var(--color-text-secondary)]",
                )}
              >
                {step.skipLabel}
              </button>
            ) : null}
            </>
          )}
        </div>
      </div>

      {/* Sound row: voice, ambience, captions and the transcript. */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setVoiceOn((v) => {
              if (v) audioRef.current?.stopVoice();
              return !v;
            });
          }}
          aria-pressed={voiceOn}
          aria-label={voiceOn ? "Mute voice guidance" : "Unmute voice guidance"}
          title="Voice guidance"
          className={soundToggle(voiceOn)}
        >
          {voiceOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          Voice
        </button>
        {definition.ambience && (
          <button
            type="button"
            onClick={() => setAmbienceOn((a) => !a)}
            aria-pressed={ambienceOn}
            aria-label={ambienceOn ? "Mute ambience" : "Unmute ambience"}
            title="Background ambience"
            className={soundToggle(ambienceOn)}
          >
            {ambienceOn ? <Music className="h-4 w-4" aria-hidden="true" /> : <Music2 className="h-4 w-4" aria-hidden="true" />}
            Ambience
          </button>
        )}
        <button
          type="button"
          onClick={() => setCaptionsOn((c) => !c)}
          aria-pressed={captionsOn}
          aria-label={captionsOn ? "Hide captions" : "Show captions"}
          title="Captions"
          className={soundToggle(captionsOn)}
        >
          {captionsOn ? <Captions className="h-4 w-4" aria-hidden="true" /> : <CaptionsOff className="h-4 w-4" aria-hidden="true" />}
          Captions
        </button>

        {/* Transcript — opens beside the stage (lg) or as a sheet (small
            screens); never on top of the title, cue or controls. */}
        {hasTranscript && (
          <button
            ref={transcriptToggleRef}
            type="button"
            onClick={() => (transcriptMode ? closeTranscript() : openTranscript())}
            aria-expanded={!!transcriptMode}
            aria-controls="session-transcript"
            aria-label={transcriptMode ? "Hide transcript" : "Show transcript"}
            title="Transcript"
            className={soundToggle(!!transcriptMode)}
          >
            <ListMusic className="h-4 w-4" aria-hidden="true" />
            Transcript
          </button>
        )}
      </div>

      {/* Section-transition announcements for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
    <aside className="hidden lg:flex lg:flex-col lg:gap-4">
      <StagePlan
        items={planItems}
        onSelect={onSelectSection}
        progress={runTotalSeconds > 0 ? runElapsedSeconds / runTotalSeconds : undefined}
      />
      {transcriptMode === "side" && (
        <div className="rounded-[22px] border border-white/20 bg-[#0d2a33]/80 p-5 backdrop-blur-md">
          {transcriptPanel("max-h-[30vh]")}
        </div>
      )}
    </aside>
    {transcriptMode === "sheet" && (
      <div className="fixed inset-0 z-50 flex items-end">
        <div aria-hidden="true" className="absolute inset-0 bg-[#051e27]/70" onClick={closeTranscript} />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-transcript-title"
          onKeyDown={(e) => {
            // Only the close button is focusable inside: keep Tab here.
            if (e.key === "Tab") {
              e.preventDefault();
              (e.currentTarget.querySelector("button") as HTMLButtonElement | null)?.focus();
            }
          }}
          className="relative w-full rounded-t-[22px] border-t border-white/20 bg-[#0d2a33] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5"
        >
          {transcriptPanel("max-h-[65dvh]")}
        </div>
      </div>
    )}
    </div>,
  );
}

/** Animated inhale/hold/exhale guide. Respects reduced motion by holding the
 *  circle static and letting the phase word carry the rhythm. */
function BreathingStage({
  elapsed,
  pattern,
  remaining,
  secondaryClass,
}: {
  elapsed: number;
  pattern: NonNullable<SessionStep["breath"]>;
  remaining: number;
  secondaryClass: string;
}) {
  const { phase, cycleIndex } = breathPhaseAt(elapsed, pattern);
  const label =
    phase === "inhale" ? "Breathe in" : phase === "hold" ? "Hold" : phase === "exhale" ? "Breathe out" : "Rest";
  const scale = phase === "inhale" || phase === "hold" ? 1.25 : 1;
  const seconds =
    phase === "inhale"
      ? pattern.inhaleSeconds
      : phase === "hold"
        ? (pattern.holdSeconds ?? 0)
        : phase === "exhale"
          ? pattern.exhaleSeconds
          : (pattern.holdOutSeconds ?? 0);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center" style={{ height: 150 }}>
        <div
          className={cn(
            "w-28 h-28 rounded-full bg-gradient-to-br shadow-xl flex items-center justify-center",
            "motion-safe:transition-transform motion-safe:ease-in-out",
            phase === "inhale" || phase === "hold"
              ? "from-cyan-400 to-cyan-600"
              : "from-amber-400 to-amber-600",
          )}
          style={{
            transform: `scale(${scale})`,
            transitionDuration: `${seconds}s`,
          }}
        >
          <span className="text-white font-semibold text-sm">{label}</span>
        </div>
      </div>
      <p className={cn("text-sm", secondaryClass)}>
        Cycle {cycleIndex + 1} · {formatClock(remaining)} left
      </p>
    </div>
  );
}


/**
 * Which demonstration step matches the player's current step: an exact name
 * match, then a prefix or first-word match ("Breath" -> "Breath anchor"),
 * else the same position. Exported for tests.
 */
export function demoStepIndex(
  token: string,
  labels: (string | undefined)[],
  fallback: number,
): number {
  const lesson = demoLesson(token);
  if (!lesson) return 0;
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z ]/g, "").trim();
  const keys = labels.filter((x): x is string => !!x).map(norm).filter(Boolean);
  const names = lesson.steps.map((st) => norm(st.name));
  for (const k of keys) {
    const i = names.indexOf(k);
    if (i >= 0) return i;
  }
  for (const k of keys) {
    const i = names.findIndex(
      (n) => n.startsWith(k) || k.startsWith(n) || n.split(" ")[0] === k.split(" ")[0],
    );
    if (i >= 0) return i;
  }
  return Math.min(Math.max(fallback, 0), lesson.steps.length - 1);
}
