import { describe, expect, test } from "vitest";
import { loginUrlFor, safeReturnPath } from "./safe-return";

describe("safeReturnPath", () => {
  test("accepts same-site paths with query strings", () => {
    expect(safeReturnPath("/sessions/?practice=breathing")).toBe("/sessions/?practice=breathing");
    expect(safeReturnPath("/dashboard")).toBe("/dashboard");
  });

  test("rejects off-site and malformed targets", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example/x",
      "/\\evil.example",
      "javascript:alert(1)",
      "sessions",
      "/x\n/y",
      "",
      null,
      undefined,
    ]) {
      expect(safeReturnPath(bad as string)).toBeNull();
    }
  });

  test("rejects loops back into the auth pages", () => {
    expect(safeReturnPath("/login/?next=/x")).toBeNull();
    expect(safeReturnPath("/onboarding")).toBeNull();
    expect(safeReturnPath("/register/")).toBeNull();
  });
});

describe("loginUrlFor", () => {
  test("encodes the return path", () => {
    expect(loginUrlFor("/sessions/?practice=sleep")).toBe(
      "/login/?next=%2Fsessions%2F%3Fpractice%3Dsleep",
    );
    expect(loginUrlFor("/sessions/?practice=sleep", "signup")).toBe(
      "/login/?tab=signup&next=%2Fsessions%2F%3Fpractice%3Dsleep",
    );
  });

  test("drops an unsafe return path", () => {
    expect(loginUrlFor("https://evil.example")).toBe("/login/");
  });
});
