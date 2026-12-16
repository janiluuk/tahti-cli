// @ts-nocheck
import {
  apiGet,
  apiPost,
  buildQuery,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatDate, formatDuration, formatTable } from '../format.js';
import {
  formatCloudImportJobs,
  waitForCloudImportJobs,
} from './imports-jobs.js';

export const SOUNDCLOUD_IMPORT_BATCH_SIZE = 20;
export const MAX_SOUNDCLOUD_TRACKS = 50;

function trackRefs(track) {
  if (track === undefined) {
    return [];
  }
  return (Array.isArray(track) ? track : [track])
    .map((entry) => String(entry).trim())
    .filter(Boolean);
}

export function formatSoundcloudTracks(tracks) {
  return formatTable(
    ['#', 'ID', 'TITLE', 'LENGTH', 'CREATED'],
    tracks.map((track, index) => [
      index + 1,
      track.id,
      track.title,
      formatDuration((track.durationMs ?? 0) / 1000),
      formatDate(track.createdAt),
    ]),
  );
}

export async function fetchSoundcloudTracks(
  config,
  { profile, fetchImpl } = {},
) {
  const path = profile
    ? `/api/me/soundcloud/by-username${buildQuery({ profileUrl: profile })}`
    : '/api/me/soundcloud/tracks';
  const result = await apiGet(path, config, { fetchImpl });
  return result.tracks ?? [];
}

export function selectSoundcloudTracks(
  tracks,
  { track, all = false, limit } = {},
) {
  const refs = trackRefs(track);
  if (all && refs.length > 0) {
    throw new CliError('Use either --all or --track, not both.');
  }
  const count = parsePositiveInt('--limit', limit, MAX_SOUNDCLOUD_TRACKS);

  let selected;
  if (all) {
    selected = tracks;
  } else if (refs.length > 0) {
    const byId = new Map(tracks.map((entry) => [entry.id, entry]));
    const missing = refs.filter((id) => !byId.has(id));
    if (missing.length > 0) {
      throw new CliError(
        `No downloadable SoundCloud track with id ${missing.join(', ')}. Run \`tahti import soundcloud\` to list ids.`,
      );
    }
    selected = [...new Set(refs)].map((id) => byId.get(id));
  } else {
    return null;
  }

  return count === undefined ? selected : selected.slice(0, count);
}

function chunk(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export async function runImportSoundcloud(
  config,
  {
    profile,
    track,
    all = false,
    limit,
    dryRun = false,
    wait = false,
    json = false,
    fetchImpl,
  } = {},
) {
  const tracks = await fetchSoundcloudTracks(config, { profile, fetchImpl });
  const selected = selectSoundcloudTracks(tracks, { track, all, limit });

  if (selected === null) {
    if (tracks.length === 0) {
      return profile
        ? `No downloadable tracks found for ${profile}.`
        : 'No downloadable SoundCloud tracks found. Connect SoundCloud with `tahti soundcloud connect` first.';
    }
    return `${formatSoundcloudTracks(tracks)}\n\nPass --all to queue every track, or --track <id> (repeatable) for some.`;
  }

  if (selected.length === 0) {
    return 'No tracks selected.';
  }

  if (dryRun) {
    if (json) {
      return JSON.stringify({ dryRun: true, tracks: selected }, null, 2);
    }
    return `Would queue ${selected.length} SoundCloud track${
      selected.length === 1 ? '' : 's'
    }:\n\n${formatSoundcloudTracks(selected)}`;
  }

  const batches = chunk(selected, SOUNDCLOUD_IMPORT_BATCH_SIZE);
  const queued = [];
  const failures = [];
  for (const batch of batches) {
    try {
      const result = await apiPost(
        '/api/me/soundcloud/import',
        {
          tracks: batch.map((entry) => ({
            trackId: entry.id,
            title: entry.title,
          })),
        },
        config,
        { fetchImpl },
      );
      for (const [index, item] of (result.imports ?? []).entries()) {
        queued.push({
          cloudImportJobId: item.cloudImportJobId,
          status: item.status,
          track: batch[index],
        });
      }
    } catch (error) {
      if (!(error instanceof CliError)) {
        throw error;
      }
      failures.push({ tracks: batch, error: error.message });
    }
  }

  let jobs = [];
  let timedOut = false;
  if (wait && queued.length > 0) {
    const waited = await waitForCloudImportJobs(
      config,
      queued.map((entry) => entry.cloudImportJobId),
      { fetchImpl },
    );
    jobs = waited.jobs;
    timedOut = waited.timedOut;
  }

  const failedJobs = jobs.filter((job) => job.status === 'FAILED');
  const exitCode = failures.length > 0 || failedJobs.length > 0 ? 1 : 0;

  if (json) {
    return {
      output: JSON.stringify(
        {
          imports: queued,
          failures,
          ...(wait ? { jobs, timedOut } : {}),
        },
        null,
        2,
      ),
      exitCode,
    };
  }

  const lines = [
    `Queued ${queued.length} SoundCloud track${
      queued.length === 1 ? '' : 's'
    } in ${batches.length - failures.length} batch${
      batches.length - failures.length === 1 ? '' : 'es'
    }.`,
  ];
  if (queued.length > 0) {
    lines.push(
      '',
      formatTable(
        ['JOB', 'TRACK', 'STATUS'],
        queued.map((entry) => [
          entry.cloudImportJobId,
          entry.track.title,
          entry.status,
        ]),
      ),
    );
  }
  if (wait && jobs.length > 0) {
    lines.push('', formatCloudImportJobs(jobs));
    if (timedOut) {
      lines.push(
        '',
        'Still processing after 10 minutes; run `tahti imports jobs` to check again.',
      );
    }
  } else if (queued.length > 0) {
    lines.push('', 'Track progress with `tahti imports jobs`.');
  }
  if (failures.length > 0) {
    lines.push('', 'Some batches failed:');
    for (const failure of failures) {
      lines.push(
        `  ${failure.tracks.map((entry) => entry.title).join(', ')}: ${failure.error}`,
      );
    }
  }
  return { output: lines.join('\n'), exitCode };
}
