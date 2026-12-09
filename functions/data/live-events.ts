// GET  /events                — public listing (upcoming, then past)
// GET  /events/{id}/calendar  — .ics for one event (stable UID)
// POST /admin/events          — admin create-or-update, keyed by id
import { Resource } from 'sst';
import { GetCommand, PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { db, ok, err, CORS_HEADERS } from '../lib/utils';
import { getAdminFromEvent } from '../lib/admin';
import { displayStatus, eventIcs, normalizeEvent, sortForListing, type LiveEvent } from '../lib/live-events';

async function allEvents(): Promise<LiveEvent[]> {
  const items: LiveEvent[] = [];
  let lastKey: Record<string, unknown> | undefined;
  do {
    const page = await db.send(new ScanCommand({ TableName: Resource.LiveEvents.name, ExclusiveStartKey: lastKey }));
    items.push(...((page.Items || []) as LiveEvent[]));
    lastKey = page.LastEvaluatedKey;
  } while (lastKey);
  return items;
}

export async function handler(event: any) {
  const method = event.requestContext?.http?.method;
  if (method === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: '' };
  const path: string = event.rawPath || event.requestContext?.http?.path || '';
  const now = new Date();

  if (method === 'GET' && path === '/events') {
    const events = sortForListing(await allEvents(), now).map((e) => ({
      ...e,
      displayStatus: displayStatus(e, now),
    }));
    return {
      ...ok({ events }),
      headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' },
    };
  }

  if (method === 'GET' && path.endsWith('/calendar')) {
    const id = event.pathParameters?.id;
    if (!id) return err(400, 'Missing event id');
    const res = await db.send(new GetCommand({ TableName: Resource.LiveEvents.name, Key: { id } }));
    if (!res.Item) return err(404, 'Event not found');
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="${id}.ics"`,
        'Cache-Control': 'public, max-age=300',
      },
      body: eventIcs(res.Item as LiveEvent),
    };
  }

  if (method === 'POST' && path === '/admin/events') {
    const admin = await getAdminFromEvent(event);
    if (!admin) return err(401, 'Unauthorized');
    let input: Record<string, unknown>;
    try {
      input = JSON.parse(event.body || '{}');
    } catch {
      return err(400, 'Body must be JSON');
    }
    const id = typeof input.id === 'string' ? input.id.trim() : '';
    const existing = id
      ? ((await db.send(new GetCommand({ TableName: Resource.LiveEvents.name, Key: { id } }))).Item as LiveEvent | undefined)
      : undefined;
    const result = normalizeEvent(input, now, existing);
    if (!result.ok) return { ...err(400, result.errors.join(' ')), body: JSON.stringify({ error: result.errors.join(' '), errors: result.errors }) };
    await db.send(new PutCommand({ TableName: Resource.LiveEvents.name, Item: result.event }));
    return ok({ event: result.event, updated: Boolean(existing) });
  }

  return err(405, 'Method not allowed');
}
