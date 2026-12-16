import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, TEST_CONFIG } from '../test-helpers';
import { runImportSoundcloud } from './import-soundcloud.js';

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

const tracks = Array.from({ length: 25 }, (_, index) => ({
  id: String(index + 1),
  title: `Track ${index + 1}`,
  durationMs: 180_000,
  artworkUrl: null,
  downloadable: true,
  createdAt: '2026-12-01T00:00:00.000Z',
}));

describe('runImportSoundcloud', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists a profile without importing when no selection is given', async () => {
    const fetchMock = mockResponses({ body: { tracks: tracks.slice(0, 2) } });
    const output = await runImportSoundcloud(TEST_CONFIG, {
      profile: 'yani-ho',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/soundcloud/by-username?profileUrl=yani-ho',
    );
    expect(output).toContain('Track 1');
    expect(output).toContain('--all');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('queues all tracks in batches of 20', async () => {
    const fetchMock = mockResponses(
      { body: { tracks } },
      {
        body: {
          imports: Array.from({ length: 20 }, (_, i) => ({
            cloudImportJobId: `j${i}`,
            status: 'queued',
          })),
        },
        status: 202,
      },
      {
        body: {
          imports: Array.from({ length: 5 }, (_, i) => ({
            cloudImportJobId: `k${i}`,
            status: 'queued',
          })),
        },
        status: 202,
      },
    );
    const result = await runImportSoundcloud(TEST_CONFIG, { all: true });
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('Queued 25 SoundCloud tracks');
    expect(fetchCallUrl(fetchMock.mock.calls[1])).toBe(
      'https://api.example.test/api/me/soundcloud/import',
    );
    const firstBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    const secondBody = JSON.parse(fetchMock.mock.calls[2][1].body);
    expect(firstBody.tracks).toHaveLength(20);
    expect(secondBody.tracks).toHaveLength(5);
    expect(firstBody.tracks[0]).toEqual({ trackId: '1', title: 'Track 1' });
  });

  it('selects tracks by id and supports --dry-run', async () => {
    const fetchMock = mockResponses({ body: { tracks: tracks.slice(0, 3) } });
    const result = await runImportSoundcloud(TEST_CONFIG, {
      track: ['1', '3', '1'],
      dryRun: true,
    });
    expect(result).toContain('Would queue 2 SoundCloud tracks');
    expect(result).toContain('Track 3');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects unknown ids and --all with --track', async () => {
    mockResponses({ body: { tracks: tracks.slice(0, 2) } });
    await expect(
      runImportSoundcloud(TEST_CONFIG, { track: ['99'] }),
    ).rejects.toThrow('No downloadable SoundCloud track with id 99');

    mockResponses({ body: { tracks: tracks.slice(0, 2) } });
    await expect(
      runImportSoundcloud(TEST_CONFIG, { all: true, track: ['1'] }),
    ).rejects.toThrow('either --all or --track');
  });

  it('reports partial batch failures with exit code 1', async () => {
    const fetchMock = mockResponses(
      { body: { tracks } },
      { status: 403, body: { error: 'Upload restricted' } },
      {
        body: {
          imports: Array.from({ length: 5 }, (_, i) => ({
            cloudImportJobId: `k${i}`,
            status: 'queued',
          })),
        },
        status: 202,
      },
    );
    const result = await runImportSoundcloud(TEST_CONFIG, { all: true });
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('Some batches failed');
    expect(result.output).toContain('Upload restricted');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
