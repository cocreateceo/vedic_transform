import { ok, err, CORS_HEADERS, getUserFromEvent, parseBody } from '../lib/utils';
import {
  CompletionValidationError,
  currentJourneyDay,
  listAllCompletions,
  listCompletions,
  parseCompletionFields,
  recordCompletion,
  removeSelfReport,
} from '../lib/activity-completion';
import { parseOccurrenceId } from '../../shared/journey-domain/occurrence';
import { getActivity } from '../../shared/journey-domain/activities';
import { dateKeyFor } from '../../shared/journey-domain/journey-day';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export async function handler(event: any) {
  if (event.requestContext?.http?.method === 'OPTIONS')
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };

  const user = await getUserFromEvent(event);
  if (!user) return err(401, 'Unauthorized');

  const method = event.requestContext?.http?.method;

  if (method === 'GET') {
    if (event.queryStringParameters?.all === 'true') {
      return ok({ completions: await listAllCompletions(user.id) });
    }
    const raw = event.queryStringParameters?.date;
    const date = typeof raw === 'string' && DATE_KEY.test(raw) ? raw : dateKeyFor(new Date());
    return ok({ completions: await listCompletions(user.id, date) });
  }

  if (method === 'POST') {
    const body = parseBody(event);
    let fields;
    try {
      fields = parseCompletionFields(body);
    } catch (e) {
      if (e instanceof CompletionValidationError) return err(400, e.message);
      throw e;
    }
    if (!fields) return err(400, 'activityId is required');

    // "I practised on my own": a member ticks today's plan slot. Allowed for
    // any activity, but only for an occurrence on the member's CURRENT
    // journey day (a future-day preview can never be ticked). Ledger only:
    // no check-in, so no karma, streak or certificate credit.
    if (body.selfReported === true) {
      if (!fields.occurrenceId) return err(400, 'occurrenceId is required for a self-report');
      const day = parseOccurrenceId(fields.occurrenceId)!.journeyDay;
      const current = await currentJourneyDay(user.id, new Date());
      if (current < 1 || day !== Math.min(current, 48)) {
        return err(400, 'Only today\'s plan can be ticked');
      }
      const r = await recordCompletion({ userId: user.id, fields, source: 'self-report' });
      return ok({ success: true, recorded: r.recorded, completion: r.completion });
    }

    // Only activities with no practice screen complete here. Sessions and
    // journal activities complete through their own handlers, so a client
    // cannot mark a meditation done without meditating.
    const kind = getActivity(fields.activityId)!.destination.kind;
    if (kind !== 'inline' && kind !== 'route') {
      return err(400, 'This activity is completed through its practice, not directly');
    }

    const r = await recordCompletion({ userId: user.id, fields, source: 'inline' });
    return ok({ success: true, recorded: r.recorded, completion: r.completion });
  }

  if (method === 'DELETE') {
    const occ = event.queryStringParameters?.occ;
    if (!parseOccurrenceId(occ)) return err(400, 'occ is required');
    const removed = await removeSelfReport(user.id, dateKeyFor(new Date()), occ);
    return ok({ success: true, removed });
  }

  return err(405, 'Method not allowed');
}
