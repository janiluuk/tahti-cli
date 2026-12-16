import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runUsersSearch } from './users.js';

describe('runUsersSearch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists matching users without email-shaped names', async () => {
    const fetchMock = mockFetchJson([
      { username: 'aurora', displayName: 'Aurora', avatarUrl: null },
      { username: 'nils', displayName: 'nils@example.com', avatarUrl: null },
    ]);
    const output = await runUsersSearch(TEST_CONFIG, ' aur ');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/users/search?q=aur',
    );
    expect(output).toContain('aurora');
    expect(output).toContain('nils');
    expect(output).not.toContain('@example.com');
  });

  it('needs a query', async () => {
    await expect(runUsersSearch(TEST_CONFIG, '')).rejects.toThrow(
      'Give a search query',
    );
  });
});
