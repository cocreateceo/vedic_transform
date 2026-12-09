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
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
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
const DARK_BG = "radial-gradient(circle at 50% 40%, #1e1b4b, #050514)";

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
  const [phase, setPhase] = useState<Phase>("idle");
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

  const dark = definition.theme === "dark";
  const tPrimary = dark ? "text-white" : "text-[var(--color-text-primary)]";
  const tSecondary = dark ? "text-indigo-200/85" : "text-[var(--color-text-secondary)]";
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
      else if (!dark) audioRef.current?.playBell(2.5, 0.35);
    }
  }, [clearStoredRun, dark, definition.completionAudioSrc, audio]);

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
      id: "__reflect",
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

  /** Dark sessions live inside their gradient; light sessions render bare. */
  const shell = (node: ReactNode) =>
    dark ? (
      <div
        className="relative min-h-[540px] p-6 sm:p-8 rounded-2xl overflow-hidden flex flex-col justify-center"
        style={{ background: definition.background ?? DARK_BG }}
      >
        {node}
      </div>
    ) : (
      node
    );

  // â”€â”€ Screens â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  if (phase === "idle") {
    return shell(<SessionIntro {...intro} onBegin={() => setPhase("preparing")} />);
  }

  if (phase === "preparing") {
    return shell(
      <div className="flex flex-col items-center gap-7 py-10">
        <h3 className={cn("text-2xl font-bold", tPrimary)}>{definition.title}</h3>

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
                  "px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200",
                  variantId === v.id
                    ? "bg-gradient-to-r from-orange-700 to-amber-700 text-white shadow-lg shadow-orange-500/25"
                    : dark
                      ? "bg-white/10 text-white/85 border border-white/25 hover:bg-white/20"
                      : "bg-[var(--color-card-bg)] text-[var(--color-text-secondary)] hover:bg-orange-50 border border-[var(--color-border)]",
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
      <div className="flex flex-col items-center gap-6 py-12">
        <div className="w-full">
          <SessionPhaseRail items={railItems} dark={dark} />
        </div>
        {dark ? (
          <div className="w-20 h-20 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
            <Moon className="w-9 h-9 text-indigo-200" />
          </div>
        ) : (
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-2xl shadow-amber-500/30">
            <Sparkles className="w-12 h-12 text-white" />
          </div>
        )}
        <h3 className={cn("text-2xl font-bold", tPrimary)}>
          {definition.completionTitle ?? `${definition.title} complete`}
        </h3>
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
                  "text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2 py-2",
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
                <span className={cn("font-semibold", dark ? "text-indigo-200" : "text-amber-600")}>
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
                    <Link href="/dashboard/" className="site-btn site-btn-dark">
                      Return to Today
                    </Link>
                    <Link href="/journal/" className="site-btn site-btn-outline">
                      Open Journal
                    </Link>
                    <Link href="/mood/" className="site-btn site-btn-outline">
                      Log how you feel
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
  const activeSectionStepIndices = (activeSection?.presentStepIds ?? [])
    .map((id) => steps.findIndex((s) => s.id === id))
    .filter((i) => i >= 0);
  const showStepStrip = sectionShowsInternalProgress(activeSection);

  return shell(
    <div className="flex flex-col gap-5 py-4">
      {/* Compact header: step position + audio/caption controls */}
      <div className="flex items-center justify-between gap-3">
        <span className={cn("text-sm", tSecondary)}>
          {/* One count everywhere: the same numbering as the phase rail,
              which ends with the Reflect stage. */}
          {activeSectionIndex >= 0 ? (
            <>
              Step {activeSectionIndex + 1} of {railItems.length}
              {activeSection ? ` · ${activeSection.label}` : ""}
            </>
          ) : (
            <>Step {stepIndex + 1} of {steps.length}</>
          )}
          <span className="hidden sm:inline"> · {variant.label}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setVoiceOn((v) => {
                if (v) audioRef.current?.stopVoice();
                return !v;
              });
            }}
            aria-label={voiceOn ? "Mute voice guidance" : "Unmute voice guidance"}
            title="Voice guidance"
            className={controlChip}
          >
            {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          {definition.ambience && (
            <button
              onClick={() => setAmbienceOn((a) => !a)}
              aria-label={ambienceOn ? "Mute ambience" : "Unmute ambience"}
              title="Background ambience"
              className={controlChip}
            >
              {ambienceOn ? <Music className="w-4 h-4" /> : <Music2 className="w-4 h-4 opacity-40" />}
            </button>
          )}
          <button
            onClick={() => setCaptionsOn((c) => !c)}
            aria-label={captionsOn ? "Hide captions" : "Show captions"}
            title="Captions"
            className={controlChip}
          >
            {captionsOn ? <Captions className="w-4 h-4" /> : <CaptionsOff className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* The Session Phase Rail — macro-sections only; the stage below owns
          per-cycle and per-cue detail. Rail selections and Back share
          navigateToStep, so they can never disagree. */}
      <SessionPhaseRail items={railItems} dark={dark} onSelect={onSelectSection} />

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
          "p-6 sm:p-8",
          split
            ? "grid gap-6 sm:grid-cols-5 sm:items-center"
            : "min-h-[320px] flex flex-col items-center justify-center gap-5 text-center",
          dark ? "rounded-2xl bg-white/[0.06] border border-white/10" : "vedic-card",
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
        <h3 className={cn("text-2xl font-bold", tPrimary)}>{step.title}</h3>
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
          <p className={cn("max-w-md", tSecondary)}>{step.instruction}</p>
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

        {(step.type === "timer" || step.type === "silence" || step.type === "transition") && (
          <p
            className={cn(
              "font-bold tabular-nums",
              tPrimary,
              step.type === "silence" ? "text-3xl opacity-60" : "text-5xl",
            )}
          >
            {formatClock(remaining)}
          </p>
        )}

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
            dark ? "text-indigo-200" : "text-amber-700",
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
              "inline-flex items-center gap-1.5 text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded",
              dark ? "text-white/70" : "text-[var(--color-text-secondary)]",
            )}
          >
            <Play className="w-3 h-3" /> Replay guidance
          </button>
        )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-2">
        {/* A Back that can't go anywhere hides on phones; on desktop it
            stays as reserved space so the layout doesn't jump. */}
        <Button
          variant="outline"
          onClick={goBack}
          disabled={stepIndex === 0}
          className={cn(stepIndex === 0 && "hidden sm:inline-flex")}
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        <div className="flex items-center gap-2">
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
                  <SkipForward className="w-4 h-4" />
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
                  "text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2 py-2",
                  dark ? "text-white/60" : "text-[var(--color-text-secondary)]",
                )}
              >
                {step.skipLabel ?? "Continue without choosing"}
              </button>
            ) : step.skipLabel && step.skippable ? (
              <button
                onClick={() => advance(true)}
                className={cn(
                  "text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded px-2 py-2",
                  dark ? "text-white/60" : "text-[var(--color-text-secondary)]",
                )}
              >
                {step.skipLabel}
              </button>
            ) : null}
            </>
          )}
        </div>

        {/* Transcript drawer — entry-audio lines plus every timed cue of the
            chosen variant. Hidden entirely when there's nothing to read. */}
        {steps.some((s) => (s.cues?.length ?? 0) > 0 || s.enterAudioTranscript) && (
        <details className="relative">
          <summary
            className={cn("list-none cursor-pointer inline-flex", controlChip)}
            title="Transcript"
            aria-label="Show transcript"
          >
            <ListMusic className="w-4 h-4" />
          </summary>
          <div
            className={cn(
              "absolute right-0 bottom-full mb-2 w-72 max-h-64 overflow-y-auto rounded-2xl border p-4 shadow-xl z-20 text-left",
              dark
                ? "border-white/20 bg-[#141235]"
                : "border-[var(--color-border)] bg-[var(--color-card-bg)]",
            )}
          >
            <p className={cn("text-xs font-semibold uppercase tracking-wide mb-2", tSecondary)}>
              Transcript · {variant.label} ({formatClock(totalSeconds)})
            </p>
            {steps
              .filter((s) => (s.cues?.length ?? 0) > 0 || s.enterAudioTranscript)
              .map((s) => (
                <div key={s.id} className="mb-2">
                  <p className={cn("text-xs font-semibold", tPrimary)}>{s.title}</p>
                  {s.enterAudioTranscript && (
                    <p className={cn("text-xs", tSecondary)}>{s.enterAudioTranscript}</p>
                  )}
                  {(s.cues ?? []).map((c) => (
                    <p key={c.id} className={cn("text-xs", tSecondary)}>
                      <span className={cn("tabular-nums", dark ? "text-indigo-300" : "text-amber-700")}>
                        {formatClock(c.atSeconds)}
                      </span>{" "}
                      {c.text}
                    </p>
                  ))}
                </div>
              ))}
          </div>
        </details>
        )}
      </div>

      {/* Section-transition announcements for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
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

