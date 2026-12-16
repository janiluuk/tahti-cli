// @ts-nocheck
import {
  apiGet,
  buildQuery,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatDuration, formatTable, safeName } from '../format.js';

const CONTENT_TYPES = [
  'LIVE',
  'TRACK',
  'DJ_SET',
  'PODCAST',
  'REMIX',
  'SHOW',
  'EPISODE',
  'CLIP',
  'EMBED',
];

function parseContentTypes(value) {
  if (value === undefined || value === '') {
    return undefined;
  }
  const types = String(value)
    .split(',')
    .map((entry) => entry.trim().toUpperCase())
    .filter(Boolean);
  if (
    types.length === 0 ||
    types.some((entry) => !CONTENT_TYPES.includes(entry))
  ) {
    throw new CliError('Invalid --content-type.');
  }
  return types;
}

export function formatDiscoverTracks(items) {
  return formatTable(
    ['ID', 'TITLE', 'ARTIST', 'GENRE', 'DURATION', 'CHANNEL'],
    items.map((item) => [
      item.soundId ?? item.id,
      item.title,
      safeName(item.artistName, item.artistUsername ?? item.channelSlug),
      item.genre ?? '-',
      formatDuration(item.durationSec ?? null),
      item.channelSlug,
    ]),
  );
}

export async function runDiscoverLatest(
  config,
  { genre, contentType, contentTypes, limit, json = false } = {},
) {
  const types = parseContentTypes(contentTypes ?? contentType);
  const count = parsePositiveInt('--limit', limit, 50) ?? 24;
  const query = buildQuery({
    limit: count,
    genre,
    contentTypes: types?.join(','),
  });
  const result = await apiGet(`/api/discover/latest-tracks${query}`, config, {
    auth: false,
  });
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  if (!result.items || result.items.length === 0) {
    return 'No tracks found.';
  }
  return formatDiscoverTracks(result.items);
}

export async function runDiscoverNew(config, { limit, json = false } = {}) {
  const count = parsePositiveInt('--limit', limit, 50);
  const result = await apiGet('/api/discover/new-to-you', config);
  if (json) {
    const items = count ? result.items.slice(0, count) : result.items;
    return JSON.stringify({ ...result, items }, null, 2);
  }
  if (!result.authenticated) {
    return 'Sign in with `tahti login` to see picks for you.';
  }
  if (!result.items || result.items.length === 0) {
    const genres = result.preferenceGenres?.length
      ? ` Preference genres: ${result.preferenceGenres.join(', ')}.`
      : '';
    return `No unheard picks right now.${genres}`;
  }
  const items = count ? result.items.slice(0, count) : result.items;
  const genres = result.preferenceGenres?.length
    ? `Based on: ${result.preferenceGenres.join(', ')}\n\n`
    : '';
  return `${genres}${formatDiscoverTracks(items)}`;
}

export async function runCharts(
  config,
  {
    period,
    genre,
    contentType,
    contentTypes,
    loved = false,
    json = false,
  } = {},
) {
  const window =
    period === undefined ? 'week' : String(period).trim().toLowerCase();
  if (!['week', 'month', 'half_year', 'all_time'].includes(window)) {
    throw new CliError(
      'Invalid --period. Expected week, month, half-year or all-time.',
    );
  }
  const types = parseContentTypes(contentTypes ?? contentType);
  const query = buildQuery({
    period: loved ? undefined : window,
    genre,
    contentTypes: types?.join(','),
  });
  const path = loved
    ? `/api/top-lists/loved${query}`
    : `/api/top-lists${query}`;
  const result = await apiGet(path, config, { auth: false });
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const entries = result.entries ?? [];
  if (entries.length === 0) {
    return 'No chart entries for this period.';
  }
  const metric = loved ? 'LOVES' : 'LISTENS';
  return formatTable(
    ['#', 'TITLE', 'ARTIST', 'GENRE', 'TYPE', metric, 'CHANNEL'],
    entries.map((entry, index) => [
      index + 1,
      entry.title,
      safeName(entry.artistName, entry.channelSlug),
      entry.genre ?? '-',
      entry.contentType,
      entry.loved ?? entry.loves ?? entry.listens,
      entry.channelSlug,
    ]),
  );
}
