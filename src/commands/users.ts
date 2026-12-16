// @ts-nocheck
import { apiGet, buildQuery, CliError } from '../api-client.js';
import { formatTable, safeName } from '../format.js';

export async function runUsersSearch(config, query, { json = false } = {}) {
  const q = query?.trim();
  if (!q) {
    throw new CliError(
      'Give a search query.\nRun `tahti users --help` for usage.',
    );
  }
  const results = await apiGet(`/api/users/search${buildQuery({ q })}`, config);
  if (json) {
    return JSON.stringify(results, null, 2);
  }
  if (!results || results.length === 0) {
    return `No users match "${q}".`;
  }
  return formatTable(
    ['USERNAME', 'NAME'],
    results.map((user) => [
      user.username,
      safeName(user.displayName, user.username),
    ]),
  );
}
