// The check-in handler must write the ledger on BOTH branches: the normal
// path and the same-pillar-same-day dedupe path. Meditation then Healing on
// one day is one check-in and two completions.
import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    DailyCheckins: { name: "DailyCheckins" },
    Streaks: { name: "Streaks" },
    KarmaTransactions: { name: "KarmaTransactions" },
    UserBadges: { name: "UserBadges" },
    Journeys: { name: "Journeys" },
    ActivityCompletions: { name: "ActivityCompletions" },
  },
}));

vi.mock("../lib/utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  parseBody: (e: { body?: string }) => JSON.parse(e.body ?? "{}"),
  generateId: () => "generated-id",
  getUserFromEvent: async () => ({ id: "user-a" }),
}));

vi.mock("../lib/events", () => ({ emit: () => Promise.resolve(), EventType: { CHECKIN_COMPLETED: "x" } }));

import { handler } from "./checkin";

function post(body: Record<string, unknown>) {
  return handler({ requestContext: { http: { method: "POST" } }, headers: {}, body: JSON.stringify(body) });
}

const putsTo = (table: string) =>
  send.mock.calls.filter((c) => c[0]?.input?.TableName === table && c[0]?.constructor?.name === "PutCommand");

beforeEach(() => send.mockReset());

describe("check-in + ledger", () => {
  test("legacy body without ledger fields writes no ledger row", async () => {
    send.mockResolvedValueOnce({ Items: [] }); // dedupe query
    send.mockResolvedValue({ Items: [] });     // everything after
    const res = await post({ pillarSlug: "movement" });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBeUndefined();
    expect(putsTo("ActivityCompletions")).toHaveLength(0);
  });

  test("dedupe path still writes the ledger row", async () => {
    send.mockResolvedValueOnce({ Items: [{ id: "existing" }] }); // dedupe hit
    send.mockResolvedValueOnce({});                               // ledger put
    const res = await post({
      pillarSlug: "healing-meditation",
      activityId: "healing",
      occurrenceId: "d03:evening:healing",
    });
    const body = JSON.parse(res.body);
    expect(body.alreadyCheckedIn).toBe(true);
    expect(body.completionRecorded).toBe(true);
    expect(putsTo("ActivityCompletions")).toHaveLength(1);
    expect(putsTo("ActivityCompletions")[0][0].input.Item.source).toBe("session");
  });

  test("bad ledger fields are a 400 before any write", async () => {
    const res = await post({ pillarSlug: "movement", activityId: "not-real" });
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  test("ledger write failure still returns 200 with completionRecorded: false", async () => {
    send.mockResolvedValueOnce({ Items: [{ id: "existing" }] }); // dedupe hit
    send.mockRejectedValueOnce(new Error("throttled"));           // ledger put
    const res = await post({
      pillarSlug: "healing-meditation",
      activityId: "healing",
      occurrenceId: "d03:evening:healing",
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBe(false);
  });

  test("an activityId that doesn't credit the given pillar is a 400 before any write", async () => {
    const res = await post({ pillarSlug: "movement", activityId: "meditation" });
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
});
