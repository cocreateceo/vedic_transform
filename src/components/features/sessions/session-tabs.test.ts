// Ties the registry to the code it points at: every session destination is a
// real ?practice= token, and every engine definition credits the pillar the
// registry says it does. A renamed practice or a changed pillarSlug fails
// here before it silently changes karma for users.
import { describe, expect, test } from "vitest";
import { ACTIVITIES, activityForPractice } from "@domain/activities";
import { SESSION_TABS } from "./session-tabs";
import { MEDITATION_SESSION } from "./definitions/meditation";
import { NIDRA_SESSION } from "./definitions/nidra";
import { SLEEP_SESSION } from "./definitions/sleep";
import { SANDHYA_SESSION } from "./definitions/sandhya";
import { BRAHMAN_SESSION } from "./definitions/brahman";
import { MORNING_SESSION } from "./definitions/morning";
import { THOUGHT_RESET_SESSION } from "./definitions/thought-reset";
import { STANDALONE_GRATITUDE_SESSION } from "./definitions/standalone-gratitude";
import { HEALING_SESSION } from "./definitions/healing";
import * as Dinacharya from "./dinacharya-practice";
import * as Fasting from "./fasting-timer";
import * as Manasic from "./manasic-practice";
import * as Manifestation from "./manifestation-practice";
import * as Mantra from "./mantra-practice";
import * as Movement from "./movement-timer";
import * as Yoga from "./yoga-flow";
import { getActivity } from "@domain/activities";

describe("registry <-> sessions index", () => {
  test("every session destination is a real practice token", () => {
    const tokens = new Set(SESSION_TABS.map((t) => t.key ?? t.slug));
    for (const a of ACTIVITIES) {
      if (a.destination.kind === "session") {
        expect(tokens.has(a.destination.practice), a.id).toBe(true);
      }
    }
  });
  test("engine definitions credit the registry pillar", () => {
    const pairs: [string, { pillarSlug?: string }][] = [
      ["meditation", MEDITATION_SESSION],
      ["nidra", NIDRA_SESSION],
      ["sleep", SLEEP_SESSION],
      ["sandhya", SANDHYA_SESSION],
      ["brahman", BRAHMAN_SESSION],
      ["morning-routine", MORNING_SESSION],
      ["thought-reset", THOUGHT_RESET_SESSION],
      ["gratitude-practice", STANDALONE_GRATITUDE_SESSION],
      ["healing", HEALING_SESSION],
    ];
    for (const [token, def] of pairs) {
      expect(activityForPractice(token)?.pillar, token).toBe(def.pillarSlug);
    }
  });
  test("bespoke practices credit the pillar their registry activity credits", () => {
    const modules = [Dinacharya, Fasting, Manasic, Manifestation, Mantra, Movement, Yoga];
    for (const m of modules) {
      expect(getActivity(m.ACTIVITY_ID)?.pillar, m.ACTIVITY_ID).toBe(m.SESSION_PILLAR);
    }
  });
});
