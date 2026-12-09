// The September 2026 cohort is closed: the public endpoint must refuse new
// sign-ups without ever writing to ClassRegistrations.
import { describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({ Resource: { ClassRegistrations: { name: "ClassRegistrations" } } }));
vi.mock("../lib/utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  parseBody: (e: { body?: string }) => JSON.parse(e.body ?? "{}"),
}));

import { handler } from "./class-registration";

describe("class-registration handler (closed cohort)", () => {
  test("a valid registration is refused with 410 and nothing is written", async () => {
    const res = await handler({
      requestContext: { http: { method: "POST" } },
      body: JSON.stringify({ name: "Asha Rao", email: "asha@example.com", region: "india" }),
    });
    expect(res.statusCode).toBe(410);
    expect(JSON.parse(res.body).error).toMatch(/closed/i);
    expect(send).not.toHaveBeenCalled();
  });

  test("CORS preflight still succeeds", async () => {
    const res = await handler({ requestContext: { http: { method: "OPTIONS" } } });
    expect(res.statusCode).toBe(200);
  });
});
