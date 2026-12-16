import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runFollow, runFollowers, runFollowing } from './follow.js';

describe('runFollow', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows and unfollows an artist', async () => {
    const fetchMock = mockFetchJson({ following: true, followerCount: 12 });
    expect(await runFollow(TEST_CONFIG, '@aurora')).toBe(
      'Following @aurora. They have 12 followers.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/artists/aurora/follow',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');

    mockFetchJson({ following: false, followerCount: 11 });
    expect(await runFollow(TEST_CONFIG, 'aurora', { follow: false })).toBe(
      'Unfollowed @aurora. They have 11 followers.',
    );
  });

  it('needs a username', async () => {
    await expect(runFollow(TEST_CONFIG, '  ')).rejects.toThrow(
      'Give a username',
    );
  });
});

describe('runFollowing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the accounts an artist follows', async () => {
    const fetchMock = mockFetchJson({
      users: [
        { username: 'aurora', displayName: 'Aurora', avatarUrl: null },
        { username: 'nils', displayName: 'nils@example.com', avatarUrl: null },
      ],
      hasMore: true,
    });
    const output = await runFollowing(TEST_CONFIG, {
      username: '@aurora',
      offset: '30',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/artists/aurora/following?offset=30',
    );
    expect(output).toContain('aurora');
    expect(output).toContain('nils');
    expect(output).not.toContain('@example.com');
    expect(output).toContain('--offset');
  });

  it('defaults to your own account', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ username: 'yaniho' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ users: [], hasMore: false }),
      });
    vi.stubGlobal('fetch', fetchMock);
    expect(await runFollowing(TEST_CONFIG)).toBe(
      '@yaniho is not following anyone.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[1])).toBe(
      'https://api.example.test/api/v1/artists/yaniho/following',
    );
  });
});

describe('runFollowers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists followers with paging hint', async () => {
    const fetchMock = mockFetchJson({
      users: [{ username: 'fan', displayName: 'Fan', avatarUrl: null }],
      hasMore: true,
    });
    const output = await runFollowers(TEST_CONFIG, {
      username: '@aurora',
      offset: '30',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/artists/aurora/followers?offset=30',
    );
    expect(output).toContain('fan');
    expect(output).toContain('--offset');
  });

  it('explains an empty hidden list', async () => {
    mockFetchJson({ users: [], hasMore: false });
    expect(await runFollowers(TEST_CONFIG, { username: 'aurora' })).toBe(
      '@aurora has no public followers.',
    );
  });
});
