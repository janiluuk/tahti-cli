// @ts-nocheck
import { apiGet, apiPost, apiSendNoContent, CliError } from '../api-client.js';
import { formatDate, formatDetails, formatTable } from '../format.js';

const PERMISSIONS = ['READ', 'DOWNLOAD'];

function normalizePermission(permission) {
  if (permission === undefined) {
    return 'READ';
  }
  const normalized = String(permission).trim().toUpperCase();
  if (!PERMISSIONS.includes(normalized)) {
    throw new CliError('Invalid --permission. Expected read or download.');
  }
  return normalized;
}

function parseExpiresDays(value) {
  if (value === undefined || value === '') {
    return undefined;
  }
  const days = Number(value);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new CliError('Invalid --expires-days. Expected 1-365.');
  }
  return days;
}

export async function runLibraryShare(
  config,
  id,
  { user, permission, expiresDays, json = false } = {},
) {
  if (!id) {
    throw new CliError(
      'Missing sound id.\nRun `tahti library share --help` for usage.',
    );
  }
  const body = { permission: normalizePermission(permission) };
  const handle = user?.trim().replace(/^@/, '');
  if (handle) {
    body.granteeUsername = handle;
  }
  const days = parseExpiresDays(expiresDays);
  if (days !== undefined) {
    body.expiresInDays = days;
  }
  const share = await apiPost(
    `/api/me/sound/${encodeURIComponent(id)}/share`,
    body,
    config,
  );
  if (json) {
    return JSON.stringify(share, null, 2);
  }
  const link = `/t/${encodeURIComponent(id)}?key=${share.token}`;
  return `${formatDetails([
    ['Share id', share.id],
    ['Permission', share.permission],
    [
      'Grantee',
      share.granteeUsername
        ? `@${share.granteeUsername}`
        : 'anyone with the link',
    ],
    ['Expires', share.expiresAt ? formatDate(share.expiresAt) : 'never'],
  ])}\n\nLink: ${link}\nToken (shown once): ${share.token}`;
}

export async function runLibraryShares(config, id, { json = false } = {}) {
  if (!id) {
    throw new CliError(
      'Missing sound id.\nRun `tahti library shares --help` for usage.',
    );
  }
  const result = await apiGet(
    `/api/me/sound/${encodeURIComponent(id)}/shares`,
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  if (!result.shares || result.shares.length === 0) {
    return 'No active share links for this sound.';
  }
  return formatTable(
    ['ID', 'PERMISSION', 'GRANTEE', 'EXPIRES', 'CREATED', 'TOKEN'],
    result.shares.map((share) => [
      share.id,
      share.permission,
      share.granteeUsername ? `@${share.granteeUsername}` : '-',
      share.expiresAt ? formatDate(share.expiresAt) : 'never',
      formatDate(share.createdAt),
      share.token,
    ]),
  );
}

export async function runLibraryRevokeShare(config, shareId) {
  if (!shareId) {
    throw new CliError(
      'Missing share id.\nRun `tahti library revoke-share --help` for usage.',
    );
  }
  await apiSendNoContent(
    'DELETE',
    `/api/me/sound/shares/${encodeURIComponent(shareId)}`,
    config,
  );
  return `Revoked share ${shareId}.`;
}
