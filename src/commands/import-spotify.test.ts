import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, TEST_CONFIG } from '../test-helpers';
import {
  normalizeSpotifyTrackUri,
  runImportSpotify,
  selectSpotifyTracks,
} from './import-spotify.js';

function mockResponses(
  ...responses: Array<{ status?: number; body: unknown }>
) {
  const fetchMock = vi
    .fn()
    .mockImplementation(async (input: RequestInfo | URL) => {
      const next = responses.shift();
      if (!next) {
        throw new Error('Unexpected fetch call');
      }
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      const status = next.status ?? 200;
      return {
        ok: status >= 200 && status < 300,
        status,
        url,
        headers: new Headers(),
        json: async () => next.body,
        text: async () =>
          next.body === undefined ? '' : JSON.stringify(next.body),
      };
    });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const collections = [{ id: 'col1', slug: 'late-night', name: 'Late Night' }];

const spotifyTracks = [
  {
    uri: 'spotify:track:abc123',
    title: 'Rain',
    artists: ['Someone'],
    album: 'Album',
    durationSec: 201,
    coverUrl: null,
  },
  {
    uri: 'spotify:track:def456',
    title: 'Fog',
    artists: ['Other', 'Guest'],
    album: null,
    durationSec: 185,
    coverUrl: null,
  },
];

describe('normalizeSpotifyTrackUri', () => {
  it('accepts URIs and links including intl paths', () => {
    expect(normalizeSpotifyTrackUri('spotify:track:abc123')).toBe(
      'spotify:track:abc123',
    );
    expect(
      normalizeSpotifyTrackUri(
        'https://open.spotify.com/intl-fi/track/abc123?si=xyz',
      ),
    ).toBe('spotify:track:abc123');
    expect(
      normalizeSpotifyTrackUri('https://example.com/track/abc'),
    ).toBeNull();
  });
});

describe('runImportSpotify', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists playlist tracks with the playlistUrl query', async () => {
    const fetchMock = mockResponses({ body: { tracks: spotifyTracks } });
    const output = await runImportSpotify(
      TEST_CONFIG,
      'https://open.spotify.com/playlist/pl123',
      {},
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/imports/spotify/by-playlist-url?playlistUrl=https%3A%2F%2Fopen.spotify.com%2Fplaylist%2Fpl123',
    );
    expect(output).toContain('Rain');
    expect(output).toContain('embed-only');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('adds selected tracks by number to a collection', async () => {
    const fetchMock = mockResponses(
      { body: { tracks: spotifyTracks } },
      { body: collections },
      {
        status: 201,
        body: {
          soundId: 's1',
          collectionItemId: 'i1',
          track: spotifyTracks[0],
        },
      },
      {
        status: 201,
        body: {
          soundId: 's2',
          collectionItemId: 'i2',
          track: spotifyTracks[1],
        },
      },
    );
    const result = await runImportSpotify(
      TEST_CONFIG,
      'spotify:playlist:pl123',
      { to: 'late-night', track: ['1', '2'] },
    );
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('Added 2 Spotify tracks to late-night');
    expect(fetchCallUrl(fetchMock.mock.calls[1])).toBe(
      'https://api.example.test/api/me/collections',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[2])).toBe(
      'https://api.example.test/api/v1/imports/spotify/add',
    );
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({
      collectionId: 'col1',
      spotifyUri: 'spotify:track:abc123',
    });
    expect(JSON.parse(fetchMock.mock.calls[3][1].body)).toEqual({
      collectionId: 'col1',
      spotifyUri: 'spotify:track:def456',
    });
  });

  it('adds --all up to --limit to a collection matched by id', async () => {
    const fetchMock = mockResponses(
      { body: { tracks: spotifyTracks } },
      { body: collections },
      {
        status: 201,
        body: {
          soundId: 's1',
          collectionItemId: 'i1',
          track: spotifyTracks[0],
        },
      },
    );
    const result = await runImportSpotify(
      TEST_CONFIG,
      'https://open.spotify.com/artist/art1',
      { to: 'col1', all: true, limit: '1' },
    );
    expect(result.exitCode).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toContain(
      '/api/v1/imports/spotify/by-artist-url?artistUrl=https%3A%2F%2Fopen.spotify.com%2Fartist%2Fart1',
    );
  });

  it('adds a direct track URL without listing', async () => {
    const fetchMock = mockResponses(
      { body: collections },
      {
        status: 201,
        body: {
          soundId: 's9',
          collectionItemId: 'i9',
          track: spotifyTracks[0],
        },
      },
    );
    const result = await runImportSpotify(
      TEST_CONFIG,
      'https://open.spotify.com/track/abc123',
      { to: 'late-night' },
    );
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('Rain');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/collections',
    );
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      collectionId: 'col1',
      spotifyUri: 'spotify:track:abc123',
    });
  });

  it('supports --me and --search sources', async () => {
    const meMock = mockResponses({
      body: { artistId: 'art1', tracks: spotifyTracks },
    });
    await runImportSpotify(TEST_CONFIG, undefined, { me: true });
    expect(fetchCallUrl(meMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/imports/spotify/me-tracks',
    );

    const searchMock = mockResponses({ body: { tracks: spotifyTracks } });
    await runImportSpotify(TEST_CONFIG, undefined, { search: 'rain' });
    expect(fetchCallUrl(searchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/imports/spotify/search?q=rain',
    );
  });

  it('dry-runs without posting and validates inputs', async () => {
    const fetchMock = mockResponses(
      { body: { tracks: spotifyTracks } },
      { body: collections },
    );
    const output = await runImportSpotify(TEST_CONFIG, undefined, {
      search: 'rain',
      to: 'late-night',
      all: true,
      dryRun: true,
    });
    expect(output).toContain('Would add 2 Spotify tracks');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    mockResponses({ body: { tracks: spotifyTracks } });
    await expect(
      runImportSpotify(TEST_CONFIG, 'https://open.spotify.com/playlist/pl1', {
        all: true,
        track: ['1'],
      }),
    ).rejects.toThrow('either --all or --track');

    mockResponses({ body: { tracks: spotifyTracks } });
    await expect(
      runImportSpotify(TEST_CONFIG, undefined, { search: 'rain', all: true }),
    ).rejects.toThrow('Missing --to');

    mockResponses({ body: { tracks: spotifyTracks } }, { body: collections });
    await expect(
      runImportSpotify(TEST_CONFIG, undefined, {
        search: 'rain',
        all: true,
        to: 'missing',
      }),
    ).rejects.toThrow('Collection "missing" not found');

    await expect(runImportSpotify(TEST_CONFIG, undefined, {})).rejects.toThrow(
      'Give a Spotify track',
    );
  });

  it('reports per-track failures with exit code 1', async () => {
    const fetchMock = mockResponses(
      { body: { tracks: spotifyTracks } },
      { body: collections },
      {
        status: 201,
        body: {
          soundId: 's1',
          collectionItemId: 'i1',
          track: spotifyTracks[0],
        },
      },
      { status: 502, body: { error: 'Could not fetch track from Spotify' } },
    );
    const result = await runImportSpotify(TEST_CONFIG, 'spotify:playlist:pl1', {
      to: 'late-night',
      all: true,
    });
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('Some tracks failed');
    expect(result.output).toContain('Could not fetch track from Spotify');
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

describe('selectSpotifyTracks', () => {
  it('resolves URIs and rejects unknown refs', () => {
    expect(
      selectSpotifyTracks(spotifyTracks, {
        track: ['spotify:track:def456'],
      }),
    ).toEqual([spotifyTracks[1]]);
    expect(() => selectSpotifyTracks(spotifyTracks, { track: ['9'] })).toThrow(
      'No Spotify track at number 9',
    );
    expect(() =>
      selectSpotifyTracks(spotifyTracks, { track: ['spotify:track:zzz'] }),
    ).toThrow('No Spotify track matching');
  });
});
