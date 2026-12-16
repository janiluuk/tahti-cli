// @ts-nocheck
import { apiGet, CliError } from '../api-client.js';
import { formatBytes, formatDate, formatTable } from '../format.js';

export const CLOUD_IMPORT_SOURCES = ['GOOGLE_DRIVE', 'SOUNDCLOUD', 'HEARTHIS'];
export const CLOUD_IMPORT_TERMINAL_STATUSES = ['DONE', 'FAILED'];

const WAIT_INTERVAL_MS = 3000;
const WAIT_TIMEOUT_MS = 600_000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseCloudImportSource(value) {
  if (value === undefined || value === '') {
    return undefined;
  }
  const source = String(value).trim().toUpperCase().replace(/-/g, '_');
  if (!CLOUD_IMPORT_SOURCES.includes(source)) {
    throw new CliError(
      `Invalid --source "${value}". Expected one of: ${CLOUD_IMPORT_SOURCES.map(
        (entry) => entry.toLowerCase().replace(/_/g, '-'),
      ).join(', ')}.`,
    );
  }
  return source;
}

export function isCloudImportTerminal(status) {
  return CLOUD_IMPORT_TERMINAL_STATUSES.includes(status);
}

export function formatCloudImportJobs(jobs) {
  return formatTable(
    ['ID', 'SOURCE', 'FILE', 'STATUS', 'SIZE', 'QUEUED', 'ERROR'],
    jobs.map((job) => [
      job.id,
      job.source,
      job.fileName,
      job.status,
      job.bytesTransferred === null ? null : formatBytes(job.bytesTransferred),
      formatDate(job.queuedAt),
      job.error,
    ]),
  );
}

export async function waitForCloudImportJobs(
  config,
  jobIds,
  {
    timeoutMs = WAIT_TIMEOUT_MS,
    intervalMs = WAIT_INTERVAL_MS,
    fetchImpl,
  } = {},
) {
  const wanted = new Set(jobIds);
  const started = Date.now();
  let jobs;
  for (;;) {
    const result = await apiGet('/api/me/cloud-import/jobs', config, {
      fetchImpl,
    });
    jobs = (result.jobs ?? []).filter((job) => wanted.has(job.id));
    if (
      jobs.length > 0 &&
      jobs.every((job) => isCloudImportTerminal(job.status))
    ) {
      return { jobs, timedOut: false };
    }
    if (Date.now() - started >= timeoutMs) {
      return { jobs, timedOut: true };
    }
    await sleep(intervalMs);
  }
}

export async function runImportsJobs(
  config,
  jobId,
  { source, wait = false, json = false, fetchImpl } = {},
) {
  const sourceFilter = parseCloudImportSource(source);

  if (jobId) {
    const job = await apiGet(
      `/api/me/cloud-import/jobs/${encodeURIComponent(jobId)}`,
      config,
      { fetchImpl },
    );
    if (json) {
      return JSON.stringify(job, null, 2);
    }
    return formatCloudImportJobs([job]);
  }

  const result = await apiGet('/api/me/cloud-import/jobs', config, {
    fetchImpl,
  });
  let jobs = result.jobs ?? [];
  if (sourceFilter) {
    jobs = jobs.filter((job) => job.source === sourceFilter);
  }

  let timedOut = false;
  if (wait) {
    const pending = jobs
      .filter((job) => !isCloudImportTerminal(job.status))
      .map((job) => job.id);
    if (pending.length > 0) {
      const waited = await waitForCloudImportJobs(config, pending, {
        fetchImpl,
      });
      jobs = waited.jobs;
      timedOut = waited.timedOut;
    }
  }

  if (json) {
    return JSON.stringify({ jobs, timedOut }, null, 2);
  }
  if (jobs.length === 0) {
    return sourceFilter
      ? `No ${sourceFilter.toLowerCase().replace(/_/g, ' ')} import jobs.`
      : 'No cloud import jobs yet.';
  }
  const table = formatCloudImportJobs(jobs);
  return timedOut
    ? `${table}\n\nStill processing after 10 minutes; run \`tahti imports jobs\` again to check.`
    : table;
}
