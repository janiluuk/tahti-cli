// @ts-nocheck
import {
  apiGet,
  apiPost,
  buildQuery,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatDuration, formatTable } from '../format.js';

export const MAX_SPOTIFY_TRACKS = 200;
const DEFAULT_SPOTIFY_LIMIT = 50;

const TRACK_URI = /^spotify:track:[A-Za-z0-9]+$/;
const ARTIST_URI = /^spotify:artist:[A-Za-z0-9]+$/;
const PLAYLIST_URI = /^spotify:playlist:[A-Za-z0-9]+$/;

export function normalizeSpotifyTrackUri(value) {
  const input = String(value ?? '').trim();
  if (TRACK_URI.test(input)) {
    return input;
  }
  try {
    const url = new URL(input);
    if (url.hostname !== 'open.spotify.com') {
      return null;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const kindIndex = parts.findIndex((part) => part === 'track');
    if (kindIndex === -1 || !parts[kindIndex + 1]) {
      return null;
    }
    const id = parts[kindIndex + 1];
    return /^[A-Za-z0-9]+$/.test(id) ? `spotify:track:${id}` : null;
  } catch {
    return null;
  }
}

function spotifySourceFromInput(input) {
  const value = String(input ?? '').trim();
  if (!value) {
    return null;
  }
  if (TRACK_URI.test(value)) {
    return { kind: 'track', uri: value };
  }
  if (ARTIST_URI.test(value)) {
    return {
      kind: 'artist',
      url: `https://open.spotify.com/artist/${value.slice('spotify:artist:'.length)}`,
    };
  }
  if (PLAYLIST_URI.test(value)) {
    return {
      kind: 'playlist',
      url: `https://open.spotify.com/playlist/${value.slice(
        'spotify:playlist:'.length,
      )}`,
    };
  }
  try {
    const url = new URL(value);
    if (url.hostname !== 'open.spotify.com') {
      return { kind: 'search', query: value };
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const kindIndex = parts.findIndex((part) =>
      ['track', 'artist', 'playlist'].includes(part),
    );
    if (kindIndex === -1 || !parts[kindIndex + 1]) {
      return { kind: 'search', query: value };
    }
    const kind = parts[kindIndex];
    const id = parts[kindIndex + 1];
    if (!/^[A-Za-z0-9]+$/.test(id)) {
      return { kind: 'search', query: value };
    }
    if (kind === 'track') {
      return { kind: 'track', uri: `spotify:track:${id}` };
    }
    return {
      kind,
      url: `https://open.spotify.com/${kind}/${id}`,
    };
  } catch {
    return { kind: 'search', query: value };
  }
}

export function formatSpotifyTracks(tracks, { showUri = false } = {}) {
  const header = ['#', 'TITLE', 'ARTIST', 'ALBUM', 'LENGTH'];
  if (showUri) {
    header.push('URI');
  }
  return formatTable(
    header,
    tracks.map((track, index) => {
      const row = [
        index + 1,
        track.title,
        (track.artists ?? []).join(', '),
        track.album,
        formatDuration(track.durationSec),
      ];
      if (showUri) {
        row.push(track.uri);
      }
      return row;
    }),
  );
}

async function fetchSpotifySource(config, source, { fetchImpl } = {}) {
  if (source.kind === 'track') {
    return [
      {
        uri: source.uri,
        title: source.uri,
        artists: [],
        album: null,
        durationSec: 0,
        coverUrl: null,
      },
    ];
  }
  if (source.kind === 'me') {
    const result = await apiGet('/api/v1/imports/spotify/me-tracks', config, {
      fetchImpl,
    });
    return result.tracks ?? [];
  }
  if (source.kind === 'search') {
    const result = await apiGet(
      `/api/v1/imports/spotify/search${buildQuery({ q: source.query })}`,
      config,
      { fetchImpl },
    );
    return result.tracks ?? [];
  }
  if (source.kind === 'artist') {
    const result = await apiGet(
      `/api/v1/imports/spotify/by-artist-url${buildQuery({
        artistUrl: source.url,
      })}`,
      config,
      { fetchImpl },
    );
    return result.tracks ?? [];
  }
  if (source.kind === 'playlist') {
    const result = await apiGet(
      `/api/v1/imports/spotify/by-playlist-url${buildQuery({
        playlistUrl: source.url,
      })}`,
      config,
      { fetchImpl },
    );
    return result.tracks ?? [];
  }
  throw new CliError('Unsupported Spotify source.');
}

function parseSourceOptions(source, { me, artist, playlist, search }) {
  const explicit = [
    source ? { kind: 'input', value: source } : null,
    me ? { kind: 'me' } : null,
    artist ? { kind: 'artist', url: artist } : null,
    playlist ? { kind: 'playlist', url: playlist } : null,
    search ? { kind: 'search', query: search } : null,
  ].filter(Boolean);
  if (explicit.length === 0) {
    throw new CliError(
      'Give a Spotify track, artist or playlist URL, or use --me, --search, --artist or --playlist.',
    );
  }
  if (explicit.length > 1) {
    throw new CliError(
      'Use only one source: a URL, --me, --search, --artist or --playlist.',
    );
  }
  const only = explicit[0];
  if (only.kind === 'input') {
    return spotifySourceFromInput(only.value);
  }
  if (only.kind === 'artist') {
    return { kind: 'artist', url: only.url };
  }
  if (only.kind === 'playlist') {
    return { kind: 'playlist', url: only.url };
  }
  return only;
}

export async function resolveSpotifyCollection(
  config,
  reference,
  { fetchImpl } = {},
) {
  const collections = await apiGet('/api/me/collections', config, {
    fetchImpl,
  });
  const match = (collections ?? []).find(
    (collection) =>
      collection.slug === reference || collection.id === reference,
  );
  if (!match) {
    throw new CliError(
      `Collection "${reference}" not found. Run \`tahti collections list\` to see slugs.`,
    );
  }
  return match;
}

function trackRefs(track) {
  if (track === undefined) {
    return [];
  }
  return (Array.isArray(track) ? track : [track])
    .map((entry) => String(entry).trim())
    .filter(Boolean);
}

export function selectSpotifyTracks(
  tracks,
  { track, all = false, limit } = {},
) {
  const refs = trackRefs(track);
  if (all && refs.length > 0) {
    throw new CliError('Use either --all or --track, not both.');
  }
  const count = parsePositiveInt('--limit', limit, MAX_SPOTIFY_TRACKS);

  if (all) {
    return tracks.slice(0, count ?? DEFAULT_SPOTIFY_LIMIT);
  }
  if (refs.length === 0) {
    return null;
  }

  const selected = [];
  for (const ref of refs) {
    if (/^\d+$/.test(ref)) {
      const index = Number(ref) - 1;
      if (!tracks[index]) {
        throw new CliError(`No Spotify track at number ${ref}.`);
      }
      selected.push(tracks[index]);
      continue;
    }
    const uri = normalizeSpotifyTrackUri(ref);
    const match = uri ? tracks.find((entry) => entry.uri === uri) : null;
    if (!match) {
      throw new CliError(
        `No Spotify track matching "${ref}" in this list. Use the number or full spotify:track: URI.`,
      );
    }
    selected.push(match);
  }
  return [...new Map(selected.map((entry) => [entry.uri, entry])).values()];
}

export async function runImportSpotify(
  config,
  sourceInput,
  {
    to,
    me = false,
    artist,
    playlist,
    search,
    track,
    all = false,
    limit,
    dryRun = false,
    json = false,
    fetchImpl,
  } = {},
) {
  const source = parseSourceOptions(sourceInput, {
    me,
    artist,
    playlist,
    search,
  });
  const tracks = await fetchSpotifySource(config, source, { fetchImpl });

  const direct = source.kind === 'track';
  const refs = trackRefs(track);
  let selected;
  if (direct) {
    const extra = refs.map((ref) => {
      const uri = normalizeSpotifyTrackUri(ref);
      if (!uri) {
        throw new CliError(`Not a Spotify track URI or link: "${ref}"`);
      }
      return { ...tracks[0], uri, title: uri };
    });
    selected = [tracks[0], ...extra];
  } else {
    selected = selectSpotifyTracks(tracks, { track, all, limit });
  }

  if (selected === null) {
    if (tracks.length === 0) {
      return source.kind === 'me'
        ? 'No Spotify artist profile is linked to your account, or the profile has no tracks.'
        : 'No Spotify tracks found.';
    }
    return `${formatSpotifyTracks(tracks, {
      showUri: false,
    })}\n\nPass --all to add every track, or --track <number|uri> (repeatable) for some. Spotify tracks are embed-only; no audio is downloaded.`;
  }

  if (!to) {
    throw new CliError(
      'Missing --to <collection-slug>.\nRun `tahti import spotify --help` for usage.',
    );
  }
  const collection = await resolveSpotifyCollection(config, to, { fetchImpl });

  if (dryRun) {
    if (json) {
      return JSON.stringify(
        {
          dryRun: true,
          collection: {
            id: collection.id,
            slug: collection.slug,
            name: collection.name,
          },
          tracks: selected,
        },
        null,
        2,
      );
    }
    return `Would add ${selected.length} Spotify track${
      selected.length === 1 ? '' : 's'
    } to ${collection.slug} (embed-only):\n\n${formatSpotifyTracks(selected)}`;
  }

  const added = [];
  const failures = [];
  for (const entry of selected) {
    try {
      const result = await apiPost(
        '/api/v1/imports/spotify/add',
        { collectionId: collection.id, spotifyUri: entry.uri },
        config,
        { fetchImpl },
      );
      added.push({
        soundId: result.soundId,
        collectionItemId: result.collectionItemId,
        track: result.track ?? entry,
      });
    } catch (error) {
      if (!(error instanceof CliError)) {
        throw error;
      }
      failures.push({ track: entry, error: error.message });
    }
  }

  const exitCode = failures.length > 0 ? 1 : 0;
  if (json) {
    return {
      output: JSON.stringify(
        {
          collection: {
            id: collection.id,
            slug: collection.slug,
            name: collection.name,
          },
          added,
          failures,
        },
        null,
        2,
      ),
      exitCode,
    };
  }

  const lines = [
    `Added ${added.length} Spotify track${
      added.length === 1 ? '' : 's'
    } to ${collection.slug} (embed-only).`,
  ];
  if (added.length > 0) {
    lines.push(
      '',
      formatTable(
        ['SOUND', 'TITLE', 'ARTIST', 'LENGTH'],
        added.map((entry) => [
          entry.soundId,
          entry.track.title,
          (entry.track.artists ?? []).join(', '),
          formatDuration(entry.track.durationSec),
        ]),
      ),
    );
  }
  if (failures.length > 0) {
    lines.push('', 'Some tracks failed:');
    for (const failure of failures) {
      lines.push(`  ${failure.track.title}: ${failure.error}`);
    }
  }
  return { output: lines.join('\n'), exitCode };
}
