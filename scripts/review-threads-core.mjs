// Pure helpers for scripts/review-threads.mjs, kept free of network calls so they can be tested.

export const TRUSTED_ASSOCIATIONS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
export const MAX_REPLY_LENGTH = 1500;

// The reviewer's own follow-ups share the author of the comment that started the thread;
// other bots and non-members are ignored (their text is untrusted input).
export function roleOf(comment, starter) {
  if (comment.author?.login === starter.author.login) return 'reviewer';
  if (comment.author?.__typename === 'User' && TRUSTED_ASSOCIATIONS.has(comment.authorAssociation))
    return 'member';
  return null;
}

// The conversation after the thread starter, in order, and whether a member spoke last.
export function summarizeReplies(comments) {
  const [starter, ...rest] = comments;
  const replies = rest
    .map((c) => ({ role: roleOf(c, starter), author: c.author?.login, body: c.body }))
    .filter((r) => r.role)
    .map((r) => ({ ...r, body: r.body.slice(0, 1000) }));
  return { replies, awaitingReply: replies.at(-1)?.role === 'member' };
}

// The replies to post: only for awaiting threads, once each, with a non-empty capped body.
export function selectReplies(requested, awaitingIds) {
  const seen = new Set();
  const selected = [];
  for (const entry of requested) {
    if (entry === null || typeof entry !== 'object') continue;
    const { id, body } = entry;
    if (!awaitingIds.has(id) || seen.has(id) || typeof body !== 'string' || !body.trim()) continue;
    seen.add(id);
    selected.push({ id, body: body.trim().slice(0, MAX_REPLY_LENGTH) });
  }
  return selected;
}

// The thread ids that remain after removing those already answered in this run.
export function withoutIds(ids, removed) {
  return ids.filter((id) => !removed.has(id));
}
