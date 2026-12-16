import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runStashDownload } from './stash-download.js';
import { runStashRevokeShare, runStashShare } from './stash-share.js';

describe('runStashDownload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prints the signed URL with --url', async () => {
    const fetchMock = mockFetchJson({
      url: 'https://storage.example.test/signed',
      filename: 'master.wav',
    });
    expect(await runStashDownload(TEST_CONFIG, 'st_1', { url: true })).toBe(
      'https://storage.example.test/signed',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/stash/st_1/download',
    );
  });

  it('needs a file id', async () => {
    await expect(runStashDownload(TEST_CONFIG, '')).rejects.toThrow(
      'Missing stash file id',
    );
  });
});

describe('runStashShare', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates a download share with expiry and grantee', async () => {
    const fetchMock = mockFetchJson({
      id: 'sh_1',
      token: 'tok_secret',
      permission: 'DOWNLOAD',
      expiresAt: '2026-12-01T00:00:00.000Z',
    });
    const output = await runStashShare(TEST_CONFIG, 'st_1', {
      user: '@aurora',
      permission: 'download',
      expiresDays: '7',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/stash/st_1/share',
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      permission: 'DOWNLOAD',
      granteeUsername: 'aurora',
      expiresInDays: 7,
    });
    expect(output).toContain('@aurora');
    expect(output).toContain('tok_secret');
    expect(output).toContain('2026-12-01');
  });

  it('validates permission and expiry', async () => {
    await expect(
      runStashShare(TEST_CONFIG, 'st_1', { permission: 'admin' }),
    ).rejects.toThrow('Invalid --permission');
    await expect(
      runStashShare(TEST_CONFIG, 'st_1', { expiresDays: '400' }),
    ).rejects.toThrow('Invalid --expires-days');
  });

  it('revokes a share', async () => {
    const fetchMock = mockFetchJson({ ok: true });
    expect(await runStashRevokeShare(TEST_CONFIG, 'sh_1')).toBe(
      'Revoked stash share sh_1.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/stash/shares/sh_1',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });
});
