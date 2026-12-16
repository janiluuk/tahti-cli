// @ts-nocheck
import { apiGet, apiSendNoContent, CliError } from '../api-client.js';
import { formatDate, formatTable } from '../format.js';

export function formatSessionsTable(sessions) {
  return formatTable(
    ['ID', 'DEVICE', 'CURRENT', 'IP', 'COUNTRY', 'CREATED', 'LAST USED'],
    sessions.map((session) => [
      session.id,
      session.deviceLabel,
      session.current ? 'yes' : '',
      session.ipAddress,
      session.countryCode,
      formatDate(session.createdAt),
      formatDate(session.lastUsedAt),
    ]),
  );
}

export async function runSessionsList(config, { json = false } = {}) {
  const result = await apiGet('/api/me/sessions', config);
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const sessions = result.sessions ?? [];
  if (sessions.length === 0) {
    return 'No active sessions.';
  }
  return formatSessionsTable(sessions);
}

export async function runSessionsRevoke(
  config,
  id,
  { all = false, yes = false } = {},
) {
  if (all && id) {
    throw new CliError('Give a session id or --all, not both.');
  }
  if (all) {
    if (!yes) {
      throw new CliError(
        'This signs out all active sessions, including this one. Add --yes to confirm.',
      );
    }
    await apiSendNoContent('DELETE', '/api/me/sessions', config);
    return 'Signed out of all sessions.';
  }
  if (!id) {
    throw new CliError(
      'Missing session id.\nRun `tahti sessions revoke --help` for usage.',
    );
  }
  await apiSendNoContent(
    'DELETE',
    `/api/me/sessions/${encodeURIComponent(id)}`,
    config,
  );
  return `Revoked session ${id}.`;
}
