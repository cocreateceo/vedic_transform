// Idempotency helpers for the Seal submission path — pure, unit-tested.
//
// The client sends `Idempotency-Key: {runId}:{operation}`; the server scopes
// it by the AUTHENTICATED user (never a client-supplied id) and stores it —
// with a canonical payload hash — on the business row itself. Because the
// journal rows are day-upserts, business write + idempotency marker are one
// atomic single-item write: a crash after commit but before the HTTP
// response replays safely on retry.

import { createHash } from 'node:crypto';

const KEY_RE = /^[A-Za-z0-9_.:-]{1,128}$/;

/** Letters, digits, hyphen, underscore, colon, period; ≤128 chars; no
 *  whitespace. Never contains private text by construction. */
export function validateIdempotencyKey(key: unknown): key is string {
  return typeof key === 'string' && KEY_RE.test(key);
}

/** Deterministic JSON: object keys sorted at every depth. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .map(
        (k) =>
          `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`,
      );
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

/**
 * SHA-256 over the canonical normalized business payload. The SAME
 * normalized object must be used for hashing and persistence. Never log
 * the canonical input — it contains the private journal text.
 */
export function canonicalPayloadHash(
  operation:
    | 'gratitude'
    | 'intention'
    | 'checkin'
    | 'thought-reset'
    | 'standalone-gratitude',
  payload: Record<string, unknown>,
): string {
  return createHash('sha256')
    .update(stableStringify({ schemaVersion: 1, operation, payload }))
    .digest('hex');
}
