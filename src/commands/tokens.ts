// @ts-nocheck
import { apiGet, apiPost, apiSendNoContent, CliError } from '../api-client.js';
import { formatDate, formatDetails, formatTable } from '../format.js';

export function formatTokensTable(tokens) {
  return formatTable(
    ['ID', 'NAME', 'PREFIX', 'SCOPES', 'LAST USED', 'EXPIRES', 'CREATED'],
    tokens.map((token) => [
      token.id,
      token.name,
      token.tokenPrefix,
      (token.scopes ?? []).join(','),
      formatDate(token.lastUsedAt),
      token.expiresAt ? formatDate(token.expiresAt) : 'never',
      formatDate(token.createdAt),
    ]),
  );
}

export async function runTokensList(config, { json = false } = {}) {
  const tokens = await apiGet('/api/me/api-tokens', config);
  if (json) {
    return JSON.stringify(tokens, null, 2);
  }
  if (!tokens || tokens.length === 0) {
    return 'No active API tokens.';
  }
  return formatTokensTable(tokens);
}

function parseScopes({ scope, write }) {
  if (scope === undefined) {
    return write ? ['read', 'write'] : undefined;
  }
  const scopes = String(scope)
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  const unique = [...new Set(scopes)];
  if (
    unique.length === 0 ||
    unique.some((entry) => !['read', 'write'].includes(entry))
  ) {
    throw new CliError('Invalid --scope. Expected read, write or read,write.');
  }
  return unique;
}

export async function runTokensCreate(
  config,
  name,
  { scope, write = false, expiresDays, json = false } = {},
) {
  const tokenName = name?.trim();
  if (!tokenName) {
    throw new CliError(
      'Give the token a name.\nRun `tahti tokens create --help` for usage.',
    );
  }
  const body = { name: tokenName };
  const scopes = parseScopes({ scope, write });
  if (scopes) {
    body.scopes = scopes;
  }
  if (expiresDays !== undefined) {
    const days = Number(expiresDays);
    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      throw new CliError('Invalid --expires-days. Expected 1-3650.');
    }
    body.expiresInDays = days;
  }
  const created = await apiPost('/api/me/api-tokens', body, config);
  if (json) {
    return JSON.stringify(created, null, 2);
  }
  const details = formatDetails([
    ['ID', created.id],
    ['Name', created.name],
    ['Scopes', (created.scopes ?? []).join(', ')],
    ['Expires', created.expiresAt ? formatDate(created.expiresAt) : 'never'],
  ]);
  return `${details}\n\nToken (shown once, copy it now):\n${created.token}\n\nSave it with: tahti login --token ${created.token}`;
}

export async function runTokensRevoke(config, id) {
  if (!id) {
    throw new CliError(
      'Missing token id.\nRun `tahti tokens revoke --help` for usage.',
    );
  }
  await apiSendNoContent(
    'DELETE',
    `/api/me/api-tokens/${encodeURIComponent(id)}`,
    config,
  );
  return `Revoked token ${id}.`;
}
