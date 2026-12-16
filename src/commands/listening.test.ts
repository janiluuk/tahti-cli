import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runListening } from './listening.js';

describe('runListening', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows totals and top artists/tracks', async () => {
    const fetchMock = mockFetchJson({
      range: '30',
      minutes: 420,
      listens: 88,
      topArtists: [
        {
          username: 'aurora',
          displayName: 'Aurora',
          avatarUrl: null,
          minutes: 120,
        },
      ],
      topTracks: [
        {
          soundId: 's_1',
          title: 'Night Drive',
          artistName: 'Aurora',
          minutes: 40,
        },
      ],
    });
    const output = await runListening(TEST_CONFIG, { range: '30' });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/listening?range=30',
    );
    expect(output).toContain('30 days');
    expect(output).toContain('420');
    expect(output).toContain('aurora');
    expect(output).toContain('Night Drive');
  });

  it('defaults to 30 days and rejects an unknown range', async () => {
    const fetchMock = mockFetchJson({
      range: '30',
      minutes: 0,
      listens: 0,
      topArtists: [],
      topTracks: [],
    });
    await runListening(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/listening?range=30',
    );
    await expect(runListening(TEST_CONFIG, { range: '90' })).rejects.toThrow(
      'Invalid --range',
    );
  });
});
