// @ts-nocheck
import { apiGet, apiSendJson, buildQuery, CliError } from '../api-client.js';
import { formatTable, safeName } from '../format.js';

function cleanUsername(username) {
  const handle = username?.trim().replace(/^@/, '');
  if (!handle) {
    throw new CliError(
      'Give a username.\nRun `tahti follow --help` for usage.',
    );
  }
  return handle;
}

export async function runFollow(config, username, { follow = true } = {}) {
  const handle = cleanUsername(username);
  const result = await apiSendJson(
    follow ? 'POST' : 'DELETE',
    `/api/v1/artists/${encodeURIComponent(handle)}/follow`,
    undefined,
    config,
  );
  const count =
    result.followerCount === 1
      ? '1 follower'
      : `${result.followerCount} followers`;
  return result.following
    ? `Following @${handle}. They have ${count}.`
    : `Unfollowed @${handle}. They have ${count}.`;
}

async function resolveHandle(config, username, command) {
  let handle = username?.trim().replace(/^@/, '');
  if (handle) {
    return handle;
  }
  const me = await apiGet('/api/auth/me', config);
  handle = me.username;
  if (!handle) {
    throw new CliError(
      `Could not read your username. Give one: tahti ${command} <username>`,
    );
  }
  return handle;
}

async function runFollowList(
  config,
  direction,
  { username, offset, json = false } = {},
) {
  const handle = await resolveHandle(config, username, direction);
  const query = buildQuery({ offset });
  const result = await apiGet(
    `/api/v1/artists/${encodeURIComponent(handle)}/${direction}${query}`,
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  if (!result.users || result.users.length === 0) {
    return direction === 'followers'
      ? `@${handle} has no public followers.`
      : `@${handle} is not following anyone.`;
  }
  const table = formatTable(
    ['USERNAME', 'NAME'],
    result.users.map((user) => [
      user.username,
      safeName(user.displayName, user.username),
    ]),
  );
  return result.hasMore
    ? `${table}\n\nMore available; use --offset to continue.`
    : table;
}

export async function runFollowing(config, options = {}) {
  return runFollowList(config, 'following', options);
}

export async function runFollowers(config, options = {}) {
  return runFollowList(config, 'followers', options);
}
