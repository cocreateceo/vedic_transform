import { describe, expect, test } from "vitest";
import { SESSION_INTROS } from "./session-intros";
import { SESSION_TABS } from "./session-tabs";
import { MEDITATION_SESSION } from "./definitions/meditation";

describe("meditation intro matches the catalog and the player", () => {
  test("uses the catalog name", () => {
    const tab = SESSION_TABS.find((t) => t.key === "meditation");
    expect(SESSION_INTROS.meditation.title).toBe(tab?.name);
  });

  test("advertises exactly the durations the setup offers", () => {
    const minutes = MEDITATION_SESSION.durationVariants!.map((v) => v.totalMinutes);
    const advertised = ((SESSION_INTROS.meditation.formatLabel ?? "").match(/\d+/g) ?? []).map(Number);
    expect(advertised).toEqual(minutes);
  });
});
