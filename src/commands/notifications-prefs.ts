// @ts-nocheck
import { apiGet, apiSendJson, CliError } from '../api-client.js';
import { formatDetails, formatTable } from '../format.js';

function parseOnOff(flag, value) {
  if (value === undefined) {
    return undefined;
  }
  const normalized = String(value).trim().toLowerCase();
  if (['on', 'true', 'yes', '1'].includes(normalized)) {
    return true;
  }
  if (['off', 'false', 'no', '0'].includes(normalized)) {
    return false;
  }
  throw new CliError(`Invalid ${flag} "${value}". Expected on or off.`);
}

export function notificationPreferencesBody(values) {
  const body = {};
  const pairs = {
    moneyEmail: 'notifyMoneyMovesEmail',
    moneyInapp: 'notifyMoneyMovesInApp',
    listenerEmail: 'notifyListenerActivityEmail',
    weeklyRecap: 'notifyWeeklyRecapEmail',
    studioJobs: 'notifyStudioJobsInApp',
  };
  for (const [key, field] of Object.entries(pairs)) {
    const parsed = parseOnOff(
      `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      values[key],
    );
    if (parsed !== undefined) {
      body[field] = parsed;
    }
  }
  return body;
}

function formatPrefs(prefs) {
  return formatDetails([
    ['Money moves email', prefs.notifyMoneyMovesEmail ? 'on' : 'off'],
    ['Money moves in-app', prefs.notifyMoneyMovesInApp ? 'on' : 'off'],
    [
      'Listener activity email',
      prefs.notifyListenerActivityEmail ? 'on' : 'off',
    ],
    ['Weekly recap email', prefs.notifyWeeklyRecapEmail ? 'on' : 'off'],
    ['Studio jobs in-app', prefs.notifyStudioJobsInApp ? 'on' : 'off'],
  ]);
}

export async function runNotificationsPrefs(
  config,
  {
    moneyEmail,
    moneyInapp,
    listenerEmail,
    weeklyRecap,
    studioJobs,
    json = false,
  } = {},
) {
  const body = notificationPreferencesBody({
    moneyEmail,
    moneyInapp,
    listenerEmail,
    weeklyRecap,
    studioJobs,
  });
  const updated = Object.keys(body).length > 0;
  const result = updated
    ? await apiSendJson(
        'PATCH',
        '/api/me/notification-preferences',
        body,
        config,
      )
    : await apiGet('/api/me/notification-preferences', config);
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  return `${formatPrefs(result)}${updated ? '\n\nPreferences saved.' : ''}`;
}

export async function runNotificationsUnread(config, { json = false } = {}) {
  const result = await apiGet('/api/me/notifications/unread-counts', config);
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  if (!result.total) {
    return 'No unread notifications.';
  }
  const rows = Object.entries(result.byKind ?? {}).map(([kind, count]) => [
    kind,
    count,
  ]);
  return `${formatTable(['KIND', 'UNREAD'], rows)}\n\n${result.total} unread total.`;
}
