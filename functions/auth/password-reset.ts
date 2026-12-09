// POST /auth/forgot { email }          → always 200 (never reveals whether an account exists)
// POST /auth/reset  { token, password } → sets the new password; the link is then spent

import { Resource } from "sst";
import { GetCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { db, ok, err, CORS_HEADERS, hashPassword, parseBody } from "../lib/utils";
import { sendEmail, isMailable } from "../lib/email";
import {
  MIN_PASSWORD_LENGTH,
  createResetToken,
  hashFingerprint,
  readResetToken,
  resetEmail,
} from "../lib/password-reset";

const APP_URL = process.env.APP_URL || "https://10x.vedics.net";
/** One reset email per account per this many seconds. */
const RESEND_GAP_SECONDS = 60;

export async function forgot(event: any) {
  if (event.requestContext?.http?.method === "OPTIONS")
    return { statusCode: 200, headers: CORS_HEADERS, body: "" };

  const { email } = parseBody(event);
  if (typeof email !== "string" || !email.includes("@")) return err(400, "Enter your email address");
  const done = ok({ success: true });

  try {
    const found = await db.send(
      new QueryCommand({
        TableName: Resource.Users.name,
        IndexName: "email-index",
        KeyConditionExpression: "email = :e",
        ExpressionAttributeValues: { ":e": email.trim().toLowerCase() },
        Limit: 1,
      }),
    );
    const user = found.Items?.[0];
    if (!user || !isMailable(user)) return done;

    const last = user.passwordResetRequestedAt ? Date.parse(user.passwordResetRequestedAt) : 0;
    if (Date.now() - last < RESEND_GAP_SECONDS * 1000) return done;

    const token = await createResetToken(user.id, user.passwordHash);
    const link = `${APP_URL}/reset-password/?token=${encodeURIComponent(token)}`;
    const sent = await sendEmail({ to: user.email, ...resetEmail(user.name || "friend", link) });
    if (sent) {
      await db.send(
        new UpdateCommand({
          TableName: Resource.Users.name,
          Key: { id: user.id },
          UpdateExpression: "SET passwordResetRequestedAt = :n",
          ExpressionAttributeValues: { ":n": new Date().toISOString() },
        }),
      );
    }
  } catch (e) {
    console.error("forgot-password error", e);
  }
  return done;
}

export async function reset(event: any) {
  if (event.requestContext?.http?.method === "OPTIONS")
    return { statusCode: 200, headers: CORS_HEADERS, body: "" };

  const { token, password } = parseBody(event);
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH)
    return err(400, `Use at least ${MIN_PASSWORD_LENGTH} characters`);

  const claim = typeof token === "string" ? await readResetToken(token) : null;
  const expired = "This reset link has expired or was already used. Ask for a new one.";
  if (!claim) return err(400, expired);

  try {
    const res = await db.send(new GetCommand({ TableName: Resource.Users.name, Key: { id: claim.userId } }));
    const user = res.Item;
    if (!user || hashFingerprint(user.passwordHash) !== claim.fp) return err(400, expired);

    const now = new Date().toISOString();
    await db.send(
      new UpdateCommand({
        TableName: Resource.Users.name,
        Key: { id: user.id },
        UpdateExpression: "SET passwordHash = :h, passwordChangedAt = :n, updatedAt = :n REMOVE passwordResetRequestedAt",
        // Spend the link exactly once even if two requests race.
        ConditionExpression: user.passwordHash ? "passwordHash = :old" : "attribute_not_exists(passwordHash)",
        ExpressionAttributeValues: {
          ":h": await hashPassword(password),
          ":n": now,
          ...(user.passwordHash ? { ":old": user.passwordHash } : {}),
        },
      }),
    );
    return ok({ success: true, email: user.email });
  } catch (e: any) {
    if (e?.name === "ConditionalCheckFailedException") return err(400, expired);
    console.error("reset-password error", e);
    return err(500, "We couldn't change your password. Please try again.");
  }
}
