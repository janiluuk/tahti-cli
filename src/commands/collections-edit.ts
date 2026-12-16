// @ts-nocheck
import {
  apiPost,
  apiSendJson,
  apiSendNoContent,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatDate, formatDetails, formatTable } from '../format.js';
import { fetchCollection } from './collections-show.js';

export const COLLECTION_STYLES = [
  'ALBUM',
  'EP',
  'SINGLE',
  'DJ_SET_SERIES',
  'PODCAST',
  'RECORDING',
  'PLAYLIST',
];

function collectionPath(slug) {
  return `/api/me/collections/${encodeURIComponent(slug)}`;
}

function itemsPath(slug) {
  return `/api/me/collections/${encodeURIComponent(slug)}/items`;
}

function normalizeEnum(flag, value, allowed) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const normalized = String(value).trim().toUpperCase().replace(/-/g, '_');
  if (!allowed.includes(normalized)) {
    throw new CliError(
      `Invalid ${flag} "${value}". Expected one of: ${allowed
        .map((entry) => entry.toLowerCase().replace(/_/g, '-'))
        .join(', ')}.`,
    );
  }
  return normalized;
}

function parseOnOff(flag, value) {
  if (value === undefined) {
    return undefined;
  }
  const normalized = String(value).trim().toLowerCase();
  if (['on', 'true', 'yes', '1'].includes(normalized)) {
    return true;
  }
  if (['off', 'false', 'no', '0'].includes(normalized)) {
    return false;
  }
  throw new CliError(`Invalid ${flag} "${value}". Expected on or off.`);
}

function editVisibility({ visibility, private: isPrivate, public: isPublic }) {
  const parsed = normalizeEnum('--visibility', visibility, [
    'PUBLIC',
    'UNLISTED',
    'DRAFT',
  ]);
  if (isPrivate && isPublic) {
    throw new CliError('--private and --public disagree.');
  }
  if (isPrivate && parsed && parsed !== 'DRAFT') {
    throw new CliError(`--private and --visibility ${visibility} disagree.`);
  }
  if (isPublic && parsed && parsed !== 'PUBLIC') {
    throw new CliError(`--public and --visibility ${visibility} disagree.`);
  }
  return parsed ?? (isPrivate ? 'DRAFT' : isPublic ? 'PUBLIC' : undefined);
}

export function collectionEditBody(values) {
  const body = {};
  if (values.name !== undefined) {
    const name = String(values.name).trim();
    if (!name) {
      throw new CliError('Collection name cannot be empty.');
    }
    body.name = name;
  }
  if (values.description !== undefined) {
    body.description = values.description === '' ? null : values.description;
  }
  const visibility = editVisibility(values);
  if (visibility !== undefined) {
    body.visibility = visibility;
  }
  const style = normalizeEnum('--style', values.style, COLLECTION_STYLES);
  if (style !== undefined) {
    body.style = style;
  }
  if (values.coverUrl !== undefined) {
    body.coverUrl = values.coverUrl === '' ? null : values.coverUrl;
  }
  if (values.releaseDate !== undefined) {
    if (values.releaseDate === '') {
      body.releaseDate = null;
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.releaseDate)) {
      throw new CliError('Invalid --release-date. Expected YYYY-MM-DD.');
    } else {
      body.releaseDate = values.releaseDate;
    }
  }
  if (values.genres !== undefined) {
    const genres = String(values.genres)
      .split(',')
      .map((genre) => genre.trim())
      .filter(Boolean);
    if (genres.length > 5) {
      throw new CliError('Give at most 5 genres.');
    }
    body.genres = genres;
  }
  const collaborative = parseOnOff('--collaborative', values.collaborative);
  if (collaborative !== undefined) {
    body.collaborative = collaborative;
  }
  const featured = parseOnOff('--featured', values.featured);
  if (featured !== undefined) {
    body.isFeatured = featured;
  }
  if (Object.keys(body).length === 0) {
    throw new CliError(
      'Give at least one field to change.\nRun `tahti collections edit --help` for usage.',
    );
  }
  return body;
}

function formatCollectionSummary(collection) {
  return formatDetails([
    ['Name', collection.name],
    ['Slug', collection.slug],
    ['Type', collection.type],
    ['Style', collection.style],
    ['Visibility', collection.isPublic ? 'public' : 'private'],
    ['Collaborative', collection.collaborative ? 'yes' : 'no'],
    ['Genres', (collection.genres ?? []).join(', ')],
    [
      'Released',
      collection.releaseDate ? formatDate(collection.releaseDate) : null,
    ],
    ['Description', collection.description],
  ]);
}

export async function runCollectionsEdit(
  config,
  slug,
  values,
  { json = false } = {},
) {
  if (!slug) {
    throw new CliError(
      'Missing collection slug.\nRun `tahti collections edit --help` for usage.',
    );
  }
  const body = collectionEditBody(values);
  const updated = await apiSendJson(
    'PATCH',
    collectionPath(slug),
    body,
    config,
  );
  if (json) {
    return JSON.stringify(updated, null, 2);
  }
  return `Updated collection "${updated.name ?? slug}".\n\n${formatCollectionSummary(updated)}`;
}

export async function runCollectionsDelete(config, slug, { yes = false } = {}) {
  if (!slug) {
    throw new CliError(
      'Missing collection slug.\nRun `tahti collections delete --help` for usage.',
    );
  }
  const collection = await fetchCollection(config, slug);
  if (!yes) {
    const count = collection.items?.length ?? 0;
    throw new CliError(
      `This deletes "${collection.name}" and its ${count} item${count === 1 ? '' : 's'}. Add --yes to confirm.`,
    );
  }
  await apiSendNoContent('DELETE', collectionPath(slug), config);
  return `Deleted collection "${collection.name}".`;
}

function itemTitle(item) {
  return item.sound?.title ?? item.release?.title ?? 'removed item';
}

function formatItems(items) {
  return formatTable(
    ['#', 'TITLE', 'KIND'],
    items.map((item, index) => [
      index + 1,
      itemTitle(item),
      item.sound ? 'track' : item.release ? 'release' : 'removed',
    ]),
  );
}

export async function runCollectionsReorder(config, slug, from, to) {
  if (!slug || from === undefined || to === undefined) {
    throw new CliError(
      'Give a collection slug, the item number to move and its new position.\nRun `tahti collections reorder --help` for usage.',
    );
  }
  const fromIndex = parsePositiveInt('from position', from);
  const toIndex = parsePositiveInt('to position', to);
  const collection = await fetchCollection(config, slug);
  const items = collection.items ?? [];
  if (fromIndex > items.length || toIndex > items.length) {
    throw new CliError(
      `"${collection.name}" has ${items.length} item${items.length === 1 ? '' : 's'}; positions run 1-${items.length}.`,
    );
  }
  const reordered = [...items];
  const [moved] = reordered.splice(fromIndex - 1, 1);
  reordered.splice(toIndex - 1, 0, moved);
  const result = await apiSendJson(
    'PUT',
    `${collectionPath(slug)}/reorder`,
    { itemIds: reordered.map((item) => item.id) },
    config,
  );
  const nextItems = result?.items ?? reordered;
  return `Reordered "${collection.name}".\n\n${formatItems(nextItems)}`;
}

/** Adds one item at a time, so one bad id does not stop the rest. A 409
 * means the item is already there, which is the state the caller wanted. */
export async function runCollectionsAdd(
  config,
  slug,
  soundIds,
  { release, json = false } = {},
) {
  if (!slug) {
    throw new CliError(
      'Missing collection slug.\nRun `tahti collections add --help` for usage.',
    );
  }
  const targets = [
    ...soundIds.map((id) => ({ kind: 'track', id, body: { soundId: id } })),
    ...(release
      ? [{ kind: 'release', id: release, body: { releaseId: release } }]
      : []),
  ];
  if (targets.length === 0) {
    throw new CliError(
      'Give at least one sound id or --release <id>.\nRun `tahti collections add --help` for usage.',
    );
  }
  const results = [];
  for (const target of targets) {
    const result = { kind: target.kind, id: target.id, status: 'added' };
    try {
      await apiPost(itemsPath(slug), target.body, config);
    } catch (error) {
      if (!(error instanceof CliError)) {
        throw error;
      }
      if (/^Collection not found/.test(error.message)) {
        throw error;
      }
      if (/Already in this playlist/.test(error.message)) {
        result.status = 'already there';
      } else {
        result.status = 'failed';
        result.error = error.message;
      }
    }
    results.push(result);
  }
  const failed = results.some((result) => result.status === 'failed');
  const output = json
    ? JSON.stringify(results, null, 2)
    : formatTable(
        ['KIND', 'ID', 'RESULT'],
        results.map((result) => [
          result.kind,
          result.id,
          result.error ? `failed: ${result.error}` : result.status,
        ]),
      );
  return { output, exitCode: failed ? 1 : 0 };
}

export async function runCollectionsRemove(config, slug, position) {
  if (!slug || position === undefined) {
    throw new CliError(
      'Give a collection slug and an item number.\nRun `tahti collections remove --help` for usage.',
    );
  }
  const index = parsePositiveInt('item number', position);
  const collection = await fetchCollection(config, slug);
  const items = collection.items ?? [];
  const item = items[index - 1];
  if (!item) {
    throw new CliError(
      `"${collection.name}" has ${items.length} item${items.length === 1 ? '' : 's'}; there is no #${index}.`,
    );
  }
  await apiSendNoContent(
    'DELETE',
    `${itemsPath(slug)}/${encodeURIComponent(item.id)}`,
    config,
  );
  const title = item.sound?.title ?? item.release?.title ?? 'a removed item';
  return `Removed #${index} "${title}" from "${collection.name}".`;
}
