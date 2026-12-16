import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import {
  runSoundcloudConnect,
  runSoundcloudDisconnect,
  runSoundcloudStatus,
  soundcloudConnectUrl,
} from './soundcloud.js';

describe('soundcloud commands', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows connection status', async () => {
    const fetchMock = mockFetchJson({ connected: true, configured: true });
    const output = await runSoundcloudStatus(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/soundcloud',
    );
    expect(output).toContain('Connected');
    expect(output).toContain('yes');
  });

  it('prints the dashboard URL for connect when configured', async () => {
    mockFetchJson({ connected: false, configured: true });
    const output = await runSoundcloudConnect({
      ...TEST_CONFIG,
      apiUrl: 'https://api.tahti.live',
    });
    expect(output).toContain(
      'https://tahti.live/dashboard/upload/import/soundcloud',
    );
  });

  it('uses the API OAuth start URL for non-api hosts', () => {
    expect(soundcloudConnectUrl('http://localhost:3000')).toBe(
      'http://localhost:3000/api/me/soundcloud/oauth/start',
    );
  });

  it('refuses to connect when OAuth is not configured', async () => {
    mockFetchJson({ connected: false, configured: false });
    await expect(runSoundcloudConnect(TEST_CONFIG)).rejects.toThrow(
      'not configured',
    );
  });

  it('disconnects and reports the returned status', async () => {
    const fetchMock = mockFetchJson({ connected: false, configured: true });
    const output = await runSoundcloudDisconnect(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/soundcloud',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
    expect(output).toContain('SoundCloud disconnected');
  });
});
