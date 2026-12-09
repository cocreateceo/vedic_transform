// Provider-agnostic email sender. The lifecycle cron calls `sendEmail()` and
// never knows which backend delivers it. Until a real provider is wired, the
// default "console" adapter just logs — so the whole pipeline (decision →
// render → send → dedup) is deployable and testable without an account.
//
// To go live: set EMAIL_PROVIDER=ses on the cron (sst.config.ts). The SES
// adapter below is wired and the cron has ses:SendEmail permission.

import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

export interface OutboundEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

type Provider = "console" | "ses";

const RESERVED_DOMAIN = /@(?:[^@]+\.)?(?:example\.(?:com|org|net)|test|invalid|localhost)$/i;

/** Addresses that must never be mailed: test accounts and reserved domains
 *  (they can only bounce, which hurts the sending domain's reputation). */
export function isMailable<T extends { email?: string; isTestAccount?: boolean }>(
  u: T,
): u is T & { email: string } {
  if (!u.email || u.isTestAccount) return false;
  return !RESERVED_DOMAIN.test(u.email.trim());
}

function provider(): Provider {
  return (process.env.EMAIL_PROVIDER as Provider) || "console";
}

/** Logs the email instead of sending. The no-op default for the scaffold. */
function sendViaConsole(email: OutboundEmail): boolean {
  console.log(`[email:console] → ${email.to} :: ${email.subject}`);
  return true;
}

/**
 * Amazon SES v2 — the sender the other cocreateidea products in this AWS
 * account use (Vedic Astro sends from noreply@cocreateidea.com, a verified
 * identity with production access). EMAIL_FROM overrides the address.
 */
let ses: SESv2Client | null = null;
async function sendViaSes(email: OutboundEmail): Promise<boolean> {
  ses ??= new SESv2Client({});
  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: process.env.EMAIL_FROM || "10X Vedic <noreply@cocreateidea.com>",
      Destination: { ToAddresses: [email.to] },
      Content: {
        Simple: {
          Subject: { Data: email.subject, Charset: "UTF-8" },
          Body: {
            Html: { Data: email.html, Charset: "UTF-8" },
            Text: { Data: email.text, Charset: "UTF-8" },
          },
        },
      },
    }),
  );
  return true;
}

/**
 * Dispatch one email through the configured provider. Returns true only when
 * the message was actually handed off (console counts — it's the no-op
 * provider). The caller records a true result for dedup.
 */
export async function sendEmail(email: OutboundEmail): Promise<boolean> {
  try {
    switch (provider()) {
      case "ses":
        return await sendViaSes(email);
      case "console":
      default:
        return sendViaConsole(email);
    }
  } catch (e) {
    console.error("sendEmail error:", e);
    return false;
  }
}
