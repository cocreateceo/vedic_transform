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
