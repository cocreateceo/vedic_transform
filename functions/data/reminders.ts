import { Resource } from 'sst';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { db, ok, err, CORS_HEADERS, getUserFromEvent ,parseBody } from '../lib/utils';

export async function handler(event: any) {
  if (event.requestContext?.http?.method === 'OPTIONS')
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };

  const user = await getUserFromEvent(event);
  if (!user) return err(401, 'Unauthorized');

  const method = event.requestContext?.http?.method;

  if (method === 'GET') {
    const result = await db.send(new GetCommand({
      TableName: Resource.ReminderSettings.name,
      Key: { userId: user.id },
    }));

    if (!result.Item) {
      // Return defaults
      return ok({
        settings: {
          userId: user.id,
          morningEnabled: true,
          morningTime: '05:00',
          eveningEnabled: true,
          eveningTime: '21:00',
          sandhyaEnabled: false,
          sandhyaMorningTime: '06:00',
          sandhyaNoonTime: '12:00',
          sandhyaEveningTime: '18:00',
          streakWarningEnabled: true,
          streakWarningTime: '20:00',
          dailyDigestEnabled: false,
          weeklyDigestEnabled: true,
          weeklyDigestDay: 'sunday',
          emailNotifications: true,
          pushNotifications: false,
          emailOptOut: false,
          timezone: 'UTC',
        },
      });
    }

    // emailsSent is the cron's bookkeeping, not a setting.
    const { emailsSent: _sent, ...settings } = result.Item;
    return ok({ settings: { ...settings, emailOptOut: settings.emailOptOut === true } });
  }

  if (method === 'PUT') {
    const body = parseBody(event);
    const now = new Date().toISOString();

    const fields: Record<string, unknown> = {
      morningEnabled: body.morningEnabled ?? true,
      morningTime: body.morningTime ?? '05:00',
      eveningEnabled: body.eveningEnabled ?? true,
      eveningTime: body.eveningTime ?? '21:00',
      sandhyaEnabled: body.sandhyaEnabled ?? false,
      sandhyaMorningTime: body.sandhyaMorningTime ?? '06:00',
      sandhyaNoonTime: body.sandhyaNoonTime ?? '12:00',
      sandhyaEveningTime: body.sandhyaEveningTime ?? '18:00',
      streakWarningEnabled: body.streakWarningEnabled ?? true,
      streakWarningTime: body.streakWarningTime ?? '20:00',
      dailyDigestEnabled: body.dailyDigestEnabled ?? false,
      weeklyDigestEnabled: body.weeklyDigestEnabled ?? true,
      weeklyDigestDay: body.weeklyDigestDay ?? 'sunday',
      emailNotifications: body.emailNotifications ?? true,
      pushNotifications: body.pushNotifications ?? false,
      timezone: body.timezone ?? 'UTC',
      updatedAt: now,
    };
    // Only touch emailOptOut when the form sends it, so an unsubscribe made
    // from an email link survives an unrelated settings save.
    if (typeof body.emailOptOut === 'boolean') fields.emailOptOut = body.emailOptOut;

    // UpdateCommand, not Put: the item also holds the lifecycle cron's
    // emailsSent record, which a whole-item Put would erase.
    const names: Record<string, string> = { '#createdAt': 'createdAt' };
    const values: Record<string, unknown> = { ':createdAt': now };
    const sets = Object.entries(fields).map(([k, v]) => {
      names[`#${k}`] = k;
      values[`:${k}`] = v;
      return `#${k} = :${k}`;
    });
    sets.push('#createdAt = if_not_exists(#createdAt, :createdAt)');
    await db.send(new UpdateCommand({
      TableName: Resource.ReminderSettings.name,
      Key: { userId: user.id },
      UpdateExpression: `SET ${sets.join(', ')}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    }));

    return ok({ success: true });
  }

  return err(405, 'Method not allowed');
}
