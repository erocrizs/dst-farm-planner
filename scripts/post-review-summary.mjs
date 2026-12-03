// Posts the review summary as ONE comment per pull request: creates it the first time,
// edits it on later reviews. The comment is found by a hidden marker, so other bot
// comments (for example answers to questions) are never overwritten.
//
// Usage: node scripts/post-review-summary.mjs <pr-number> <summary-file>
// Env: GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_API_URL (the last two are set in GitHub Actions)
import { existsSync, readFileSync } from 'node:fs';

const MARKER = '<!-- dst-farm-planner-review-summary -->';
const [prNumber, file] = process.argv.slice(2);
const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo } = process.env;

if (!prNumber || !file || !token || !repo) {
  console.error('Usage: node scripts/post-review-summary.mjs <pr-number> <summary-file>');
  process.exit(1);
}
if (!existsSync(file)) {
  console.log(`No ${file}; nothing to post.`);
  process.exit(0);
}

const summary = readFileSync(file, 'utf8').trim();
if (!summary) {
  console.log(`${file} is empty; nothing to post.`);
  process.exit(0);
}
const body = `${MARKER}\n${summary}\n`;

const api = `${process.env.GITHUB_API_URL ?? 'https://api.github.com'}/repos/${repo}`;
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};

async function request(method, url, payload) {
  const res = await fetch(url, {
    method,
    headers,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${url} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function findExisting() {
  for (let page = 1; ; page++) {
    const comments = await request(
      'GET',
      `${api}/issues/${prNumber}/comments?per_page=100&page=${page}`,
    );
    const match = comments.find((c) => c.user?.type === 'Bot' && c.body?.startsWith(MARKER));
    if (match) return match;
    if (comments.length < 100) return undefined;
  }
}

const existing = await findExisting();
if (existing) {
  await request('PATCH', `${api}/issues/comments/${existing.id}`, { body });
  console.log(`Updated review summary comment ${existing.id}.`);
} else {
  const created = await request('POST', `${api}/issues/${prNumber}/comments`, { body });
  console.log(`Created review summary comment ${created.id}.`);
}
