import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runCharts, runDiscoverLatest, runDiscoverNew } from './discover.js';

const TRACK = {
  soundId: 's1',
  title: 'Night Drive',
  artistName: 'Aurora',
  artistUsername: 'aurora',
  channelSlug: 'aurora',
  genre: 'Techno',
  contentType: 'TRACK',
  durationSec: 240,
  bannerUrl: null,
  audioUrl: null,
};

describe('runDiscoverLatest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes genre and content type filters', async () => {
    const fetchMock = mockFetchJson({ items: [TRACK] });
    const output = await runDiscoverLatest(TEST_CONFIG, {
      genre: 'Techno',
      contentType: 'track,remix',
      limit: '10',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/discover/latest-tracks?limit=10&genre=Techno&contentTypes=TRACK%2CREMIX',
    );
    expect(output).toContain('Night Drive');
    expect(output).toContain('Techno');
  });

  it('rejects bad content types and limits', async () => {
    await expect(
      runDiscoverLatest(TEST_CONFIG, { contentType: 'nope' }),
    ).rejects.toThrow('Invalid --content-type');
    await expect(
      runDiscoverLatest(TEST_CONFIG, { limit: '51' }),
    ).rejects.toThrow('Invalid --limit');
  });
});

describe('runDiscoverNew', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows preference genres and trims to --limit', async () => {
    const fetchMock = mockFetchJson({
      authenticated: true,
      preferenceGenres: ['Techno', 'Dub'],
      items: [TRACK, { ...TRACK, soundId: 's2', title: 'Second' }],
    });
    const output = await runDiscoverNew(TEST_CONFIG, { limit: '1' });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/discover/new-to-you',
    );
    expect(output).toContain('Techno, Dub');
    expect(output).toContain('Night Drive');
    expect(output).not.toContain('Second');
  });

  it('explains when not signed in', async () => {
    mockFetchJson({ authenticated: false, preferenceGenres: [], items: [] });
    expect(await runDiscoverNew(TEST_CONFIG)).toBe(
      'Sign in with `tahti login` to see picks for you.',
    );
  });
});

describe('runCharts', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the weekly top list', async () => {
    const fetchMock = mockFetchJson({
      period: 'week',
      entries: [{ ...TRACK, listens: 42, channelSlug: 'aurora' }],
    });
    const output = await runCharts(TEST_CONFIG, { genre: 'Techno' });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/top-lists?period=week&genre=Techno',
    );
    expect(output).toContain('LISTENS');
    expect(output).toContain('42');
  });

  it('uses the loved list with --loved', async () => {
    const { contentType, ...entry } = TRACK;
    const fetchMock = mockFetchJson({
      entries: [{ ...entry, contentType, loves: 9 }],
    });
    const output = await runCharts(TEST_CONFIG, { loved: true });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/top-lists/loved',
    );
    expect(output).toContain('LOVES');
    expect(output).toContain('9');
  });

  it('validates the period', async () => {
    await expect(runCharts(TEST_CONFIG, { period: 'year' })).rejects.toThrow(
      'Invalid --period',
    );
  });
});
