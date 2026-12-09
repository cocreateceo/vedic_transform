// "Start another Mandala": a finished cycle is closed (kept, not deleted)
// and a new one opens; a running cycle cannot be replaced.
import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();
let items: Record<string, unknown>[] = [];

vi.mock("sst", () => ({ Resource: { Journeys: { name: "Journeys" }, Streaks: { name: "Streaks" } } }));
vi.mock("../lib/events", () => ({ emit: vi.fn(), EventType: { JOURNEY_STARTED: "journey_started" } }));
vi.mock("../lib/utils", () => ({
  db: {
    send: (cmd: { constructor: { name: string }; input: unknown }) => {
      send(cmd.constructor.name, cmd.input);
      return Promise.resolve(cmd.constructor.name === "QueryCommand" ? { Items: items } : {});
    },
  },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  getUserFromEvent: async () => ({ id: "u1" }),
  generateId: () => "new-id",
}));

import { handler } from "./journey";

const post = (action?: string) =>
  handler({ requestContext: { http: { method: "POST" } }, body: JSON.stringify(action ? { action } : {}) });
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000 - 60_000).toISOString();
const calls = (name: string) => send.mock.calls.filter((c) => c[0] === name);

beforeEach(() => {
  send.mockClear();
  items = [];
});

describe("journey start / new cycle", () => {
  test("first journey starts normally", async () => {
    expect((await post("start")).statusCode).toBe(200);
    expect(calls("PutCommand")).toHaveLength(2); // journey + streak
  });

  test("plain start is still refused while a journey is active", async () => {
    items = [{ id: "j1", isActive: true, startDate: daysAgo(60) }];
    expect((await post("start")).statusCode).toBe(409);
    expect(calls("PutCommand")).toHaveLength(0);
  });

  test("a running cycle (day 48) cannot be replaced", async () => {
    items = [{ id: "j1", isActive: true, startDate: daysAgo(47) }];
    const res = await post("new-cycle");
    expect(res.statusCode).toBe(409);
    expect(calls("UpdateCommand")).toHaveLength(0);
    expect(calls("PutCommand")).toHaveLength(0);
  });

  test("a finished cycle (day 49) is closed, kept, and a new one opens", async () => {
    items = [{ id: "j1", isActive: true, startDate: daysAgo(48) }];
    const res = await post("new-cycle");
    expect(res.statusCode).toBe(200);
    const [, update] = calls("UpdateCommand")[0] as [string, { Key: { id: string }; ExpressionAttributeValues: Record<string, unknown> }];
    expect(update.Key.id).toBe("j1");
    expect(update.ExpressionAttributeValues[":f"]).toBe(false);
    expect(calls("DeleteCommand")).toHaveLength(0);
    const [, put] = calls("PutCommand")[0] as [string, { Item: { id: string; isActive: boolean } }];
    expect(put.Item).toMatchObject({ id: "new-id", isActive: true });
  });
});
