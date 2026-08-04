// Shared data model for the GuidedSessionEngine.
//
// A session is a SessionDefinition: duration variants, each a list of steps,
// each step optionally carrying timed voice/text cues. All practice content —
// scripts, timings, audio paths — lives in definitions/*.ts files, never
// inside UI components, so a practice can be rewritten without touching the
// engine and the engine can be tested without any practice.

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
  | "custom"      // untimed — rendered by a stepRenderer the wrapper provides
  | "transition"; // timed — short bridge between practices/steps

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
  journalField?: "gratitude" | "intention";
  inputPlaceholder?: string;
  skippable?: boolean;
}

export interface SessionDurationVariant {
  id: string;
  /** Chip label, e.g. "10 min". */
  label: string;
  totalMinutes: number;
  steps: SessionStep[];
}

export interface SessionDefinition {
  id: string;
  title: string;
  /** Pillar credited on seal via /data/checkin — same field the bespoke
   *  sessions already send, so progress data stays backward compatible. */
  pillarSlug?: string;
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
}
