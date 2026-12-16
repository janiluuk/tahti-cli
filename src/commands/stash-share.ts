// @ts-nocheck
import { apiPost, apiSendJson, CliError } from '../api-client.js';
import { formatDate, formatDetails } from '../format.js';

const PERMISSIONS = ['READ', 'DOWNLOAD'];

export async function runStashShare(
  config,
  id,
  { user, permission, expiresDays, json = false } = {},
) {
  if (!id) {
    throw new CliError(
      'Missing stash file id.\nRun `tahti stash share --help` for usage.',
    );
  }
  const body = {
    permission: permission ? String(permission).trim().toUpperCase() : 'READ',
  };
  if (!PERMISSIONS.includes(body.permission)) {
    throw new CliError(
      `Invalid --permission "${permission}". Expected one of: ${PERMISSIONS.map((value) => value.toLowerCase()).join(', ')}.`,
    );
  }
  if (user) {
    body.granteeUsername = String(user).trim().replace(/^@/, '');
  }
  if (expiresDays !== undefined) {
    const days = Number(expiresDays);
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      throw new CliError('Invalid --expires-days. Expected 0-365.');
    }
    body.expiresInDays = days;
  }
  const share = await apiPost(
    `/api/me/stash/${encodeURIComponent(id)}/share`,
    body,
    config,
  );
  if (json) {
    return JSON.stringify(share, null, 2);
  }
  return formatDetails([
    ['Share ID', share.id],
    ['Permission', share.permission],
    [
      'Grantee',
      body.granteeUsername
        ? `@${body.granteeUsername}`
        : 'anyone with the token',
    ],
    ['Expires', share.expiresAt ? formatDate(share.expiresAt) : 'never'],
    ['Token', share.token],
  ]);
}

export async function runStashRevokeShare(config, shareId) {
  if (!shareId) {
    throw new CliError(
      'Missing share id.\nRun `tahti stash revoke-share --help` for usage.',
    );
  }
  await apiSendJson(
    'DELETE',
    `/api/me/stash/shares/${encodeURIComponent(shareId)}`,
    undefined,
    config,
  );
  return `Revoked stash share ${shareId}.`;
}
