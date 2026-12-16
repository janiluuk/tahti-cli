import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import {
  formatCloudImportJobs,
  parseCloudImportSource,
  runImportsJobs,
} from './imports-jobs.js';

const JOBS = [
  {
    id: 'j1',
    source: 'SOUNDCLOUD',
    fileName: 'Night Drive',
    status: 'DONE',
    error: null,
    soundId: 's1',
    bytesTransferred: 1024,
    queuedAt: '2026-12-16T10:00:00.000Z',
    completedAt: '2026-12-16T10:01:00.000Z',
  },
  {
    id: 'j2',
    source: 'GOOGLE_DRIVE',
    fileName: 'demo.wav',
    status: 'FAILED',
    error: 'Download failed',
    soundId: null,
    bytesTransferred: null,
    queuedAt: '2026-12-15T10:00:00.000Z',
    completedAt: '2026-12-15T10:01:00.000Z',
  },
];

describe('runImportsJobs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists and filters cloud import jobs', async () => {
    const fetchMock = mockFetchJson({ jobs: JOBS });
    const output = await runImportsJobs(TEST_CONFIG, undefined, {
      source: 'soundcloud',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/cloud-import/jobs',
    );
    expect(output).toContain('Night Drive');
    expect(output).toContain('DONE');
    expect(output).not.toContain('demo.wav');
  });

  it('fetches a single job and returns JSON when asked', async () => {
    const fetchMock = mockFetchJson(JOBS[0]);
    const output = await runImportsJobs(TEST_CONFIG, 'j1', { json: true });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/cloud-import/jobs/j1',
    );
    expect(JSON.parse(output).id).toBe('j1');
  });

  it('reports when there are no jobs and validates --source', async () => {
    mockFetchJson({ jobs: [] });
    expect(await runImportsJobs(TEST_CONFIG)).toBe('No cloud import jobs yet.');
    expect(() => parseCloudImportSource('dropbox')).toThrow('Invalid --source');
  });
});

describe('formatCloudImportJobs', () => {
  it('includes size and errors', () => {
    const table = formatCloudImportJobs(JOBS);
    expect(table).toContain('1.0 KB');
    expect(table).toContain('Download failed');
  });
});
