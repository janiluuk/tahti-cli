// @ts-nocheck
import { apiPost, CliError } from '../api-client.js';

export async function runLibraryRetry(config, id, { json = false } = {}) {
  if (!id) {
    throw new CliError(
      'Missing sound id.\nRun `tahti library retry --help` for usage.',
    );
  }
  const result = await apiPost(
    `/api/me/sound/${encodeURIComponent(id)}/retry-processing`,
    undefined,
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  return `Queued ${result.id ?? id} for processing again (${result.status ?? 'PENDING'}). Run \`tahti library processing\` to follow it.`;
}
