// Fires hourly. Scans users with an email + active journey, decides which
// lifecycle email (welcome / day-N milestone / completion / win-back) is due,
// renders it, sends it through the provider-agnostic sender, and records it on
// the user's ReminderSettings item so it never repeats.
//
// Sent keys are scoped to the journey ("<journeyId>:<key>") so a member's
// second cycle gets its own welcome and milestones. Test accounts and
// reserved domains (example.com and similar) are never mailed.

import { Resource } from "sst";
import { ScanCommand, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "../lib/utils";
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { getStreakForUser } from "../lib/push-time";
import { decideLifecycleEmail } from "../lib/lifecycle";
import { renderLifecycleEmail } from "../lib/email-templates";
import { sendEmail } from "../lib/email";
import { unsubscribeToken } from "../lib/email-token";

const APP_URL = process.env.APP_URL || "https://10x.vedics.net";
const API_URL = process.env.API_URL || "";

interface UserRow {
  id: string;
  email?: string;
  name?: string;
  isTestAccount?: boolean;
}

const RESERVED_DOMAIN = /@(?:[^@]+\.)?(?:example\.(?:com|org|net)|test|invalid|localhost)$/i;

/** Addresses the cron must never mail: test accounts and reserved domains. */
export function isMailable(u: UserRow): u is UserRow & { email: string } {
  if (!u.email || u.isTestAccount) return false;
  return !RESERVED_DOMAIN.test(u.email.trim());
}

async function activeJourney(userId: string): Promise<{ id: string; day: number } | null> {
  const res = await db.send(
    new QueryCommand({
      TableName: Resource.Journeys.name,
      IndexName: "userId-index",
      KeyConditionExpression: "userId = :u",
      ExpressionAttributeValues: { ":u": userId },
    }),
  );
  const j = (res.Items || []).find((x: any) => x.isActive);
  if (!j) return null;
  const day = Math.floor((Date.now() - new Date(j.startDate).getTime()) / 86400000) + 1;
  return { id: j.id, day };
}

interface ReminderRow {
  userId: string;
  emailOptOut?: boolean;
  emailsSent?: Set<string> | string[];
}

function sentSet(r: ReminderRow | undefined, journeyId: string): Set<string> {
  const raw = r?.emailsSent;
  if (!raw) return new Set();
  const prefix = `${journeyId}:`;
  const out = new Set<string>();
  for (const k of raw) if (k.startsWith(prefix)) out.add(k.slice(prefix.length));
  return out;
}

export async function handler() {
  const scan = await db.send(
    new ScanCommand({ TableName: Resource.Users.name }),
  );
  const users = (scan.Items || []) as UserRow[];

  let sent = 0;
  for (const u of users) {
    try {
      if (!isMailable(u)) continue;

      const settings = await db.send(
        new GetCommand({
          TableName: Resource.ReminderSettings.name,
          Key: { userId: u.id },
        }),
      );
      const s = settings.Item as ReminderRow | undefined;
      if (s?.emailOptOut) continue;

      const journey = await activeJourney(u.id);
      if (!journey || journey.day < 1) continue;
      const journeyDay = journey.day;

      const streak = await getStreakForUser(u.id);
      const lastCheckin: string | null = streak?.lastCheckin || null;
      const daysSinceLastCheckin =
        lastCheckin === null
          ? null
          : Math.floor((Date.now() - new Date(lastCheckin).getTime()) / 86400000);

      const key = decideLifecycleEmail({
        hasJourney: true,
        journeyDay,
        daysSinceLastCheckin,
        alreadySent: sentSet(s, journey.id),
      });
      if (!key) continue;

      const token = unsubscribeToken(u.id);
      const email = renderLifecycleEmail(key, {
        name: u.name || "friend",
        journeyDay: Math.min(journeyDay, 48),
        appUrl: APP_URL,
        unsubscribeUrl: `${API_URL}/data/email/unsubscribe?u=${encodeURIComponent(u.id)}&t=${token}`,
      });

      const ok = await sendEmail({ to: u.email, ...email });
      if (!ok) continue;

      // Record the key so it never re-sends (DynamoDB string set).
      await db.send(
        new UpdateCommand({
          TableName: Resource.ReminderSettings.name,
          Key: { userId: u.id },
          UpdateExpression: "ADD emailsSent :k",
          ExpressionAttributeValues: { ":k": new Set([`${journey.id}:${key}`]) },
        }),
      );
      sent++;
    } catch (e) {
      console.error("lifecycle-email error for user", u.id, e);
    }
  }

  console.log(`lifecycle-email: ${sent} sent`);
  return { sent };
}
