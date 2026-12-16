// @ts-nocheck
import { apiGet, apiSendJson, CliError } from '../api-client.js';
import { formatDetails } from '../format.js';

export function soundcloudConnectUrl(apiUrl) {
  try {
    const url = new URL(apiUrl);
    if (url.hostname.startsWith('api.')) {
      url.hostname = url.hostname.slice(4);
      return `${url.origin}/dashboard/upload/import/soundcloud`;
    }
    return `${url.origin}/api/me/soundcloud/oauth/start`;
  } catch {
    return `${apiUrl}/api/me/soundcloud/oauth/start`;
  }
}

function formatStatus(status) {
  return formatDetails([
    ['Connected', status.connected ? 'yes' : 'no'],
    ['Configured', status.configured ? 'yes' : 'no'],
  ]);
}

export async function runSoundcloudStatus(
  config,
  { json = false, fetchImpl } = {},
) {
  const status = await apiGet('/api/me/soundcloud', config, { fetchImpl });
  if (json) {
    return JSON.stringify(status, null, 2);
  }
  return formatStatus(status);
}

export async function runSoundcloudConnect(
  config,
  { json = false, fetchImpl } = {},
) {
  const status = await apiGet('/api/me/soundcloud', config, { fetchImpl });
  if (!status.configured) {
    throw new CliError(
      'SoundCloud OAuth is not configured on this server. Ask the server admin to set the SoundCloud client id and secret.',
    );
  }
  const url = soundcloudConnectUrl(config.apiUrl);
  if (json) {
    return JSON.stringify({ ...status, url }, null, 2);
  }
  if (status.connected) {
    return `${formatStatus(status)}\n\nSoundCloud is already connected. Import tracks with \`tahti import soundcloud\`.`;
  }
  return [
    formatStatus(status),
    '',
    'Open this URL in a browser where you are signed in to Tahti:',
    url,
    '',
    'Then run `tahti import soundcloud` to list your downloadable tracks.',
  ].join('\n');
}

export async function runSoundcloudDisconnect(
  config,
  { json = false, fetchImpl } = {},
) {
  const status = await apiSendJson(
    'DELETE',
    '/api/me/soundcloud',
    undefined,
    config,
    { fetchImpl },
  );
  if (json) {
    return JSON.stringify(status, null, 2);
  }
  return `SoundCloud disconnected.\n\n${formatStatus(status)}`;
}
