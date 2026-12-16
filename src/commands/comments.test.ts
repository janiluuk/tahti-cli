import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCallUrl, mockFetchJson, TEST_CONFIG } from '../test-helpers';
import {
  runCommentsAdd,
  runCommentsDelete,
  runCommentsInbox,
  runCommentsList,
} from './comments.js';

const COMMENT = {
  id: 'c1',
  body: 'Great track!',
  authorUsername: 'fan',
  authorDisplayName: 'Fan',
  authorAvatarUrl: null,
  createdAt: '2026-12-16T10:00:00.000Z',
  parentId: null,
  isQuestion: true,
};

describe('runCommentsList', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists comments publicly', async () => {
    const fetchMock = mockFetchJson({
      comments: [COMMENT],
      commentsEnabled: true,
    });
    const output = await runCommentsList(TEST_CONFIG, 'track', 's1');
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/comments/track/s1',
    );
    expect(output).toContain('Great track!');
    expect(output).toContain('@fan');
    expect(output).toContain('Q');
  });

  it('explains disabled comments and validates the target', async () => {
    mockFetchJson({ comments: [], commentsEnabled: false });
    expect(await runCommentsList(TEST_CONFIG, 'channel', 'aurora')).toBe(
      'Comments are turned off here.',
    );
    await expect(runCommentsList(TEST_CONFIG, 'playlist', 'x')).rejects.toThrow(
      'Give a target',
    );
  });
});

describe('runCommentsAdd', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts a reply marked as a question', async () => {
    const fetchMock = mockFetchJson(
      { ...COMMENT, id: 'c2', parentId: 'c1', isQuestion: false },
      201,
    );
    const output = await runCommentsAdd(
      TEST_CONFIG,
      'channel',
      'aurora',
      ['Nice', 'set'],
      { reply: 'c1', question: true },
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/comments/channel/aurora',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      body: 'Nice set',
      parentId: 'c1',
      isQuestion: true,
    });
    expect(output).toContain('c2');
    expect(output).toContain('reply to c1');
  });

  it('rejects empty and too-long comments', async () => {
    await expect(
      runCommentsAdd(TEST_CONFIG, 'track', 's1', []),
    ).rejects.toThrow('Write the comment first');
    await expect(
      runCommentsAdd(TEST_CONFIG, 'track', 's1', ['x'.repeat(2001)]),
    ).rejects.toThrow('too long');
  });
});

describe('runCommentsDelete', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deletes a comment', async () => {
    const fetchMock = mockFetchJson(undefined, 204);
    expect(await runCommentsDelete(TEST_CONFIG, 'c1')).toBe(
      'Deleted comment c1.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/comments/c1',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });
});

describe('runCommentsInbox', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the artist inbox with unread summary', async () => {
    const fetchMock = mockFetchJson({
      items: [
        {
          ...COMMENT,
          answered: false,
          unread: true,
          target: { kind: 'track', id: 's1', title: 'Night Drive' },
          replies: [],
        },
      ],
      unreadCount: 1,
      unansweredQuestionCount: 1,
    });
    const output = await runCommentsInbox(TEST_CONFIG, {
      filter: 'questions',
      limit: '10',
    });
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/comments/inbox?filter=questions&limit=10',
    );
    expect(output).toContain('Night Drive');
    expect(output).toContain('question');
    expect(output).toContain('1 unread');
  });

  it('marks the inbox seen with --seen', async () => {
    const fetchMock = mockFetchJson(undefined, 204);
    expect(await runCommentsInbox(TEST_CONFIG, { seen: true })).toBe(
      'Marked the comments inbox as seen.',
    );
    expect(fetchCallUrl(fetchMock.mock.calls[0])).toBe(
      'https://api.example.test/api/me/comments/inbox/seen',
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('validates filter and limit', async () => {
    await expect(
      runCommentsInbox(TEST_CONFIG, { filter: 'spam' }),
    ).rejects.toThrow('Invalid --filter');
    await expect(
      runCommentsInbox(TEST_CONFIG, { limit: '101' }),
    ).rejects.toThrow('Invalid --limit');
  });
});
