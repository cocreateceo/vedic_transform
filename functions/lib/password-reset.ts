// Password-reset links. Stateless and single-use:
// - a JWT signed with the existing JwtSecret, but for its own audience, so it
//   can never be used as a session token (getUserFromEvent checks the API
//   audience);
// - it carries a fingerprint of the user's current password hash, so the
//   link stops working the moment the password changes (including after it
//   is used once);
// - it expires after an hour.

import { createHash } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { Resource } from "sst";

const ISSUER = "vedic-transform";
const AUDIENCE = "vedic-transform-password-reset";
export const RESET_TTL_MINUTES = 60;
export const MIN_PASSWORD_LENGTH = 8;

const secret = () => new TextEncoder().encode(Resource.JwtSecret.value);

/** Short fingerprint of the stored hash ("" for Google-only accounts). */
export function hashFingerprint(passwordHash: string | undefined): string {
  return createHash("sha256").update(`reset:${passwordHash ?? ""}`).digest("hex").slice(0, 24);
}

export async function createResetToken(userId: string, passwordHash: string | undefined): Promise<string> {
  return new SignJWT({ fp: hashFingerprint(passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setExpirationTime(`${RESET_TTL_MINUTES}m`)
    .sign(secret());
}

/** Returns the user id and fingerprint, or null when invalid or expired. */
export async function readResetToken(token: string): Promise<{ userId: string; fp: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: ISSUER, audience: AUDIENCE });
    if (typeof payload.sub !== "string" || typeof payload.fp !== "string") return null;
    return { userId: payload.sub, fp: payload.fp };
  } catch {
    return null;
  }
}

export function resetEmail(name: string, link: string): { subject: string; html: string; text: string } {
  const safeName = name.replace(/[<>&"]/g, "");
  const subject = "Reset your 10X Vedic password";
  const text = `Namaste ${safeName},\n\nSomeone (hopefully you) asked to reset the password for your 10X Vedic account. Open this link within ${RESET_TTL_MINUTES} minutes to choose a new one:\n\n${link}\n\nIf you didn't ask for this, you can ignore this email; your password stays the same.\n\nQuestions? contact@cocreateidea.com`;
  const html = `<!doctype html><html><body style="margin:0;background:#f7f1e6;font-family:system-ui,-apple-system,sans-serif;color:#1f1a14">
  <div style="max-width:520px;margin:0 auto;padding:40px 28px">
    <div style="color:#8a3917;letter-spacing:2px;font-size:13px;font-weight:600;margin-bottom:28px">10X VEDIC</div>
    <h1 style="font-size:24px;margin:0 0 12px">Reset your password</h1>
    <p style="font-size:16px;line-height:1.6;margin:0 0 24px">Namaste ${safeName}, someone (hopefully you) asked to reset the password for your 10X Vedic account. The link works for ${RESET_TTL_MINUTES} minutes.</p>
    <a href="${link}" style="display:inline-block;background:#9a3412;color:#ffffff;font-weight:600;text-decoration:none;padding:14px 28px;border-radius:12px">Choose a new password</a>
    <p style="font-size:14px;line-height:1.6;color:#4b4237;margin:28px 0 0">If you didn't ask for this, ignore this email; your password stays the same. Questions? <a href="mailto:contact@cocreateidea.com" style="color:#8a3917">contact@cocreateidea.com</a></p>
  </div></body></html>`;
  return { subject, html, text };
}
