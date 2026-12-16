// @ts-nocheck
import { apiGet, buildQuery, CliError } from '../api-client.js';
import { formatDetails, formatTable } from '../format.js';

export const INSIGHTS_PERIODS = ['7d', '30d', 'all'];

function normalizePeriod(period) {
  if (period === undefined) {
    return '30d';
  }
  const normalized = String(period).trim().toLowerCase();
  if (!INSIGHTS_PERIODS.includes(normalized)) {
    throw new CliError('Invalid --period. Expected one of: 7d, 30d, all.');
  }
  return normalized;
}

export async function runLibraryInsights(
  config,
  id,
  { period, json = false } = {},
) {
  if (!id) {
    throw new CliError(
      'Missing sound id.\nRun `tahti library insights --help` for usage.',
    );
  }
  const window = normalizePeriod(period);
  const result = await apiGet(
    `/api/me/sound/${encodeURIComponent(id)}/insights${buildQuery({ period: window })}`,
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const details = formatDetails([
    ['Title', result.title],
    ['Period', result.period],
    ['Downloads', result.totalDownloads],
    ['Plays', result.totalPlays],
    [
      'Peak listeners/day',
      Math.max(0, ...(result.dailyUsers ?? []).map((d) => d.users)),
    ],
  ]);
  const countries = [...(result.countries ?? [])]
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
  if (countries.length === 0) {
    return `${details}\n\nNo downloads in this period.`;
  }
  const table = formatTable(
    ['COUNTRY', 'DOWNLOADS'],
    countries.map((row) => [row.displayName || row.countryCode, row.count]),
  );
  return `${details}\n\n${table}`;
}
