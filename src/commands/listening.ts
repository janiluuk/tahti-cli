// @ts-nocheck
import { apiGet, buildQuery, CliError } from '../api-client.js';
import { formatDetails, formatTable, safeName } from '../format.js';

const RANGES = ['7', '30', 'all'];

export async function runListening(config, { range, json = false } = {}) {
  const value = range ?? '30';
  if (!RANGES.includes(String(value))) {
    throw new CliError(
      `Invalid --range "${value}". Expected one of: ${RANGES.join(', ')}.`,
    );
  }
  const result = await apiGet(
    `/api/me/listening${buildQuery({ range: value })}`,
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const summary = formatDetails([
    ['Range', result.range === 'all' ? 'all time' : `${result.range} days`],
    ['Minutes', result.minutes],
    ['Listens', result.listens],
  ]);
  const artists =
    result.topArtists?.length > 0
      ? `\n\nTop artists\n${formatTable(
          ['ARTIST', 'NAME', 'MINUTES'],
          result.topArtists.map((artist) => [
            artist.username,
            safeName(artist.displayName, artist.username),
            artist.minutes,
          ]),
        )}`
      : '';
  const tracks =
    result.topTracks?.length > 0
      ? `\n\nTop tracks\n${formatTable(
          ['ID', 'TITLE', 'ARTIST', 'MINUTES'],
          result.topTracks.map((track) => [
            track.soundId,
            track.title,
            track.artistName,
            track.minutes,
          ]),
        )}`
      : '';
  return `${summary}${artists}${tracks}`;
}
