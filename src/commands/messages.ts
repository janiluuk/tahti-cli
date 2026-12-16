// @ts-nocheck
import {
  apiGet,
  apiPost,
  buildQuery,
  CliError,
  parsePositiveInt,
} from '../api-client.js';
import { formatDate, formatTable, safeName } from '../format.js';

export const MAX_MESSAGE_LIMIT = 200;

const PREVIEW_LENGTH = 60;

function preview(text) {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > PREVIEW_LENGTH
    ? `${line.slice(0, PREVIEW_LENGTH - 1)}…`
    : line;
}

export function formatConversationsTable(conversations) {
  return formatTable(
    ['WITH', 'NAME', 'UNREAD', 'UPDATED', 'LAST MESSAGE'],
    conversations.map((conversation) => {
      const other = conversation.otherUser;
      const last = conversation.lastMessage;
      return [
        other.available === false
          ? `${other.username} (unavailable)`
          : other.username,
        safeName(other.displayName, other.username),
        conversation.unreadCount || '',
        formatDate(conversation.updatedAt),
        last ? `${last.senderUsername}: ${preview(last.body)}` : null,
      ];
    }),
  );
}

export async function runMessagesList(config, { json = false } = {}) {
  const conversations = await apiGet('/api/me/messages/conversations', config);
  if (json) {
    return JSON.stringify(conversations, null, 2);
  }
  if (conversations.length === 0) {
    return 'No conversations yet.';
  }
  const unread = conversations.reduce(
    (sum, conversation) => sum + (conversation.unreadCount ?? 0),
    0,
  );
  return `${formatConversationsTable(conversations)}\n\n${unread} unread.`;
}

function formatMessageTime(value) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toISOString().slice(0, 16).replace('T', ' ');
}

export function formatThread(detail) {
  const other = detail.otherUser;
  const otherName = other ? safeName(other.displayName, other.username) : null;
  const header = other
    ? `Conversation with @${other.username}${otherName && otherName !== other.username ? ` (${otherName})` : ''}`
    : `Conversation ${detail.id}`;
  if (other?.available === false) {
    return `${header} — this account is unavailable; you cannot reply.`;
  }
  const lines = (detail.messages ?? []).map((message) => {
    const who = message.isMine ? 'you' : message.senderUsername;
    return `[${formatMessageTime(message.createdAt)}] ${who}: ${message.body}`;
  });
  const more = detail.hasMore
    ? '\n\nOlder messages available; use --before with the oldest message id.'
    : '';
  return lines.length > 0
    ? `${header}\n\n${lines.join('\n')}${more}`
    : `${header}\n\nNo messages yet.`;
}

export async function runMessagesShow(
  config,
  id,
  { before, limit, json = false } = {},
) {
  if (!id) {
    throw new CliError(
      'Missing conversation id.\nRun `tahti messages show --help` for usage.',
    );
  }
  const query = buildQuery({
    before,
    limit: parsePositiveInt('--limit', limit, MAX_MESSAGE_LIMIT),
  });
  const detail = await apiGet(
    `/api/me/messages/conversations/${encodeURIComponent(id)}${query}`,
    config,
  );
  if (json) {
    return JSON.stringify(detail, null, 2);
  }
  return formatThread(detail);
}

export async function runMessagesSend(config, username, words) {
  const handle = username?.trim().replace(/^@/, '');
  const body = words.join(' ').trim();
  if (!handle || !body) {
    throw new CliError(
      'Give a username and a message.\nRun `tahti messages send --help` for usage.',
    );
  }
  const { conversationId } = await apiPost(
    '/api/me/messages/conversations',
    { username: handle },
    config,
  );
  await apiPost(
    `/api/me/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
    { body },
    config,
  );
  return `Sent to @${handle}.`;
}
