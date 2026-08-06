import { describe, expect, test } from "vitest";
import {
  canonicalPayloadHash,
  stableStringify,
  validateIdempotencyKey,
} from "./idempotency";

describe("validateIdempotencyKey", () => {
  test("accepts the client's stable {runId}:{operation} shape", () => {
    expect(validateIdempotencyKey("a1b2c3d4-e5f6-7890:gratitude")).toBe(true);
    expect(validateIdempotencyKey("run_1.2:checkin")).toBe(true);
  });

  test("rejects whitespace, empties, oversize, and junk types", () => {
    expect(validateIdempotencyKey("has space:gratitude")).toBe(false);
    expect(validateIdempotencyKey("")).toBe(false);
    expect(validateIdempotencyKey("x".repeat(129))).toBe(false);
    expect(validateIdempotencyKey(null)).toBe(false);
    expect(validateIdempotencyKey(42)).toBe(false);
    expect(validateIdempotencyKey("bad\nkey")).toBe(false);
  });
});

describe("canonicalPayloadHash", () => {
  test("key order never changes the hash; payload changes always do", () => {
    const a = canonicalPayloadHash("gratitude", {
      gratitude1: "line one\nline two",
      gratitude2: null,
      gratitude3: null,
    });
    const b = canonicalPayloadHash("gratitude", {
      gratitude3: null,
      gratitude1: "line one\nline two",
      gratitude2: null,
    });
    expect(a).toBe(b);
    const c = canonicalPayloadHash("gratitude", {
      gratitude1: "different words",
      gratitude2: null,
      gratitude3: null,
    });
    expect(c).not.toBe(a);
  });

  test("operation participates in the hash — same runId across operations is safe", () => {
    const g = canonicalPayloadHash("gratitude", { v: "x" });
    const i = canonicalPayloadHash("intention", { v: "x" });
    expect(g).not.toBe(i);
  });

  test("multiline text hashes intact (never split on newlines)", () => {
    const one = canonicalPayloadHash("gratitude", { gratitude1: "a\nb\nc", gratitude2: null, gratitude3: null });
    const split = canonicalPayloadHash("gratitude", { gratitude1: "a", gratitude2: "b", gratitude3: "c" });
    expect(one).not.toBe(split);
  });

  test("stableStringify sorts nested structures deterministically", () => {
    expect(stableStringify({ b: [1, { z: 1, a: 2 }], a: null })).toBe(
      '{"a":null,"b":[1,{"a":2,"z":1}]}',
    );
  });
});
