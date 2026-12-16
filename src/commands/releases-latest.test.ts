import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runReleasesLatest } from './releases-latest.js';

describe('runReleasesLatest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the latest releases publicly', async () => {
    const fetchMock = mockFetchJson({
      releases: [
        {
          id: 'r1',
          title: 'Afterhours',
          type: 'EP',
          releaseDate: '2026-12-01T00:00:00.000Z',
          artworkUrl: null,
          smartLinkSlug: 'aurora-afterhours',
          artistDisplayName: 'Aurora',
          artistUsername: 'aurora',
        },
      ],
    });
    const output = await runReleasesLatest(TEST_CONFIG, {
      type: 'ep,single',
      limit: '5',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/releases/latest?type=EP%2CSINGLE&limit=5',
    );
    expect(output).toContain('Afterhours');
    expect(output).toContain('aurora-afterhours');
  });

  it('says when there are no releases', async () => {
    mockFetchJson({ releases: [] });
    expect(await runReleasesLatest(TEST_CONFIG)).toBe(
      'No published releases yet.',
    );
  });

  it('validates type and limit', async () => {
    await expect(
      runReleasesLatest(TEST_CONFIG, { type: 'mixtape' }),
    ).rejects.toThrow('Invalid --type');
    await expect(
      runReleasesLatest(TEST_CONFIG, { limit: '21' }),
    ).rejects.toThrow('Invalid --limit');
  });
});
