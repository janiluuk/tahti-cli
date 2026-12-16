import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runPartiesList, runPartiesRemind } from './parties.js';

describe('listening parties commands', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists upcoming listening parties', async () => {
    const fetchMock = mockFetchJson({
      parties: [
        {
          id: 'party_1',
          title: 'Album Premiere',
          status: 'SCHEDULED',
          startsAt: '2026-12-20T18:00:00.000Z',
          host: { displayName: 'Mira' },
        },
      ],
    });
    const output = await runPartiesList(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/listening-parties',
    );
    expect(output).toContain('Album Premiere');
    expect(output).toContain('Mira');
  });

  it('sets a reminder for a listening party', async () => {
    const fetchMock = mockFetchJson({ ok: true });
    const output = await runPartiesRemind(TEST_CONFIG, 'party_1');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/listening-parties/party_1/reminder',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(output).toContain('party_1');
  });

  it('requires a party id for remind', async () => {
    await expect(runPartiesRemind(TEST_CONFIG, undefined)).rejects.toThrow(
      'Missing listening party id',
    );
  });
});
