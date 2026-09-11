// Shared data model for the GuidedSessionEngine.
//
// A session is a SessionDefinition: duration variants, each a list of steps,
// each step optionally carrying timed voice/text cues. All practice content —
// scripts, timings, audio paths — lives in definitions/*.ts files, never
// inside UI components, so a practice can be rewritten without touching the
// engine and the engine can be tested without any practice.

import type { PillarSlug } from "@/constants/pillars";

export type CueTone = "instruction" | "transition" | "encouragement" | "closing";

export interface SessionCue {
  id: string;
  /** Seconds from the start of the step (not the session). */
  atSeconds: number;
  /** Always present — shown as a synchronized caption, and the fallback when
   *  the audio file is missing or fails to play. */
  text: string;
  /** Prerecorded voice file under /public. Optional: text-only cues are valid. */
  audioSrc?: string;
  tone?: CueTone;
  /** Restrict this cue to specific duration-variant ids. Omitted = every
   *  variant. Lets a long recording gate to Extended while a short
   *  alternate (or captions alone) serves Quick — no component-level
   *  variant conditionals. */
  enabledForVariants?: string[];
}

export type StepType =
  | "instruction" // untimed — advances on user tap
  | "timer"       // timed — auto-advances
  | "silence"     // timed — like timer but renders minimal UI, no per-second chatter
  | "breathing"   // timed — animated inhale/hold/exhale guide
  | "counter"     // untimed — tap counter toward targetCount
  | "checklist"   // untimed — ritual items to tick off; advances when all done
  | "input"       // untimed — free text, optionally journaled
  | "reflection"  // untimed — closing free text
  | "choice"      // untimed — optional single-select from fixed options
  | "custom"      // untimed — rendered by a stepRenderer the wrapper provides
  | "transition"; // timed — short bridge between practices/steps

/** A fixed option on a choice step. Labels come from the definition, never
 *  from user input — so a selection can be shown anywhere without carrying
 *  user-authored text. */
export interface SessionChoiceOption {
  id: string;
  label: string;
}

export interface ChecklistItem {
  label: string;
  detail?: string;
}

export interface BreathPattern {
  inhaleSeconds: number;
  holdSeconds?: number;
  exhaleSeconds: number;
  holdOutSeconds?: number;
}

export interface SessionStep {
  id: string;
  title: string;
  /** Standing instruction shown for the whole step (cues layer on top). */
  instruction?: string;
  type: StepType;
  /** Required for timer/silence/breathing/transition steps. */
  durationSeconds?: number;
  cues?: SessionCue[];
  /** For counter steps: the target number of repetitions. */
  targetCount?: number;
  /** For checklist steps. */
  items?: ChecklistItem[];
  /** For breathing steps. */
  breath?: BreathPattern;
  /** For input/reflection steps: which journal type the text saves as.
   *  Only values the journal API already accepts ("gratitude" | "intention")
   *  are persisted; anything else stays local to the session summary. */
  /** Thought-reset fields are grouped into ONE structured journal request
   *  at seal ({runId}:thought-reset); gratitude/intention post singly. */
  /** Positional gratitude1..3 fields group into ONE append-only
   *  standalone-gratitude request at seal ({runId}:standalone-gratitude);
   *  skipped steps leave their exact field null — never compacted. */
  journalField?:
    | "gratitude"
    | "intention"
    | "thoughtOriginal"
    | "thoughtReframe"
    | "thoughtAction"
    | "gratitude1"
    | "gratitude2"
    | "gratitude3";
  /** For choice steps: the selectable options. Selecting is always optional
   *  — the step also offers a "continue without choosing" path. */
  options?: SessionChoiceOption[];
  /** Declared invariant for choice steps holding private session context
   *  (mood-adjacent check-ins, next-step picks): MUST be false. The seal
   *  only ever reads journalField steps, and additionally refuses any step
   *  with this flag set to false — the selection never enters the journal,
   *  the generic check-in, analytics, logs, or any request. */
  includeInPayload?: boolean;
  /** Timed step: resolve as skipped on arrival (no timer, no audio) when
   *  none of these steps has a committed value — e.g. Savor with nothing
   *  to savor. */
  autoSkipIfNoneCommitted?: string[];
  /** The primary action stays disabled until non-whitespace text exists —
   *  for steps whose value the practice cannot proceed without. */
  requireText?: boolean;
  /** Timed requireConfirm steps show their confirm action from this many
   *  seconds ("Continue when ready") instead of only at full duration.
   *  On a timed step WITHOUT requireConfirm, the same early-continue action
   *  appears from this moment while the clock still auto-advances at the
   *  full duration — a floor, not a gate. */
  minSeconds?: number;
  inputPlaceholder?: string;
  skippable?: boolean;
  /** Emphasized statement rendered as a quoted affirmation card above the
   *  instruction (e.g. Wake Up's "I am awake and present."). */
  affirmation?: string;
  /** Intentional label for the advance button on untimed steps —
   *  "I Am Present", "I Drank My Water" — instead of generic Continue. */
  continueLabel?: string;
  /** Quiet secondary action for untimed skippable steps ("Skip for now").
   *  Skipping resolves the section for navigation but records it as
   *  skipped, never completed. */
  skipLabel?: string;
  /** "section": skipping this step skips its whole rail section and jumps
   *  past it (e.g. Skip Manifestation from the intention step). */
  skipScope?: "step" | "section";
  /** Steps whose completed/skipped status resets when THIS step's committed
   *  value actually changes on re-save (normalized comparison) — a
   *  visualization belongs to the intention it rehearsed. */
  invalidatesOnChange?: string[];
  /** Announced when invalidation fires. */
  invalidateAnnouncement?: string;
  /** This step may not run without a committed value from the named step —
   *  a restored run landing here without one re-enters that step instead. */
  requiresStepId?: string;
  /** "split" renders the step's decoration beside the content (40/60) on
   *  desktop instead of stacked above it. Needs a step renderer. */
  layout?: "center" | "split";
  /** Timed steps normally auto-advance at their duration. With
   *  requireConfirm the clock completes and waits for the user's explicit
   *  primary action (continueLabel) — e.g. Breathwork's "I Am Centered". */
  requireConfirm?: boolean;
  /** Voice clip played once when the user ARRIVES at this step by moving
   *  forward (Start/Continue/auto-advance). Never played on revisit,
   *  rail navigation, or resume — those re-enter paused, and audio only
   *  follows an explicit user gesture. Timed steps usually prefer `cues`. */
  enterAudioSrc?: string;
  /** What the entry clip says — shown in the transcript drawer and read by
   *  the Replay Guidance control's accessible name. */
  enterAudioTranscript?: string;
}

/** String icon keys so definitions stay serializable — resolved to lucide
 *  components inside the SessionPhaseRail's registry. */
export type SessionSectionIcon =
  | "sunrise"
  | "water"
  | "wind"
  | "eye"
  | "heart"
  | "target"
  | "moon"
  | "lotus"
  | "sparkles"
  | "book"
  | "activity"
  | "check"
  | "music"
  | "infinity"
  | "circle";

/** A macro-section of a session — what the top phase rail shows. Sections
 *  group engine steps; the rail never renders per-cue or per-cycle detail. */
export interface SessionSectionDefinition {
  id: string;
  label: string;
  /** Compact label for narrow rails. */
  shortLabel?: string;
  icon: SessionSectionIcon;
  /** Engine step ids inside this section. Steps missing from the active
   *  duration variant are ignored, so one section list serves all variants. */
  stepIds: string[];
  /** Completed sections may be revisited unless explicitly false. */
  canRevisit?: boolean;
  /** Normally false: future sections stay disabled. */
  allowJumpAhead?: boolean;
}

export interface SessionDurationVariant {
  id: string;
  /** Chip label, e.g. "10 min". */
  label: string;
  totalMinutes: number;
  steps: SessionStep[];
  /** Variant-specific rail sections (e.g. Quick shows one Gratitude phase,
   *  Extended shows three) — falls back to the definition's sections.
   *  Never renders empty placeholders for absent phases. */
  sections?: SessionSectionDefinition[];
}

export interface SessionDefinition {
  id: string;
  title: string;
  /** Pillar credited on seal via /data/checkin — same field the bespoke
   *  sessions already send, so progress data stays backward compatible. */
  pillarSlug?: PillarSlug;
  durationVariants: SessionDurationVariant[];
  defaultDurationId: string;
  /** Background ambience while running. "drone" is the tambura-like pad the
   *  old meditation timer used; "om" is the om-ambient-loop mp3. */
  ambience?: "drone" | "om";
  /** Dark sessions (Sleep, Nidra, Sandhya) render light-on-dark inside the
   *  gradient given by `background`. Completion is gentler in the dark —
   *  no bright celebration before bed. */
  theme?: "light" | "dark";
  /** CSS background for dark-theme sessions. */
  background?: string;
  completionTitle?: string;
  completionText?: string;
  /** Seal button copy (default "Seal this session") — e.g. "Save My Reset". */
  sealLabel?: string;
  /** When set, the completing screen offers this as a quiet secondary
   *  action that finishes the practice with ONLY the check-in — no journal
   *  writes, drafts discarded with the run. */
  completeWithoutSaveLabel?: string;
  /** Voice clip on finishing the last step (replaces the closing bell). */
  completionAudioSrc?: string;
  /** Macro-sections for the phase rail. When absent, each step renders as
   *  its own rail item. A virtual "Reflect" item is appended for the
   *  completing/completed phases; override its label here. */
  sections?: SessionSectionDefinition[];
  reflectSectionLabel?: string;
  /** Surface one committed CHOICE selection on the completion card, e.g.
   *  "Your next support: Rest briefly". Renders the option's definition
   *  label (never user text) and only in the DOM — the value itself stays
   *  private session context. */
  completionChoiceNote?: { stepId: string; prefix: string };
}
