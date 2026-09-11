import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    ActivityCompletions: { name: "ActivityCompletions" },
    Journeys: { name: "Journeys" },
  },
}));

vi.mock("./utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
}));

import {
  CompletionValidationError,
  listCompletions,
  parseCompletionFields,
  recordCompletion,
  sourceForCheckin,
} from "./activity-completion";

const NOW = new Date("2026-09-10T12:00:00Z");

beforeEach(() => send.mockReset());

describe("parseCompletionFields", () => {
  test("null when the caller sent no ledger fields", () => {
    expect(parseCompletionFields({ pillarSlug: "movement" })).toBeNull();
  });
  test("accepts activityId alone", () => {
    expect(parseCompletionFields({ activityId: "movement" })).toEqual({
      activityId: "movement",
      occurrenceId: null,
      runId: null,
    });
  });
  test("accepts a matching occurrence and runId", () => {
    expect(
      parseCompletionFields({
        activityId: "meditation",
        occurrenceId: "d03:morning:meditation",
        runId: "run-1",
      }),
    ).toEqual({ activityId: "meditation", occurrenceId: "d03:morning:meditation", runId: "run-1" });
  });
  test("rejects unknown activity, malformed occurrence, mismatched occurrence, disallowed window", () => {
    expect(() => parseCompletionFields({ activityId: "nope" })).toThrow(CompletionValidationError);
    expect(() => parseCompletionFields({ activityId: "meditation", occurrenceId: "x" })).toThrow(CompletionValidationError);
    expect(() => parseCompletionFields({ activityId: "meditation", occurrenceId: "d03:morning:healing" })).toThrow(CompletionValidationError);
    expect(() => parseCompletionFields({ activityId: "healing", occurrenceId: "d03:morning:healing" })).toThrow(CompletionValidationError);
  });
  test("anytime is always an allowed window", () => {
    expect(parseCompletionFields({ activityId: "healing", occurrenceId: "d03:anytime:healing" })?.occurrenceId).toBe("d03:anytime:healing");
  });
});

describe("sourceForCheckin", () => {
  test("session for practices, checkin otherwise", () => {
    expect(sourceForCheckin("meditation")).toBe("session");
    expect(sourceForCheckin("gratitude-journal")).toBe("checkin");
  });
});

describe("recordCompletion", () => {
  test("writes a conditional put with derived fields", async () => {
    send.mockResolvedValueOnce({});
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: "run-1" },
      source: "session",
      durationMinutes: 10,
      now: NOW,
    });
    expect(r.recorded).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    const input = send.mock.calls[0][0].input;
    expect(input.TableName).toBe("ActivityCompletions");
    expect(input.ConditionExpression).toBe("attribute_not_exists(sk)");
    expect(input.Item).toEqual({
      userId: "user-a",
      sk: "2026-09-10#d08:morning:meditation",
      dateKey: "2026-09-10",
      journeyDay: 8,
      phaseId: "cleansing",
      occurrenceId: "d08:morning:meditation",
      activityId: "meditation",
      window: "morning",
      source: "session",
      runId: "run-1",
      durationMinutes: 10,
      occurredAt: "2026-09-10T12:00:00.000Z",
    });
  });
  test("a second write for the same occurrence is a no-op", async () => {
    const e = Object.assign(new Error("cond"), { name: "ConditionalCheckFailedException" });
    send.mockRejectedValueOnce(e);
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: null },
      source: "session",
      now: NOW,
    });
    expect(r.recorded).toBe(false);
  });
  test("other errors propagate", async () => {
    send.mockRejectedValueOnce(new Error("boom"));
    await expect(
      recordCompletion({
        userId: "user-a",
        fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: null },
        source: "session",
        now: NOW,
      }),
    ).rejects.toThrow("boom");
  });
  test("without an occurrence it reads the journey and builds an anytime occurrence", async () => {
    const start = new Date(NOW.getTime() - 4 * 86400000).toISOString();
    send.mockResolvedValueOnce({ Items: [{ isActive: true, startDate: start }] }); // Journeys query
    send.mockResolvedValueOnce({}); // Put
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "thought-reset", occurrenceId: null, runId: null },
      source: "journal",
      now: NOW,
    });
    expect(send.mock.calls[0][0].input.TableName).toBe("Journeys");
    expect(r.completion.occurrenceId).toBe("d05:anytime:thought-reset");
    expect(r.completion.journeyDay).toBe(5);
  });
  test("no journey gives day 0", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    send.mockResolvedValueOnce({});
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "dosha-quiz", occurrenceId: null, runId: null },
      source: "session",
      now: NOW,
    });
    expect(r.completion.occurrenceId).toBe("d00:anytime:dosha-quiz");
  });
  test("durationMinutes: 0 is kept; null is omitted", async () => {
    send.mockResolvedValueOnce({});
    const zero = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: null },
      source: "session",
      durationMinutes: 0,
      now: NOW,
    });
    expect(zero.completion.durationMinutes).toBe(0);
    expect(send.mock.calls[0][0].input.Item).toHaveProperty("durationMinutes", 0);

    send.mockResolvedValueOnce({});
    const nullDuration = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: null },
      source: "session",
      durationMinutes: null,
      now: NOW,
    });
    expect(nullDuration.completion).not.toHaveProperty("durationMinutes");
    expect(send.mock.calls[1][0].input.Item).not.toHaveProperty("durationMinutes");
  });
});

describe("listCompletions", () => {
  test("queries the user's rows for one date", async () => {
    send.mockResolvedValueOnce({ Items: [{ sk: "2026-09-10#d08:morning:meditation" }] });
    const rows = await listCompletions("user-a", "2026-09-10");
    const input = send.mock.calls[0][0].input;
    expect(input.KeyConditionExpression).toBe("userId = :u AND begins_with(sk, :d)");
    expect(input.ExpressionAttributeValues).toEqual({ ":u": "user-a", ":d": "2026-09-10#" });
    expect(rows).toHaveLength(1);
  });
});
