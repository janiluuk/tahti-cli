import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runLibraryInsights } from './library-insights.js';
import { runLibraryRetry } from './library-retry.js';

describe('runLibraryRetry', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts retry-processing and reports the status', async () => {
    const fetchMock = mockFetchJson({ id: 's1', status: 'PENDING' });
    const output = await runLibraryRetry(TEST_CONFIG, 's1');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sound/s1/retry-processing',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(output).toContain('s1');
    expect(output).toContain('PENDING');
  });

  it('needs an id', async () => {
    await expect(runLibraryRetry(TEST_CONFIG, '')).rejects.toThrow(
      'Missing sound id',
    );
  });
});

describe('runLibraryInsights', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requests the default 30d period and lists countries', async () => {
    const fetchMock = mockFetchJson({
      title: 'Night Drive',
      period: '30d',
      totalDownloads: 12,
      totalPlays: 12,
      daily: [],
      countries: [
        { countryCode: 'FI', displayName: 'Finland', count: 8 },
        { countryCode: 'DE', displayName: 'Germany', count: 4 },
        { countryCode: 'SE', displayName: 'Sweden', count: 0 },
      ],
      hourlyUsers: Array(24).fill(0),
      dayOfWeekUsers: [0, 0, 0, 0, 0, 0, 0],
      dailyUsers: [{ date: '2026-12-01', users: 5 }],
    });
    const output = await runLibraryInsights(TEST_CONFIG, 's1');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sound/s1/insights?period=30d',
    );
    expect(output).toContain('Night Drive');
    expect(output).toContain('12');
    expect(output).toContain('Finland');
    expect(output).not.toContain('Sweden');
  });

  it('validates the period', async () => {
    await expect(
      runLibraryInsights(TEST_CONFIG, 's1', { period: '90d' }),
    ).rejects.toThrow('Invalid --period');
  });

  it('returns the raw JSON with --json', async () => {
    mockFetchJson({
      title: 'Night Drive',
      period: '7d',
      totalDownloads: 0,
      totalPlays: 0,
      daily: [],
      countries: [],
    });
    const output = await runLibraryInsights(TEST_CONFIG, 's1', {
      period: '7d',
      json: true,
    });
    expect(JSON.parse(output).period).toBe('7d');
  });
});
