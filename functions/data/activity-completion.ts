import { ok, err, CORS_HEADERS, getUserFromEvent, parseBody } from '../lib/utils';
import {
  CompletionValidationError,
  listCompletions,
  parseCompletionFields,
  recordCompletion,
} from '../lib/activity-completion';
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

  return err(405, 'Method not allowed');
}
