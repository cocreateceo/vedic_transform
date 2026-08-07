// Standalone Gratitude on the GuidedSessionEngine — one to three honest
// entries, a brief savor, one append-only journal save. Deeper than the
// Morning step, never more demanding: nothing is required, nothing is
// rewritten, no feeling is forced, and a standalone run can never touch
// the day's Morning Routine gratitude row.

import type {
  SessionDefinition,
  SessionSectionDefinition,
  SessionStep,
} from "../engine/types";

const HELPER = " It can be small, ordinary, or unfinished — you do not need to force a feeling. Added to your journal when you save.";

const ARRIVE: SessionStep = {
  id: "arrive",
  title: "Gratitude",
  type: "instruction",
  continueLabel: "Begin Reflection",
  instruction:
    "Gratitude does not need to be dramatic. Notice what feels genuinely supportive, meaningful, or worth remembering today. It can be small, ordinary, or unfinished — you do not need to force a feeling.",
};

const QUICK_ENTRY: SessionStep = {
  id: "quick-entry",
  title: "One Gratitude",
  type: "input",
  journalField: "gratitude1",
  instruction: "What is one thing you genuinely appreciate right now?" + HELPER,
  inputPlaceholder: "I appreciate…",
  continueLabel: "Keep This Gratitude",
  skippable: true,
  skipLabel: "Skip this prompt",
  invalidatesOnChange: ["savor"],
  invalidateAnnouncement:
    "Gratitude updated. Take a moment to savor the revised reflection.",
};

const PERSON: SessionStep = {
  ...QUICK_ENTRY,
  id: "person",
  title: "A Person",
  instruction:
    "Who has supported, encouraged, or helped you recently? Notice one specific way their presence or action mattered." + HELPER,
  inputPlaceholder: "I appreciate…",
};

const MOMENT: SessionStep = {
  ...QUICK_ENTRY,
  id: "moment",
  title: "A Small Moment",
  journalField: "gratitude2",
  instruction:
    "What small moment felt meaningful, peaceful, useful, or simply pleasant? It does not need to be important to anyone else." + HELPER,
  inputPlaceholder: "A small moment I want to remember is…",
};

const SUPPORT: SessionStep = {
  ...QUICK_ENTRY,
  id: "support",
  title: "Everyday Support",
  journalField: "gratitude3",
  instruction:
    "What is quietly supporting you today? Consider a place, routine, resource, ability, or simple form of care." + HELPER,
  inputPlaceholder: "Something supporting me today is…",
};

function savor(
  durationSeconds: number,
  minSeconds: number,
  committedFrom: string[],
): SessionStep {
  return {
    id: "savor",
    title: "Savor",
    type: "silence",
    durationSeconds,
    minSeconds,
    requireConfirm: true,
    continueLabel: "Continue",
    skippable: true,
    autoSkipIfNoneCommitted: committedFrom,
    instruction:
      "Read your words once. Notice why these people, moments, or supports matter to you. Let the reflection be enough without trying to intensify the feeling.",
  };
}

const SEC = {
  arrive: { id: "arrive", label: "Arrive", icon: "lotus", stepIds: ["arrive"] },
  savor: { id: "savor", label: "Savor", icon: "sparkles", stepIds: ["savor"] },
} satisfies Record<string, SessionSectionDefinition>;

export const STANDALONE_GRATITUDE_SESSION: SessionDefinition = {
  id: "standalone-gratitude",
  title: "Gratitude",
  pillarSlug: "gratitude",
  defaultDurationId: "standard",
  reflectSectionLabel: "Save",
  sealLabel: "Save My Gratitude",
  completeWithoutSaveLabel: "Complete Without Saving",
  completionTitle: "Gratitude complete",
  completionText:
    "One honest reflection is enough. Carry it lightly into the rest of your day.",
  durationVariants: [
    {
      id: "quick",
      label: "About 3 min",
      totalMinutes: 3,
      steps: [ARRIVE, QUICK_ENTRY, savor(10, 5, ["quick-entry"])],
      sections: [
        SEC.arrive,
        { id: "gratitude", label: "Gratitude", icon: "heart", stepIds: ["quick-entry"] },
        SEC.savor,
      ],
    },
    {
      id: "standard",
      label: "About 5 min",
      totalMinutes: 5,
      steps: [ARRIVE, PERSON, MOMENT, savor(15, 7, ["person", "moment"])],
      sections: [
        SEC.arrive,
        { id: "person", label: "Person", icon: "heart", stepIds: ["person"] },
        { id: "moment", label: "Moment", icon: "sparkles", stepIds: ["moment"] },
        { ...SEC.savor, icon: "eye" },
      ],
    },
    {
      id: "extended",
      label: "About 10 min",
      totalMinutes: 10,
      steps: [ARRIVE, PERSON, MOMENT, SUPPORT, savor(25, 10, ["person", "moment", "support"])],
      sections: [
        SEC.arrive,
        { id: "person", label: "Person", icon: "heart", stepIds: ["person"] },
        { id: "moment", label: "Moment", icon: "sparkles", stepIds: ["moment"] },
        { id: "support", label: "Support", icon: "water", stepIds: ["support"] },
        { ...SEC.savor, icon: "eye" },
      ],
    },
  ],
};
