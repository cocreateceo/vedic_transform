// Forgot / reset password: never reveals whether an account exists, never
// mails test or reserved addresses, and a link works once, for one account.
import { beforeEach, describe, expect, test, vi } from "vitest";

const sent: { to: string; text: string }[] = [];
const updates: Record<string, any>[] = [];
let users: Record<string, any>[] = [];

vi.mock("sst", () => ({
  Resource: { Users: { name: "Users" }, JwtSecret: { value: "test-secret-test-secret-test-secret" } },
}));
vi.mock("../lib/email", async () => {
  const real = await vi.importActual<typeof import("../lib/email")>("../lib/email");
  return {
    isMailable: real.isMailable,
    sendEmail: async (m: { to: string; text: string }) => (sent.push(m), true),
  };
});
vi.mock("../lib/utils", () => ({
  db: {
    send: async (cmd: { constructor: { name: string }; input: any }) => {
      const { name } = cmd.constructor;
      if (name === "QueryCommand")
        return { Items: users.filter((u) => u.email === cmd.input.ExpressionAttributeValues[":e"]) };
      if (name === "GetCommand") return { Item: users.find((u) => u.id === cmd.input.Key.id) };
      if (name === "UpdateCommand") {
        const u = users.find((x) => x.id === cmd.input.Key.id)!;
        const v = cmd.input.ExpressionAttributeValues;
        if (cmd.input.ConditionExpression?.startsWith("passwordHash = ") && u.passwordHash !== v[":old"]) {
          throw Object.assign(new Error("cond"), { name: "ConditionalCheckFailedException" });
        }
        updates.push(cmd.input);
        if (v[":h"]) u.passwordHash = v[":h"];
        if (cmd.input.UpdateExpression.includes("passwordResetRequestedAt = :n")) u.passwordResetRequestedAt = v[":n"];
        return {};
      }
      return {};
    },
  },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  parseBody: (e: any) => JSON.parse(e.body || "{}"),
  hashPassword: async (p: string) => `hashed:${p}`,
}));

import { forgot, reset } from "./password-reset";

const call = (fn: typeof forgot, body: unknown) =>
  fn({ requestContext: { http: { method: "POST" } }, body: JSON.stringify(body) });
const tokenFrom = (text: string) => decodeURIComponent(/token=([^\s]+)/.exec(text)![1]);

beforeEach(() => {
  sent.length = 0;
  updates.length = 0;
  users = [
    { id: "u1", email: "member@gmail.com", name: "Asha", passwordHash: "hashed:old-password" },
    { id: "u2", email: "qa-day48@example.com", name: "QA", passwordHash: "x", isTestAccount: true },
  ];
});

describe("forgot password", () => {
  test("emails a reset link to a real member", async () => {
    expect((await call(forgot, { email: "Member@Gmail.com" })).statusCode).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("member@gmail.com");
    expect(sent[0].text).toContain("https://10x.vedics.net/reset-password/?token=");
  });

  test("unknown address: same answer, no email", async () => {
    const r = await call(forgot, { email: "nobody@gmail.com" });
    expect(r.statusCode).toBe(200);
    expect(sent).toHaveLength(0);
  });

  test("test accounts are never mailed", async () => {
    expect((await call(forgot, { email: "qa-day48@example.com" })).statusCode).toBe(200);
    expect(sent).toHaveLength(0);
  });

  test("a second request within a minute sends nothing more", async () => {
    await call(forgot, { email: "member@gmail.com" });
    await call(forgot, { email: "member@gmail.com" });
    expect(sent).toHaveLength(1);
  });
});

describe("reset password", () => {
  test("a valid link sets the new password once, then is spent", async () => {
    await call(forgot, { email: "member@gmail.com" });
    const token = tokenFrom(sent[0].text);
    const first = await call(reset, { token, password: "new-password-1" });
    expect(first.statusCode).toBe(200);
    expect(users[0].passwordHash).toBe("hashed:new-password-1");
    const again = await call(reset, { token, password: "another-pass-2" });
    expect(again.statusCode).toBe(400);
    expect(users[0].passwordHash).toBe("hashed:new-password-1");
  });

  test("rejects short passwords and forged tokens", async () => {
    expect((await call(reset, { token: "x", password: "short" })).statusCode).toBe(400);
    expect((await call(reset, { token: "not-a-token", password: "long-enough-1" })).statusCode).toBe(400);
  });
});
