// Helps the AI reviewer close or answer its own earlier inline comments.
//
//   node scripts/review-threads.mjs fetch <pr-number> <out-file>
//     Writes the unresolved review threads started by a bot (earlier AI review comments) to a
//     JSON file, so the reviewer can check whether each one has been addressed. Each thread
//     lists its replies in order: the reviewer's own follow-ups (same author as the thread
//     starter, "role": "reviewer") and those of the owner, members and collaborators
//     ("role": "member"). Other authors are left out. "awaitingReply" is true when the last
//     reply is from a member, that is, the reviewer has not answered it yet.
//
//   node scripts/review-threads.mjs resolve <pr-number> <ids-file>
//     Reads a JSON array of thread ids and resolves those threads. Only threads that are
//     bot-authored and still unresolved are touched; any other id in the file is ignored.
//
//   node scripts/review-threads.mjs reply <pr-number> <replies-file> [<ids-file>]
//     Reads a JSON array of { "id", "body" } and posts each body as a reply in that thread.
//     Only bot-authored, unresolved threads that are awaiting a reply are touched, at most one
//     reply each; anything else in the file is ignored. Threads replied to are also removed
//     from <ids-file> (the file given to "resolve"), so a thread is never both answered and
//     resolved in one run.
//
// Env: GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_GRAPHQL_URL (the last two are set in GitHub Actions)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { selectReplies, summarizeReplies, withoutIds } from './review-threads-core.mjs';

const [command, prNumber, file, idsFile] = process.argv.slice(2);
const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repository } = process.env;

if (
  !['fetch', 'resolve', 'reply'].includes(command) ||
  !prNumber ||
  !file ||
  !token ||
  !repository
) {
  console.error(
    'Usage: node scripts/review-threads.mjs <fetch|resolve|reply> <pr-number> <file> [<ids-file>]',
  );
  process.exit(1);
}

const [owner, name] = repository.split('/');
const graphqlUrl = process.env.GITHUB_GRAPHQL_URL ?? 'https://api.github.com/graphql';

async function graphql(query, variables) {
  const res = await fetch(graphqlUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors)
    throw new Error(`GraphQL request failed: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const THREADS_QUERY = `
  query ($owner: String!, $name: String!, $number: Int!, $after: String) {
    repository(owner: $owner, name: $name) {
      pullRequest(number: $number) {
        reviewThreads(first: 100, after: $after) {
          nodes {
            id
            isResolved
            isOutdated
            path
            line
            comments(first: 100) { nodes { body authorAssociation author { __typename login } } }
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }`;

async function unresolvedBotThreads() {
  const threads = [];
  let after = null;
  do {
    const data = await graphql(THREADS_QUERY, { owner, name, number: Number(prNumber), after });
    const page = data.repository.pullRequest.reviewThreads;
    for (const thread of page.nodes) {
      const first = thread.comments.nodes[0];
      if (thread.isResolved || first?.author?.__typename !== 'Bot') continue;
      const { replies, awaitingReply } = summarizeReplies(thread.comments.nodes);
      threads.push({
        id: thread.id,
        path: thread.path,
        line: thread.line,
        isOutdated: thread.isOutdated,
        comment: first.body.slice(0, 600),
        awaitingReply,
        replies,
      });
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return threads;
}

function readJsonArray(path, what) {
  const parsed = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(parsed)) throw new Error(`${path} must contain a JSON array of ${what}`);
  return parsed;
}

if (command === 'fetch') {
  const threads = await unresolvedBotThreads();
  writeFileSync(file, `${JSON.stringify(threads, null, 2)}\n`);
  console.log(`Found ${threads.length} unresolved bot review thread(s).`);
} else if (!existsSync(file)) {
  console.log(`No ${file}; nothing to ${command}.`);
} else if (command === 'resolve') {
  const requested = readJsonArray(file, 'thread ids');
  const allowed = new Set((await unresolvedBotThreads()).map((t) => t.id));
  const toResolve = requested.filter((id) => allowed.has(id));
  for (const threadId of toResolve) {
    await graphql(
      'mutation ($threadId: ID!) { resolveReviewThread(input: { threadId: $threadId }) { thread { isResolved } } }',
      { threadId },
    );
  }
  console.log(`Resolved ${toResolve.length} of ${requested.length} requested thread(s).`);
} else {
  const requested = readJsonArray(file, '{ id, body } objects');
  const awaiting = new Set(
    (await unresolvedBotThreads()).filter((t) => t.awaitingReply).map((t) => t.id),
  );
  const toReply = selectReplies(requested, awaiting);
  for (const { id, body } of toReply) {
    await graphql(
      'mutation ($threadId: ID!, $body: String!) { addPullRequestReviewThreadReply(input: { pullRequestReviewThreadId: $threadId, body: $body }) { comment { id } } }',
      { threadId: id, body },
    );
  }
  if (idsFile && existsSync(idsFile)) {
    const remaining = withoutIds(
      readJsonArray(idsFile, 'thread ids'),
      new Set(toReply.map((r) => r.id)),
    );
    writeFileSync(
      idsFile,
      `${JSON.stringify(remaining)}
`,
    );
  }
  console.log(`Replied in ${toReply.length} of ${requested.length} requested thread(s).`);
}
