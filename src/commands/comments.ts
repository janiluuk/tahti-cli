// @ts-nocheck
import {
  apiGet,
  apiPost,
  apiSendNoContent,
  buildQuery,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatTable } from '../format.js';

const TARGETS = ['track', 'channel', 'event'];
const INBOX_FILTERS = ['all', 'questions', 'unanswered'];

function parseTarget(kind, id) {
  if (!TARGETS.includes(kind)) {
    throw new CliError(
      'Give a target: track, channel or event.\nRun `tahti comments --help` for usage.',
    );
  }
  const targetId = id?.trim();
  if (!targetId) {
    throw new CliError(
      'Missing target id or channel slug.\nRun `tahti comments --help` for usage.',
    );
  }
  return { kind, id: targetId };
}

function commentsPath({ kind, id }) {
  return `/api/comments/${kind}/${encodeURIComponent(id)}`;
}

export async function runCommentsList(config, kind, id, { json = false } = {}) {
  const target = parseTarget(kind, id);
  const result = await apiGet(commentsPath(target), config, { auth: false });
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  if (!result.commentsEnabled) {
    return 'Comments are turned off here.';
  }
  if (!result.comments || result.comments.length === 0) {
    return 'No comments yet.';
  }
  return formatTable(
    ['ID', 'DATE', 'AUTHOR', 'REPLY TO', '?', 'COMMENT'],
    result.comments.map((comment) => [
      comment.id,
      comment.createdAt ? String(comment.createdAt).slice(0, 10) : '-',
      `@${comment.authorUsername}`,
      comment.parentId ?? '-',
      comment.isQuestion ? 'Q' : '',
      comment.body,
    ]),
  );
}

export async function runCommentsAdd(
  config,
  kind,
  id,
  messageParts,
  { reply, question = false, json = false } = {},
) {
  const target = parseTarget(kind, id);
  const body = Array.isArray(messageParts)
    ? messageParts.join(' ').trim()
    : String(messageParts ?? '').trim();
  if (!body) {
    throw new CliError(
      'Write the comment first.\nRun `tahti comments add --help` for usage.',
    );
  }
  if (body.length > 2000) {
    throw new CliError('Comment is too long (max 2000 characters).');
  }
  const payload = { body };
  if (reply) {
    payload.parentId = reply;
  }
  if (question) {
    payload.isQuestion = true;
  }
  const created = await apiPost(commentsPath(target), payload, config);
  if (json) {
    return JSON.stringify(created, null, 2);
  }
  return `Posted comment ${created.id}${created.parentId ? ` (reply to ${created.parentId})` : ''}.`;
}

export async function runCommentsDelete(config, commentId) {
  if (!commentId) {
    throw new CliError(
      'Missing comment id.\nRun `tahti comments delete --help` for usage.',
    );
  }
  await apiSendNoContent(
    'DELETE',
    `/api/comments/${encodeURIComponent(commentId)}`,
    config,
  );
  return `Deleted comment ${commentId}.`;
}

export async function runCommentsInbox(
  config,
  { filter, limit, seen = false, json = false } = {},
) {
  if (seen) {
    await apiSendNoContent('POST', '/api/me/comments/inbox/seen', config);
    return 'Marked the comments inbox as seen.';
  }
  const chosenFilter = filter ? String(filter).trim().toLowerCase() : 'all';
  if (!INBOX_FILTERS.includes(chosenFilter)) {
    throw new CliError(
      'Invalid --filter. Expected all, questions or unanswered.',
    );
  }
  const count = parsePositiveInt('--limit', limit, 100) ?? 50;
  const result = await apiGet(
    `/api/me/comments/inbox${buildQuery({ filter: chosenFilter, limit: count })}`,
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const items = result.items ?? [];
  const summary = `${result.unreadCount ?? 0} unread, ${result.unansweredQuestionCount ?? 0} unanswered questions.`;
  if (items.length === 0) {
    return `No comments in the inbox. ${summary}`;
  }
  const table = formatTable(
    ['ID', 'DATE', 'FROM', 'TARGET', 'STATUS', 'COMMENT'],
    items.map((item) => [
      item.id,
      item.createdAt ? String(item.createdAt).slice(0, 10) : '-',
      `@${item.authorUsername}`,
      `${item.target?.kind ?? ''}:${item.target?.title ?? item.target?.id ?? ''}`,
      `${item.unread ? '*' : ''}${item.isQuestion ? (item.answered ? 'answered' : 'question') : ''}${item.replies?.length ? ` (${item.replies.length} replies)` : ''}`,
      item.body,
    ]),
  );
  return `${table}\n\n${summary}`;
}
