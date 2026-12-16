import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import {
  runNotificationsPrefs,
  runNotificationsUnread,
} from './notifications-prefs.js';

const PREFS = {
  notifyMoneyMovesEmail: true,
  notifyMoneyMovesInApp: false,
  notifyListenerActivityEmail: true,
  notifyWeeklyRecapEmail: false,
  notifyStudioJobsInApp: true,
};

describe('runNotificationsPrefs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows current preferences without flags', async () => {
    const fetchMock = mockFetchJson(PREFS);
    const output = await runNotificationsPrefs(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/notification-preferences',
    );
    expect(output).toContain('on');
    expect(output).not.toContain('saved');
  });

  it('patches only the flags given', async () => {
    const fetchMock = mockFetchJson({ ...PREFS, notifyWeeklyRecapEmail: true });
    const output = await runNotificationsPrefs(TEST_CONFIG, {
      weeklyRecap: 'on',
      studioJobs: 'off',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/notification-preferences',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      notifyWeeklyRecapEmail: true,
      notifyStudioJobsInApp: false,
    });
    expect(output).toContain('Preferences saved.');
  });

  it('rejects invalid on/off values', async () => {
    await expect(
      runNotificationsPrefs(TEST_CONFIG, { moneyEmail: 'maybe' }),
    ).rejects.toThrow('Invalid --money-email');
  });
});

describe('runNotificationsUnread', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prints unread counts per kind', async () => {
    const fetchMock = mockFetchJson({
      total: 3,
      byKind: { social: 2, music: 1, money: 0, governance: 0, other: 0 },
    });
    const output = await runNotificationsUnread(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/notifications/unread-counts',
    );
    expect(output).toContain('social');
    expect(output).toContain('3 unread total');
  });

  it('says when there is nothing unread', async () => {
    mockFetchJson({
      total: 0,
      byKind: { social: 0, music: 0, money: 0, governance: 0, other: 0 },
    });
    expect(await runNotificationsUnread(TEST_CONFIG)).toBe(
      'No unread notifications.',
    );
  });
});
