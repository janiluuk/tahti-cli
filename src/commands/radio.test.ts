import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import { runRadioNow, runRadioSchedule, runRadioStations } from './radio.js';

describe('radio commands', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows what is playing now on Tahti Radio', async () => {
    const fetchMock = mockFetchJson({
      nowPlaying: {
        title: 'Midnight Signal',
        artist: 'Mira',
        showName: 'Late Night Dub',
      },
      listeners: 14,
    });
    const output = await runRadioNow(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/radio',
    );
    expect(output).toContain('Midnight Signal');
    expect(output).toContain('Mira');
    expect(output).toContain('Late Night Dub');
    expect(output).toContain('14');
  });

  it('lists upcoming radio schedule slots', async () => {
    const fetchMock = mockFetchJson({
      slots: [
        {
          id: 'slot_1',
          title: 'Morning Ambient',
          host: 'Lauri',
          startsAt: '2026-12-17T08:00:00.000Z',
          endsAt: '2026-12-17T10:00:00.000Z',
        },
      ],
    });
    const output = await runRadioSchedule(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/radio/slots',
    );
    expect(output).toContain('Morning Ambient');
    expect(output).toContain('Lauri');
  });

  it('lists enabled internet radio stations', async () => {
    const fetchMock = mockFetchJson([
      {
        slug: 'radio-helsinki',
        name: 'Radio Helsinki',
        genre: 'Eclectic',
        country: 'FI',
        streamUrl: 'https://stream.example.test/rh.mp3',
      },
    ]);
    const output = await runRadioStations(TEST_CONFIG);
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/v1/internet-radio/presets/enabled',
    );
    expect(output).toContain('Radio Helsinki');
    expect(output).toContain('Eclectic');
  });
});
