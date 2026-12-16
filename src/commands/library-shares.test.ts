import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import {
  runLibraryRevokeShare,
  runLibraryShare,
  runLibraryShares,
} from './library-shares.js';

describe('runLibraryShare', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates a share with grantee and expiry', async () => {
    const fetchMock = mockFetchJson(
      {
        id: 'sh1',
        granteeUsername: 'aurora',
        token: 'tok_abc',
        permission: 'DOWNLOAD',
        expiresAt: '2026-12-23T00:00:00.000Z',
        createdAt: '2026-12-16T00:00:00.000Z',
      },
      201,
    );
    const output = await runLibraryShare(TEST_CONFIG, 's1', {
      user: '@aurora',
      permission: 'download',
      expiresDays: '7',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sound/s1/share',
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      permission: 'DOWNLOAD',
      granteeUsername: 'aurora',
      expiresInDays: 7,
    });
    expect(output).toContain('/t/s1?key=tok_abc');
    expect(output).toContain('@aurora');
  });

  it('defaults to read and open links', async () => {
    const fetchMock = mockFetchJson(
      {
        id: 'sh2',
        granteeUsername: null,
        token: 'tok_xyz',
        permission: 'READ',
        expiresAt: null,
      },
      201,
    );
    const output = await runLibraryShare(TEST_CONFIG, 's1');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      permission: 'READ',
    });
    expect(output).toContain('anyone with the link');
    expect(output).toContain('never');
  });

  it('validates permission and expiry', async () => {
    await expect(
      runLibraryShare(TEST_CONFIG, 's1', { permission: 'admin' }),
    ).rejects.toThrow('Invalid --permission');
    await expect(
      runLibraryShare(TEST_CONFIG, 's1', { expiresDays: '400' }),
    ).rejects.toThrow('Invalid --expires-days');
    await expect(runLibraryShare(TEST_CONFIG, '')).rejects.toThrow(
      'Missing sound id',
    );
  });
});

describe('runLibraryShares', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists active shares', async () => {
    const fetchMock = mockFetchJson({
      shares: [
        {
          id: 'sh1',
          permission: 'READ',
          granteeUsername: null,
          expiresAt: null,
          createdAt: '2026-12-16T00:00:00.000Z',
          token: 'tok_abc',
        },
      ],
    });
    const output = await runLibraryShares(TEST_CONFIG, 's1');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sound/s1/shares',
    );
    expect(output).toContain('sh1');
    expect(output).toContain('tok_abc');
    expect(output).toContain('never');
  });

  it('says when there are none', async () => {
    mockFetchJson({ shares: [] });
    expect(await runLibraryShares(TEST_CONFIG, 's1')).toBe(
      'No active share links for this sound.',
    );
  });
});

describe('runLibraryRevokeShare', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deletes the share', async () => {
    const fetchMock = mockFetchJson(undefined, 204);
    expect(await runLibraryRevokeShare(TEST_CONFIG, 'sh1')).toBe(
      'Revoked share sh1.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/sound/shares/sh1',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });
});
