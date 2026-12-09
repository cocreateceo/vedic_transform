import { beforeEach, describe, expect, test, vi } from "vitest";
import { SEPTEMBER_2026_COHORT, normalizeEvent } from "../lib/live-events";

const seed = (() => {
  const r = normalizeEvent({ ...SEPTEMBER_2026_COHORT }, new Date("2026-09-01T00:00:00Z"));
  if (!r.ok) throw new Error("seed");
  return r.event;
})();
const send = vi.fn();
let admin: unknown = null;

vi.mock("sst", () => ({ Resource: { LiveEvents: { name: "LiveEvents" } } }));
vi.mock("../lib/admin", () => ({ getAdminFromEvent: async () => admin }));
vi.mock("../lib/utils", () => ({
  db: {
    send: (cmd: { constructor: { name: string }; input: { Key?: { id: string } } }) => {
      send(cmd.constructor.name, cmd.input);
      if (cmd.constructor.name === "ScanCommand") return Promise.resolve({ Items: [seed] });
      if (cmd.constructor.name === "GetCommand")
        return Promise.resolve({ Item: cmd.input.Key?.id === seed.id ? seed : undefined });
      return Promise.resolve({});
    },
  },
  CORS_HEADERS: { "Content-Type": "application/json" },
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
}));

import { handler } from "./live-events";
const req = (method: string, rawPath: string, extra: Record<string, unknown> = {}) =>
  handler({ requestContext: { http: { method } }, rawPath, ...extra });

beforeEach(() => {
  send.mockClear();
  admin = null;
});

describe("live events API", () => {
  test("public list marks the finished cohort as past", async () => {
    const res = await req("GET", "/events");
    const body = JSON.parse(res.body);
    expect(body.events[0]).toMatchObject({ id: "live-cohort-2026-09", displayStatus: "past", price: "$399" });
  });

  test("calendar file downloads with a stable UID; unknown id is 404", async () => {
    const res = await req("GET", "/events/live-cohort-2026-09/calendar", { pathParameters: { id: "live-cohort-2026-09" } });
    expect(res.headers["Content-Type"]).toMatch(/text\/calendar/);
    expect(res.body).toContain("UID:event-live-cohort-2026-09@10x.vedics.net");
    expect((await req("GET", "/events/nope/calendar", { pathParameters: { id: "nope" } })).statusCode).toBe(404);
  });

  test("only admins can save, and saving the same id updates it", async () => {
    const body = JSON.stringify({ ...SEPTEMBER_2026_COHORT });
    expect((await req("POST", "/admin/events", { body })).statusCode).toBe(401);
    admin = { id: "a1" };
    const res = await req("POST", "/admin/events", { body });
    expect(res.statusCode).toBe(200);
    const out = JSON.parse(res.body);
    expect(out.updated).toBe(true);
    expect(out.event.createdAt).toBe(seed.createdAt);
  });

  test("invalid admin input is refused with the reasons", async () => {
    admin = { id: "a1" };
    const res = await req("POST", "/admin/events", { body: JSON.stringify({ title: "", status: "open" }) });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).errors.length).toBeGreaterThan(0);
    expect(send.mock.calls.some((c) => c[0] === "PutCommand")).toBe(false);
  });
});
