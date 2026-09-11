// The activity completion ledger: validation, one write path, one read.
//
// Every handler that can complete an activity (check-in, journal, the
// inline endpoint) calls recordCompletion. The ledger is additive: it never
// replaces a check-in or a journal row, and never touches karma or streaks.

import { Resource } from 'sst';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { db } from './utils';
import {
  getActivity,
  type ActivityId,
  type DayWindow,
} from '../../shared/journey-domain/activities';
import { makeOccurrenceId, parseOccurrenceId } from '../../shared/journey-domain/occurrence';
import { getJourneyPhase, type PhaseId } from '../../shared/journey-domain/phases';
import { dateKeyFor, journeyDayFor } from '../../shared/journey-domain/journey-day';

export class CompletionValidationError extends Error {}

export type CompletionSource = 'session' | 'journal' | 'checkin' | 'inline';

export interface CompletionFields {
  activityId: ActivityId;
  occurrenceId: string | null;
  runId: string | null;
}

export interface ActivityCompletion {
  userId: string;
  sk: string;
  dateKey: string;
  journeyDay: number;
  phaseId: PhaseId;
  occurrenceId: string;
  activityId: ActivityId;
  window: DayWindow;
  source: CompletionSource;
  runId?: string;
  durationMinutes?: number;
  occurredAt: string;
}

/**
 * Reads the optional ledger fields off a request body. Returns null when
 * the caller sent none (legacy clients keep working). Throws on anything
 * malformed so the handler can answer 400 before writing anything.
 */
export function parseCompletionFields(
  body: Record<string, unknown>,
): CompletionFields | null {
  const { activityId, occurrenceId, runId } = body;
  if (activityId === undefined && occurrenceId === undefined) return null;

  const activity = typeof activityId === 'string' ? getActivity(activityId) : undefined;
  if (!activity) throw new CompletionValidationError('Unknown activityId');

  let occ: string | null = null;
  if (occurrenceId !== undefined && occurrenceId !== null) {
    const parsed = parseOccurrenceId(occurrenceId);
    if (!parsed) throw new CompletionValidationError('Malformed occurrenceId');
    if (parsed.activityId !== activity.id)
      throw new CompletionValidationError('occurrenceId does not match activityId');
    const allowed =
      parsed.window === 'anytime' ||
      activity.windows.includes('anytime') ||
      activity.windows.includes(parsed.window);
    if (!allowed) throw new CompletionValidationError('Window not allowed for this activity');
    occ = occurrenceId as string;
  }

  return {
    activityId: activity.id,
    occurrenceId: occ,
    runId: typeof runId === 'string' && runId.length > 0 ? runId : null,
  };
}

/** Practices are `session`; everything else arriving via check-in is `checkin`. */
export function sourceForCheckin(activityId: ActivityId): 'session' | 'checkin' {
  return getActivity(activityId)?.destination.kind === 'session' ? 'session' : 'checkin';
}

/** Journal op -> the one activity that op fulfils. */
export const JOURNAL_OP_ACTIVITY: Record<string, ActivityId> = {
  gratitude: 'gratitude-journal',
  intention: 'intention',
  'thought-reset': 'thought-reset',
  'standalone-gratitude': 'gratitude',
};

async function currentJourneyDay(userId: string, now: Date): Promise<number> {
  const res = await db.send(new QueryCommand({
    TableName: Resource.Journeys.name,
    IndexName: 'userId-index',
    KeyConditionExpression: 'userId = :u',
    ExpressionAttributeValues: { ':u': userId },
  }));
  const active = (res.Items || []).find((j: any) => j.isActive);
  return journeyDayFor(active?.startDate ?? null, now);
}

export async function recordCompletion(args: {
  userId: string;
  fields: CompletionFields;
  source: CompletionSource;
  durationMinutes?: number | null;
  now?: Date;
}): Promise<{ recorded: boolean; completion: ActivityCompletion }> {
  const now = args.now ?? new Date();
  const { activityId, runId } = args.fields;

  const occurrenceId =
    args.fields.occurrenceId ??
    makeOccurrenceId(await currentJourneyDay(args.userId, now), 'anytime', activityId);
  const parsed = parseOccurrenceId(occurrenceId)!;
  const dateKey = dateKeyFor(now);

  const completion: ActivityCompletion = {
    userId: args.userId,
    sk: `${dateKey}#${occurrenceId}`,
    dateKey,
    journeyDay: parsed.journeyDay,
    phaseId: getJourneyPhase(parsed.journeyDay).id,
    occurrenceId,
    activityId,
    window: parsed.window,
    source: args.source,
    ...(runId ? { runId } : {}),
    ...(typeof args.durationMinutes === 'number' ? { durationMinutes: args.durationMinutes } : {}),
    occurredAt: now.toISOString(),
  };

  try {
    await db.send(new PutCommand({
      TableName: Resource.ActivityCompletions.name,
      Item: completion,
      ConditionExpression: 'attribute_not_exists(sk)',
    }));
    return { recorded: true, completion };
  } catch (e: any) {
    if (e?.name === 'ConditionalCheckFailedException') return { recorded: false, completion };
    throw e;
  }
}

export async function listCompletions(
  userId: string,
  dateKey: string,
): Promise<ActivityCompletion[]> {
  const res = await db.send(new QueryCommand({
    TableName: Resource.ActivityCompletions.name,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :d)',
    ExpressionAttributeValues: { ':u': userId, ':d': `${dateKey}#` },
  }));
  return (res.Items || []) as ActivityCompletion[];
}
