import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  filterHearthisEmbeds,
  runHearthisImportEmbeds,
  waitForImportedEmbeds,
} from './hearthis-import-embeds.js';

const config = { apiUrl: 'https://api.example.test', token: 'tahti_test' };

function response(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: String(status),
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

const listing = {
  total: 4,
  items: [
    {
      id: 's1',
      title: 'Night Drive',
      source: 'HEARTHIS_EMBED',
      contentType: 'DJ_SET',
      embedSourceUrl: 'https://hearthis.at/yaniho/night-drive/',
    },
    {
      id: 's2',
      title: 'Locked Set',
      source: 'HEARTHIS_EMBED',
      contentType: 'DJ_SET',
      embedSourceUrl: 'https://hearthis.at/yaniho/locked/',
    },
    {
      id: 's3',
      title: 'Short Clip',
      source: 'HEARTHIS_EMBED',
      contentType: 'TRACK',
      embedSourceUrl: 'https://hearthis.at/yaniho/clip/',
    },
    { id: 's4', title: 'Already Real', source: 'UPLOAD', contentType: 'TRACK' },
  ],
};

describe('filterHearthisEmbeds', () => {
  it('filters by content type and title match', () => {
    const embeds = listing.items.filter((i) => i.source === 'HEARTHIS_EMBED');
    expect(
      filterHearthisEmbeds(embeds, { contentType: 'DJ_SET' }).map((e) => e.id),
    ).toEqual(['s1', 's2']);
    expect(
      filterHearthisEmbeds(embeds, { match: 'night' }).map((e) => e.id),
    ).toEqual(['s1']);
  });
});

describe('runHearthisImportEmbeds', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the embeds without importing on a dry run', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(200, listing));
    vi.stubGlobal('fetch', fetchMock);
    const out = await runHearthisImportEmbeds(config, { dryRun: true });
    expect(out.exitCode).toBe(0);
    expect(out.output).toContain('Night Drive');
    expect(out.output).toContain('Locked Set');
    expect(out.output).toContain('Short Clip');
    expect(out.output).not.toContain('Already Real');
    expect(out.output).toContain('3 would import');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('limits to DJ_SET embeds for scripting', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(200, listing)));
    const out = await runHearthisImportEmbeds(config, {
      dryRun: true,
      json: true,
      contentType: 'DJ_SET',
    });
    expect(JSON.parse(out.output)).toEqual([
      {
        id: 's1',
        title: 'Night Drive',
        contentType: 'DJ_SET',
        status: 'would import',
        detail: '',
      },
      {
        id: 's2',
        title: 'Locked Set',
        contentType: 'DJ_SET',
        status: 'would import',
        detail: '',
      },
    ]);
  });

  it('imports each embed, passes trackUrl, and reports locked ones', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/api/me/sound?')) {
        return response(200, listing);
      }
      if (url.includes('/s1/import-embed')) {
        expect(JSON.parse(String(init?.body))).toEqual({
          trackUrl: 'https://hearthis.at/yaniho/night-drive/',
        });
        return response(202, { status: 'importing' });
      }
      return response(409, {
        error:
          'The artist has not enabled downloads for this track on hearthis.at',
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const out = await runHearthisImportEmbeds(config, {
      json: true,
      contentType: 'DJ_SET',
    });
    expect(out.exitCode).toBe(0);
    expect(JSON.parse(out.output)).toEqual([
      {
        id: 's1',
        title: 'Night Drive',
        contentType: 'DJ_SET',
        status: 'importing',
        detail: '',
      },
      {
        id: 's2',
        title: 'Locked Set',
        contentType: 'DJ_SET',
        status: 'not downloadable',
        detail: 'downloads are off on hearthis.at',
      },
    ]);
  });

  it('exits 1 when an import fails hard', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/api/me/sound?')) {
        return response(200, {
          total: 1,
          items: [
            {
              id: 's1',
              title: 'Broken',
              source: 'HEARTHIS_EMBED',
              contentType: 'DJ_SET',
            },
          ],
        });
      }
      return response(400, {
        error: 'This embed has no hearthis.at page URL; pass trackUrl',
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const out = await runHearthisImportEmbeds(config, { json: true });
    expect(out.exitCode).toBe(1);
    expect(JSON.parse(out.output)[0].status).toBe('missing url');
  });

  it('says so when no embeds are left', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response(200, { total: 0, items: [] })),
    );
    const out = await runHearthisImportEmbeds(config);
    expect(out).toEqual({
      output: 'No hearthis.at embeds left in your library.',
      exitCode: 0,
    });
  });
});

describe('waitForImportedEmbeds', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('returns as soon as the ids leave processing', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        response(200, {
          processing: [{ id: 's1', status: 'PENDING' }],
          settled: [],
        }),
      )
      .mockResolvedValueOnce(response(200, { processing: [], settled: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const pending = waitForImportedEmbeds(config, ['s1'], { waitSec: 60 });
    await vi.advanceTimersByTimeAsync(5_000);
    const result = await pending;
    expect(result).toEqual({ ready: ['s1'], timedOut: [] });
  });
});
