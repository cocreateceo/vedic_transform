import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    ActivityCompletions: { name: "ActivityCompletions" },
    Journeys: { name: "Journeys" },
  },
}));

vi.mock("../lib/utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  parseBody: (e: { body?: string }) => JSON.parse(e.body ?? "{}"),
  getUserFromEvent: async () => ({ id: "user-a" }),
}));

import { handler } from "./activity-completion";

const get = (qs?: Record<string, string>) =>
  handler({ requestContext: { http: { method: "GET" } }, queryStringParameters: qs, headers: {} });
const post = (body: Record<string, unknown>) =>
  handler({ requestContext: { http: { method: "POST" } }, headers: {}, body: JSON.stringify(body) });

beforeEach(() => send.mockReset());

describe("GET", () => {
  test("lists the given date", async () => {
    send.mockResolvedValueOnce({ Items: [{ sk: "2026-09-01#d01:morning:morning-core" }] });
    const res = await get({ date: "2026-09-01" });
    expect(JSON.parse(res.body).completions).toHaveLength(1);
    expect(send.mock.calls[0][0].input.ExpressionAttributeValues[":d"]).toBe("2026-09-01#");
  });
  test("ignores a malformed date and uses today", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    await get({ date: "yesterday" });
    expect(send.mock.calls[0][0].input.ExpressionAttributeValues[":d"]).toMatch(/^\d{4}-\d{2}-\d{2}#$/);
  });
});

describe("POST", () => {
  test("records an inline activity", async () => {
    send.mockResolvedValueOnce({});
    const res = await post({ activityId: "mindful-meal", occurrenceId: "d03:daytime:mindful-meal" });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.recorded).toBe(true);
    expect(body.completion.source).toBe("inline");
  });
  test("records a route activity", async () => {
    send.mockResolvedValueOnce({});
    const res = await post({ activityId: "weekly-reflection", occurrenceId: "d07:evening:weekly-reflection" });
    expect(res.statusCode).toBe(200);
  });
  test("refuses session and journal activities", async () => {
    expect((await post({ activityId: "meditation" })).statusCode).toBe(400);
    expect((await post({ activityId: "intention" })).statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
  test("requires activityId", async () => {
    expect((await post({})).statusCode).toBe(400);
  });
});

const del = (qs?: Record<string, string>) =>
  handler({ requestContext: { http: { method: "DELETE" } }, queryStringParameters: qs, headers: {} });

/** A journey that started `days - 1` days ago, so today is day `days`. */
const journeyOnDay = (days: number) => ({
  Items: [{ isActive: true, startDate: new Date(Date.now() - (days - 1) * 86_400_000).toISOString() }],
});

describe("self-reported plan ticks", () => {
  test("records today's slot as self-report, even for a session activity", async () => {
    send.mockResolvedValueOnce(journeyOnDay(3)).mockResolvedValueOnce({});
    const res = await post({ activityId: "meditation", occurrenceId: "d03:morning:meditation", selfReported: true });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completion.source).toBe("self-report");
  });
  test("refuses a future or past day", async () => {
    send.mockResolvedValueOnce(journeyOnDay(3));
    const res = await post({ activityId: "meditation", occurrenceId: "d10:morning:meditation", selfReported: true });
    expect(res.statusCode).toBe(400);
    expect(send).toHaveBeenCalledTimes(1);
  });
  test("refuses without a journey", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    const res = await post({ activityId: "meditation", occurrenceId: "d01:morning:meditation", selfReported: true });
    expect(res.statusCode).toBe(400);
  });
  test("requires an occurrence", async () => {
    expect((await post({ activityId: "meditation", selfReported: true })).statusCode).toBe(400);
  });
});

describe("DELETE (undo a tick)", () => {
  test("only deletes self-reports", async () => {
    send.mockResolvedValueOnce({});
    const res = await del({ occ: "d03:morning:meditation" });
    expect(JSON.parse(res.body).removed).toBe(true);
    const input = send.mock.calls[0][0].input;
    expect(input.ConditionExpression).toBe("#s = :s");
    expect(input.ExpressionAttributeValues[":s"]).toBe("self-report");
  });
  test("reports nothing removed when the row is a real session", async () => {
    send.mockRejectedValueOnce(Object.assign(new Error("x"), { name: "ConditionalCheckFailedException" }));
    expect(JSON.parse((await del({ occ: "d03:morning:meditation" })).body).removed).toBe(false);
  });
  test("rejects a malformed occurrence", async () => {
    expect((await del({ occ: "nope" })).statusCode).toBe(400);
  });
});

describe("GET all", () => {
  test("follows pagination", async () => {
    send
      .mockResolvedValueOnce({ Items: [{ sk: "a" }], LastEvaluatedKey: { k: 1 } })
      .mockResolvedValueOnce({ Items: [{ sk: "b" }] });
    const res = await get({ all: "true" });
    expect(JSON.parse(res.body).completions).toHaveLength(2);
  });
});
