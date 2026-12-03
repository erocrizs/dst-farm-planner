// Tests for review-threads-core.mjs. Uses only Node built-ins:
//   node --test scripts/review-threads-core.test.mjs
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_REPLY_LENGTH,
  roleOf,
  selectReplies,
  summarizeReplies,
  withoutIds,
} from './review-threads-core.mjs';

const bot = { __typename: 'Bot', login: 'github-actions' };
const owner = { __typename: 'User', login: 'owner' };
const stranger = { __typename: 'User', login: 'someone' };

const comment = (author, body, authorAssociation = 'NONE') => ({ author, body, authorAssociation });
const starter = comment(bot, 'Important: x');

describe('roleOf', () => {
  it('labels the thread starter author as reviewer', () => {
    assert.equal(roleOf(comment(bot, 'follow-up'), starter), 'reviewer');
  });

  it('labels owners, members and collaborators as member', () => {
    for (const association of ['OWNER', 'MEMBER', 'COLLABORATOR']) {
      assert.equal(roleOf(comment(owner, 'hi', association), starter), 'member');
    }
  });

  it('ignores other users, other bots and deleted authors', () => {
    assert.equal(roleOf(comment(stranger, 'hi', 'NONE'), starter), null);
    assert.equal(roleOf(comment({ __typename: 'Bot', login: 'dependabot' }, 'hi'), starter), null);
    assert.equal(roleOf(comment(null, 'hi'), starter), null);
  });
});

describe('summarizeReplies', () => {
  it('has no replies and is not awaiting for a lone comment', () => {
    assert.deepEqual(summarizeReplies([starter]), { replies: [], awaitingReply: false });
  });

  it('awaits an answer when a member spoke last', () => {
    const { replies, awaitingReply } = summarizeReplies([
      starter,
      comment(owner, 'intended', 'OWNER'),
    ]);
    assert.equal(awaitingReply, true);
    assert.deepEqual(replies, [{ role: 'member', author: 'owner', body: 'intended' }]);
  });

  it('does not await once the reviewer answered, and keeps the conversation in order', () => {
    const { replies, awaitingReply } = summarizeReplies([
      starter,
      comment(owner, 'intended', 'OWNER'),
      comment(bot, 'not enough: why?'),
    ]);
    assert.equal(awaitingReply, false);
    assert.deepEqual(
      replies.map((r) => r.role),
      ['member', 'reviewer'],
    );
  });

  it('is not made to await by a stranger posting last', () => {
    const { awaitingReply } = summarizeReplies([
      starter,
      comment(owner, 'intended', 'OWNER'),
      comment(bot, 'why?'),
      comment(stranger, 'drive-by'),
    ]);
    assert.equal(awaitingReply, false);
  });

  it('truncates long replies', () => {
    const { replies } = summarizeReplies([starter, comment(owner, 'a'.repeat(5000), 'OWNER')]);
    assert.equal(replies[0].body.length, 1000);
  });
});

describe('selectReplies', () => {
  const awaiting = new Set(['t1', 't2']);

  it('keeps only awaiting threads, once each, with non-empty string bodies', () => {
    const requested = [
      { id: 't1', body: ' first ' },
      { id: 't1', body: 'duplicate' },
      { id: 't2', body: '   ' },
      { id: 't3', body: 'not awaiting' },
      { id: 't2', body: 42 },
    ];
    assert.deepEqual(selectReplies(requested, awaiting), [{ id: 't1', body: 'first' }]);
  });

  it('caps the reply length', () => {
    const [reply] = selectReplies([{ id: 't1', body: 'a'.repeat(9999) }], awaiting);
    assert.equal(reply.body.length, MAX_REPLY_LENGTH);
  });

  it('skips entries that are not objects', () => {
    assert.deepEqual(selectReplies([null, 'x', 7, undefined, { id: 't1', body: 'ok' }], awaiting), [
      { id: 't1', body: 'ok' },
    ]);
  });
});

describe('withoutIds', () => {
  it('drops the answered threads and keeps the rest in order', () => {
    assert.deepEqual(withoutIds(['a', 'b', 'c'], new Set(['b'])), ['a', 'c']);
    assert.deepEqual(withoutIds(['a'], new Set()), ['a']);
  });
});
