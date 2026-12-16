// @ts-nocheck
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { apiGet, CliError } from '../api-client.js';
import { formatDetails, formatTable } from '../format.js';

function releaseId(id) {
  if (!id) {
    throw new CliError(
      'Missing release id.\nRun `tahti releases analytics --help` for usage.',
    );
  }
  return id;
}

export function formatReleaseAnalytics(analytics) {
  const details = formatDetails([
    ['Release', analytics.releaseId],
    ['Smart link', analytics.smartLinkSlug],
    ['Link views', analytics.smartLinkViewCount],
    ['Total clicks', analytics.totalClicks],
  ]);
  const rows = Object.entries(analytics.clicksByPlatform ?? {});
  if (rows.length === 0) {
    return `${details}\n\nNo store clicks yet.`;
  }
  const table = formatTable(['PLATFORM', 'CLICKS'], rows);
  return `${details}\n\n${table}`;
}

export async function runReleasesAnalytics(config, id, { json = false } = {}) {
  const release = releaseId(id);
  const analytics = await apiGet(
    `/api/me/releases/${encodeURIComponent(release)}/analytics`,
    config,
  );
  if (json) {
    return JSON.stringify(analytics, null, 2);
  }
  return formatReleaseAnalytics(analytics);
}

export async function runReleasesExport(
  config,
  id,
  { out, json = false } = {},
) {
  const release = releaseId(id);
  const pack = await apiGet(
    `/api/me/releases/${encodeURIComponent(release)}/export.json`,
    config,
  );
  const text = JSON.stringify(pack, null, 2);
  if (out) {
    const target = resolve(out);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, `${text}\n`);
    return `Wrote release export to ${target}`;
  }
  if (json) {
    return JSON.stringify(pack, null, 2);
  }
  return text;
}
