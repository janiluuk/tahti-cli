// @ts-nocheck
import { apiGet, apiPost, CliError } from '../api-client.js';
import { formatTable } from '../format.js';
import { fetchProcessing } from './library-processing.js';

const PAGE = 100;
const DEFAULT_WAIT_SEC = 0;
const POLL_MS = 5_000;

const CONTENT_TYPES = new Set(['DJ_SET', 'TRACK', 'EMBED', 'LIVE', 'PODCAST']);

/** Every sound in your library that is still a hearthis.at embed. */
export async function fetchHearthisEmbeds(config) {
  const embeds = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await apiGet(
      `/api/me/sound?source=HEARTHIS&limit=${PAGE}&offset=${offset}`,
      config,
    );
    const items = Array.isArray(page) ? page : (page.items ?? []);
    embeds.push(...items.filter((item) => item.source === 'HEARTHIS_EMBED'));
    const total = Array.isArray(page) ? items.length : page.total;
    if (items.length < PAGE || offset + PAGE >= total) {
      return embeds;
    }
  }
}

/** Keep embeds that match optional content-type and title filters. */
export function filterHearthisEmbeds(
  embeds,
  { contentType = null, match = null } = {},
) {
  let filtered = embeds;
  if (contentType) {
    const wanted = String(contentType).toUpperCase();
    filtered = filtered.filter(
      (sound) => String(sound.contentType ?? '').toUpperCase() === wanted,
    );
  }
  if (match) {
    let re;
    try {
      re = new RegExp(match, 'i');
    } catch (error) {
      throw new CliError(`Invalid --match regex: ${error.message}`);
    }
    filtered = filtered.filter((sound) => re.test(String(sound.title ?? '')));
  }
  return filtered;
}

function outcomeFor(error) {
  const message = error?.message ?? String(error);
  if (/not enabled downloads/i.test(message)) {
    return {
      status: 'not downloadable',
      detail: 'downloads are off on hearthis.at',
    };
  }
  if (/already has real audio/i.test(message)) {
    return { status: 'already imported', detail: '' };
  }
  if (/no hearthis\.at page URL/i.test(message)) {
    return {
      status: 'missing url',
      detail: 'pass trackUrl or re-import the embed with a page URL',
    };
  }
  return { status: 'failed', detail: message };
}

function summarize(results) {
  return results.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1;
    return acc;
  }, {});
}

function exitCodeFor(results, { dryRun = false } = {}) {
  if (dryRun) {
    return 0;
  }
  if (
    results.some(
      (row) =>
        row.status === 'failed' ||
        row.status === 'missing url' ||
        row.status === 'timed out',
    )
  ) {
    return 1;
  }
  return 0;
}

function formatOutput(
  results,
  { dryRun = false, total = results.length } = {},
) {
  const counts = summarize(results);
  const summary = Object.entries(counts)
    .map(([status, count]) => `${count} ${status}`)
    .join(', ');
  return `${formatTable(
    ['ID', 'TITLE', 'TYPE', 'STATUS', 'DETAIL'],
    results.map((row) => [
      row.id,
      row.title,
      row.contentType ?? '—',
      row.status,
      row.detail,
    ]),
  )}\n\n${total} hearthis.at embed${total === 1 ? '' : 's'}: ${summary}.${
    dryRun ? '\nRun again without --dry-run to import them.' : ''
  }`;
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Poll `/api/me/sound/processing` until none of the given ids remain, or
 * the wait budget runs out. */
export async function waitForImportedEmbeds(
  config,
  soundIds,
  { waitSec = DEFAULT_WAIT_SEC, log = () => {} } = {},
) {
  if (!waitSec || waitSec <= 0 || soundIds.length === 0) {
    return { ready: [], timedOut: [] };
  }
  const pending = new Set(soundIds);
  const deadline = Date.now() + waitSec * 1000;
  while (pending.size > 0 && Date.now() < deadline) {
    const snapshot = await fetchProcessing(config);
    const processing = Array.isArray(snapshot)
      ? snapshot
      : (snapshot?.processing ?? []);
    const still = new Set(
      processing.map((sound) => sound.id).filter((id) => pending.has(id)),
    );
    for (const id of [...pending]) {
      if (!still.has(id)) {
        pending.delete(id);
      }
    }
    if (pending.size === 0) {
      break;
    }
    log(
      `Waiting for ${pending.size} import${pending.size === 1 ? '' : 's'} to finish…`,
    );
    await sleep(POLL_MS);
  }
  return {
    ready: soundIds.filter((id) => !pending.has(id)),
    timedOut: [...pending],
  };
}

/** Ask the API to download each embed's audio from hearthis.at and turn the
 * sound into a real upload (`POST /api/me/sound/:id/import-embed`). The
 * server queues the download; the sound keeps its id, plays, likes and
 * places in collections.
 *
 * Scripting: returns `{ output, exitCode }` (non-zero on failed / missing URL
 * / wait timeout). Prefer `--json` for machine-readable rows. */
export async function runHearthisImportEmbeds(
  config,
  {
    dryRun = false,
    json = false,
    limit = null,
    contentType = null,
    match = null,
    wait = DEFAULT_WAIT_SEC,
    log = (line) => process.stderr.write(`${line}\n`),
  } = {},
) {
  if (contentType) {
    const wanted = String(contentType).toUpperCase();
    if (!CONTENT_TYPES.has(wanted)) {
      throw new CliError(
        `Unknown --content-type ${contentType}. Use one of: ${[...CONTENT_TYPES].join(', ')}`,
      );
    }
    contentType = wanted;
  }

  const waitSec =
    typeof wait === 'number' && Number.isFinite(wait)
      ? Math.max(0, wait)
      : Number.parseInt(String(wait ?? '0'), 10) || 0;

  let embeds = filterHearthisEmbeds(await fetchHearthisEmbeds(config), {
    contentType,
    match,
  });
  if (limit !== null) {
    embeds = embeds.slice(0, limit);
  }
  if (embeds.length === 0) {
    const empty = json
      ? '[]'
      : contentType || match
        ? 'No matching hearthis.at embeds in your library.'
        : 'No hearthis.at embeds left in your library.';
    return { output: empty, exitCode: 0 };
  }

  const results = [];
  for (const sound of embeds) {
    const base = {
      id: sound.id,
      title: sound.title,
      contentType: sound.contentType ?? null,
      detail: '',
    };
    if (dryRun) {
      results.push({ ...base, status: 'would import' });
      continue;
    }
    try {
      const body = sound.embedSourceUrl
        ? { trackUrl: sound.embedSourceUrl }
        : {};
      await apiPost(
        `/api/me/sound/${encodeURIComponent(sound.id)}/import-embed`,
        body,
        config,
      );
      results.push({ ...base, status: 'importing' });
    } catch (error) {
      if (!(error instanceof CliError)) {
        throw error;
      }
      results.push({ ...base, ...outcomeFor(error) });
    }
  }

  if (!dryRun && waitSec > 0) {
    const importing = results
      .filter((row) => row.status === 'importing')
      .map((row) => row.id);
    const { timedOut } = await waitForImportedEmbeds(config, importing, {
      waitSec,
      log: json ? () => {} : log,
    });
    for (const row of results) {
      if (row.status === 'importing' && timedOut.includes(row.id)) {
        row.status = 'timed out';
        row.detail = `still processing after ${waitSec}s`;
      } else if (row.status === 'importing' && !timedOut.includes(row.id)) {
        row.status = 'ready';
      }
    }
  }

  const exitCode = exitCodeFor(results, { dryRun });
  if (json) {
    return { output: JSON.stringify(results, null, 2), exitCode };
  }
  return {
    output: formatOutput(results, { dryRun, total: embeds.length }),
    exitCode,
  };
}
