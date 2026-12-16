import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runSessionsList, runSessionsRevoke } from './sessions.js';

describe('runSessionsList', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists sessions and marks the current one', async () => {
    const fetchMock = mockFetchJson({
      sessions: [
        {
          id: 'sess_1',
          deviceLabel: 'Firefox',
          current: true,
          ipAddress: '1.2.3.4',
          countryCode: 'FI',
          createdAt: '2026-10-01T00:00:00.000Z',
          lastUsedAt: '2026-10-02T00:00:00.000Z',
        },
      ],
    });
    const output = await runSessionsList(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sessions',
    );
    expect(output).toContain('Firefox');
    expect(output).toContain('yes');
    expect(output).toContain('FI');
  });

  it('says when there are none', async () => {
    mockFetchJson({ sessions: [] });
    expect(await runSessionsList(TEST_CONFIG)).toBe('No active sessions.');
  });
});

describe('runSessionsRevoke', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('revokes one session or all sessions', async () => {
    const fetchMock = mockFetchJson({ message: 'Session revoked' });
    expect(await runSessionsRevoke(TEST_CONFIG, 'sess_1')).toBe(
      'Revoked session sess_1.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sessions/sess_1',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');

    await expect(
      runSessionsRevoke(TEST_CONFIG, undefined, { all: true }),
    ).rejects.toThrow('--yes');

    mockFetchJson({ message: 'Signed out everywhere' });
    expect(
      await runSessionsRevoke(TEST_CONFIG, undefined, { all: true, yes: true }),
    ).toBe('Signed out of all sessions.');
  });

  it('rejects a missing id or conflicting flags', async () => {
    await expect(runSessionsRevoke(TEST_CONFIG, undefined)).rejects.toThrow(
      'Missing session id',
    );
    await expect(
      runSessionsRevoke(TEST_CONFIG, 'sess_1', { all: true }),
    ).rejects.toThrow('not both');
  });
});
