// @ts-nocheck
import {
  apiGet,
  buildQuery,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatDate, formatTable, safeName } from '../format.js';

export const RELEASE_LATEST_TYPES = [
  'SINGLE',
  'EP',
  'ALBUM',
  'COMPILATION',
  'REMIX',
];

export const MAX_LATEST_RELEASES = 20;

function parseTypes(type) {
  if (type === undefined || type === '') {
    return undefined;
  }
  const types = String(type)
    .split(',')
    .map((entry) => entry.trim().toUpperCase())
    .filter(Boolean);
  if (
    types.length === 0 ||
    types.some((entry) => !RELEASE_LATEST_TYPES.includes(entry))
  ) {
    throw new CliError(
      `Invalid --type. Expected ${RELEASE_LATEST_TYPES.join(', ')}.`,
    );
  }
  return types;
}

export function formatLatestReleasesTable(releases) {
  return formatTable(
    ['ID', 'TITLE', 'ARTIST', 'TYPE', 'DATE', 'SLUG'],
    releases.map((release) => [
      release.id,
      release.title,
      safeName(release.artistDisplayName, release.artistUsername),
      release.type,
      formatDate(release.releaseDate),
      release.smartLinkSlug,
    ]),
  );
}

export async function runReleasesLatest(
  config,
  { type, limit, json = false } = {},
) {
  const types = parseTypes(type);
  const count = parsePositiveInt('--limit', limit, MAX_LATEST_RELEASES) ?? 10;
  const query = buildQuery({
    type: types?.join(','),
    limit: count,
  });
  const result = await apiGet(`/api/releases/latest${query}`, config, {
    auth: false,
  });
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  if (!result.releases || result.releases.length === 0) {
    return 'No published releases yet.';
  }
  return formatLatestReleasesTable(result.releases);
}
