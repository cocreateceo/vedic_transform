// Handler-level tests for the conditional-put/replay/conflict idempotency
// pattern shared by thought-reset and standalone-gratitude. The DynamoDB
// client is mocked at the command layer; auth is mocked to a fixed user —
// everything else (validation, hashing, id derivation, branching) is the
// real deployed handler code.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createHash } from "node:crypto";
import { canonicalPayloadHash } from "../lib/idempotency";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    JournalEntries: { name: "JournalEntries" },
    GratitudeEntries: { name: "GratitudeEntries" },
    Intentions: { name: "Intentions" },
    Manifestations: { name: "Manifestations" },
    Journeys: { name: "Journeys" },
    ActivityCompletions: { name: "ActivityCompletions" },
  },
}));

vi.mock("../lib/utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({
    statusCode,
    headers: {},
    body: JSON.stringify({ error }),
  }),
  parseBody: (e: { body?: string }) => JSON.parse(e.body ?? "{}"),
  generateId: () => "generated-id",
  getUserFromEvent: async () => ({ id: "user-a" }),
}));

import { handler } from "./journal";

function post(body: Record<string, unknown>, idemKey?: string) {
  return handler({
    requestContext: { http: { method: "POST" } },
    headers: idemKey ? { "idempotency-key": idemKey } : {},
    body: JSON.stringify(body),
  });
}

const detId = (op: string, key: string) =>
  createHash("sha256").update(`${op}|user-a|${key}`).digest("hex").slice(0, 32);

beforeEach(() => send.mockReset());

describe("thought-reset handler idempotency", () => {
  const payload = {
    type: "thought-reset",
    originalThought: "I always ruin things.",
    balancedReframe: "One rough meeting is not the whole project.",
    nextAction: "Send the follow-up note.",
  };
  const KEY = "run-1:thought-reset";

  test("new key: one atomic put with the deterministic user-scoped id", async () => {
    send.mockResolvedValueOnce({ Item: undefined }); // Get
    send.mockResolvedValueOnce({}); // Put
    const res = await post(payload, KEY);
    expect(res.statusCode).toBe(200);
    expect(res.headers["Idempotency-Replayed"]).toBe("false");
    const put = send.mock.calls[1][0].input;
    expect(put.TableName).toBe("JournalEntries");
    expect(put.Item.id).toBe(detId("thought-reset", KEY));
    expect(put.Item.userId).toBe("user-a");
    expect(put.Item.originalThought).toBe(payload.originalThought);
    expect(put.Item.nextAction).toBe(payload.nextAction);
  });

  test("same key + same payload replays the stored success without a write", async () => {
    const hash = canonicalPayloadHash("thought-reset", {
      originalThought: payload.originalThought,
      balancedReframe: payload.balancedReframe,
      nextAction: payload.nextAction,
    });
    send.mockResolvedValueOnce({
      Item: { id: detId("thought-reset", KEY), userId: "user-a", payloadHash: hash },
    });
    const res = await post(payload, KEY);
    expect(res.statusCode).toBe(200);
    expect(res.headers["Idempotency-Replayed"]).toBe("true");
    expect(send).toHaveBeenCalledTimes(1); // Get only — no second write
  });

  test("same key + different payload conflicts, echoing neither text", async () => {
    send.mockResolvedValueOnce({
      Item: { userId: "user-a", payloadHash: "different-hash" },
    });
    const res = await post(payload, KEY);
    expect(res.statusCode).toBe(409);
    expect(res.body).toContain("IDEMPOTENCY_KEY_REUSED");
    expect(res.body).not.toContain("ruin things");
  });

  test("another user's row with the same visible key is forbidden, not replayed", async () => {
    send.mockResolvedValueOnce({ Item: { userId: "user-b", payloadHash: "x" } });
    const res = await post(payload, KEY);
    expect(res.statusCode).toBe(403);
  });

  test("validation failure consumes nothing", async () => {
    const res = await post({ type: "thought-reset", originalThought: "  " }, KEY);
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  test("malformed idempotency key is rejected before any read", async () => {
    const res = await post(payload, "bad key with spaces");
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("standalone-gratitude handler", () => {
  const KEY = "run-2:standalone-gratitude";
  const payload = {
    type: "standalone-gratitude",
    schemaVersion: 1,
    variantId: "standard",
    gratitude1: "Someone checked in\nwhen I needed support.",
    gratitude2: null,
    gratitude3: null,
  };

  test("append-only: writes JournalEntries, never the Morning day-row table", async () => {
    send.mockResolvedValueOnce({ Item: undefined });
    send.mockResolvedValueOnce({});
    const res = await post(payload, KEY);
    expect(res.statusCode).toBe(200);
    const put = send.mock.calls[1][0].input;
    expect(put.TableName).toBe("JournalEntries");
    expect(put.TableName).not.toBe("GratitudeEntries");
    // Multiline stays whole in its exact positional field.
    expect(put.Item.gratitude1).toBe(payload.gratitude1);
    expect(put.Item.gratitude2).toBeNull();
    expect(put.Item.gratitude3).toBeNull();
    expect(put.Item.source).toBe("standalone-gratitude");
  });

  test("a different runId yields a different row id — same-day repeats append", () => {
    expect(detId("standalone-gratitude", "run-2:standalone-gratitude")).not.toBe(
      detId("standalone-gratitude", "run-3:standalone-gratitude"),
    );
  });

  test("replay and conflict behave like thought-reset", async () => {
    const hash = canonicalPayloadHash("standalone-gratitude", {
      schemaVersion: 1,
      variantId: "standard",
      gratitude1: payload.gratitude1,
      gratitude2: null,
      gratitude3: null,
    });
    send.mockResolvedValueOnce({ Item: { userId: "user-a", payloadHash: hash } });
    const replay = await post(payload, KEY);
    expect(replay.statusCode).toBe(200);
    expect(replay.headers["Idempotency-Replayed"]).toBe("true");

    send.mockReset();
    send.mockResolvedValueOnce({ Item: { userId: "user-a", payloadHash: "other" } });
    const conflict = await post({ ...payload, gratitude1: "changed" }, KEY);
    expect(conflict.statusCode).toBe(409);
  });

  test("all-null request is rejected without consuming the key", async () => {
    const res = await post(
      { type: "standalone-gratitude", gratitude1: " ", gratitude2: null, gratitude3: null },
      KEY,
    );
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("journal + ledger", () => {
  test("gratitude with ledger fields writes the row after the journal write", async () => {
    send.mockResolvedValueOnce({ Items: [] }); // existing-entry query
    send.mockResolvedValueOnce({});            // gratitude put
    send.mockResolvedValueOnce({});            // ledger put
    const res = await post({
      type: "gratitude",
      gratitude1: "sun",
      activityId: "gratitude-journal",
      occurrenceId: "d06:evening:gratitude-journal",
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBe(true);
    const ledger = send.mock.calls[2][0].input;
    expect(ledger.TableName).toBe("ActivityCompletions");
    expect(ledger.Item.source).toBe("journal");
  });
  test("intention without ledger fields is unchanged", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    send.mockResolvedValueOnce({});
    const res = await post({ type: "intention", intentionText: "steady" });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
  });
  test("bad ledger fields are a 400 before any write", async () => {
    const res = await post({ type: "intention", intentionText: "x", activityId: "nope" });
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  test("ledger write failure still returns 200 with completionRecorded: false", async () => {
    send.mockResolvedValueOnce({ Items: [] }); // existing-entry query
    send.mockResolvedValueOnce({});            // intention put
    send.mockRejectedValueOnce(new Error("throttled")); // ledger put
    const res = await post({
      type: "intention",
      intentionText: "steady",
      activityId: "intention",
      occurrenceId: "d06:morning:intention",
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBe(false);
  });

  test("an activityId that doesn't match the journal operation is a 400 before any write", async () => {
    const res = await post({ type: "intention", intentionText: "x", activityId: "yoga-nidra" });
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
});
