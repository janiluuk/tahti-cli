import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runTokensCreate, runTokensList, runTokensRevoke } from './tokens.js';

describe('runTokensList', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists tokens without any secret', async () => {
    const fetchMock = mockFetchJson([
      {
        id: 't_1',
        name: 'laptop',
        tokenPrefix: 'tahti_ab12',
        scopes: ['read', 'write'],
        lastUsedAt: null,
        expiresAt: null,
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ]);
    const output = await runTokensList(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/api-tokens',
    );
    expect(output).toContain('laptop');
    expect(output).toContain('tahti_ab12');
    expect(output).toContain('never');
  });

  it('says when there are none', async () => {
    mockFetchJson([]);
    expect(await runTokensList(TEST_CONFIG)).toBe('No active API tokens.');
  });
});

describe('runTokensCreate', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates a token with scopes and expiry and prints the secret once', async () => {
    const fetchMock = mockFetchJson({
      id: 't_2',
      name: 'ci',
      tokenPrefix: 'tahti_cd34',
      scopes: ['read', 'write'],
      expiresAt: '2027-01-01T00:00:00.000Z',
      createdAt: '2026-10-01T00:00:00.000Z',
      token: 'tahti_cd34secret',
    });
    const output = await runTokensCreate(TEST_CONFIG, ' ci ', {
      write: true,
      expiresDays: '90',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/api-tokens',
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      name: 'ci',
      scopes: ['read', 'write'],
      expiresInDays: 90,
    });
    expect(output).toContain('tahti_cd34secret');
    expect(output).toContain('shown once');
  });

  it('validates name, scope and expiry', async () => {
    await expect(runTokensCreate(TEST_CONFIG, '')).rejects.toThrow(
      'Give the token a name',
    );
    await expect(
      runTokensCreate(TEST_CONFIG, 'ci', { scope: 'admin' }),
    ).rejects.toThrow('Invalid --scope');
    await expect(
      runTokensCreate(TEST_CONFIG, 'ci', { expiresDays: '4000' }),
    ).rejects.toThrow('Invalid --expires-days');
  });
});

describe('runTokensRevoke', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deletes the token', async () => {
    const fetchMock = mockFetchJson(undefined, 204);
    expect(await runTokensRevoke(TEST_CONFIG, 't_1')).toBe(
      'Revoked token t_1.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/api-tokens/t_1',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });
});
