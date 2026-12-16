import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import {
  runReleasesAnalytics,
  runReleasesExport,
} from './releases-analytics.js';

describe('runReleasesAnalytics', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows views and clicks per platform', async () => {
    const fetchMock = mockFetchJson({
      releaseId: 'rel_1',
      smartLinkSlug: 'aurora-afterhours',
      smartLinkViewCount: 120,
      totalClicks: 9,
      clicksByPlatform: { spotify: 6, bandcamp: 3 },
    });
    const output = await runReleasesAnalytics(TEST_CONFIG, 'rel_1');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/releases/rel_1/analytics',
    );
    expect(output).toContain('aurora-afterhours');
    expect(output).toContain('spotify');
    expect(output).toContain('6');
  });
});

describe('runReleasesExport', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('writes the export pack to --out', async () => {
    mockFetchJson({ release: { id: 'rel_1' }, tracks: [] });
    const dir = await mkdtemp(join(tmpdir(), 'tahti-export-'));
    try {
      const target = join(dir, 'nested', 'release.json');
      const output = await runReleasesExport(TEST_CONFIG, 'rel_1', {
        out: target,
      });
      expect(output).toContain(target);
      expect(JSON.parse(await readFile(target, 'utf8'))).toEqual({
        release: { id: 'rel_1' },
        tracks: [],
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('prints the JSON without --out', async () => {
    mockFetchJson({ release: { id: 'rel_1' } });
    expect(await runReleasesExport(TEST_CONFIG, 'rel_1')).toBe(
      JSON.stringify({ release: { id: 'rel_1' } }, null, 2),
    );
  });
});
