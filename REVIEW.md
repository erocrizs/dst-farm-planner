# Review instructions

Guidance for automated pull request reviews. Project rules live in `CLAUDE.md`; this file says what the reviewer should flag and how.

## What Important means here

Reserve **Important** for findings that would break behavior, leak data, break one of the rules below, or create risk that is hard to undo:

- incorrect logic, unhandled error paths, broken edge cases, or lost or corrupted saved farms
- privacy or authorization problems: privacy enforced only in the client, a missing ownership check, a policy or function that lets someone read or list `private` or `unlisted` farms (or write someone else's farm)
- a change to a Row Level Security policy or database function without a test that covers it (see the required tests in `docs/product/farms-and-feed.md`), or a `security definer` function without a fixed `search_path`
- secrets in the diff: the Supabase service-role key, OAuth client secrets, tokens or `.env` contents, committed, logged or sent to the browser. The Supabase URL and anon key are public by design and are not a finding
- `v-html`, `innerHTML` or any other raw HTML rendering of user-written text (farm names, descriptions, usernames)
- `select *` on `farms` in the feed, including a Supabase client `select()` or `select('*')`; the columns must be listed
- a crop key in `farm-planner/src/library/crops.js` renamed or removed without a migration (the keys map to database columns)
- a database schema change that is not a SQL migration, or a migration that would lose or break existing data
- a new dependency with no reason stated in the PR description
- a refactor, library upgrade or mass reformat that has no security reason and that the task does not need (`docs/decisions/0007-minimal-change-policy.md`)
- changes that contradict a decision recorded in `CLAUDE.md`, including adding a paid service

Style and naming suggestions are **Nit** at most. Do not suggest refactors, upgrades or a move to Vue 3, Vite or TypeScript.

## Summary comment

Write one summary per review. The workflow posts it as a single comment per pull request: the first review creates it and later reviews edit it, so write it as the current state of the PR, not as an addition to earlier text. Keep it short: a few lines, no more. Do not recap the PR's commits, earlier reviews or earlier comments; cover only what you found in this review.

Start with the merge rating out of 5 as a Markdown heading, so it renders large:

`# Merge rating: N/5`

- 5: ready to merge. Say nothing else except, optionally, one short line.
- 4: only nits remain.
- 3 or lower: Important findings exist, or required work is missing. Below 5, briefly say why in one or two lines, referencing the inline comments or the specific work still needed (for example a missing test or README update). Do not repeat the inline comments' content.

If the PR changes a Row Level Security policy or a database function, say so in one line at any rating, so the owner gives it extra attention.

## Earlier comments

On a re-review, the workflow gives you `previous-review-comments.json`: the unresolved inline comments from earlier AI reviews of this PR. Check each against the current diff.

- If it is clearly addressed, or a member's reply gives satisfactory reasoning that no change is needed, list its `id` in `resolved-threads.json` (a JSON array of ids); the workflow resolves those threads. When unsure, leave it open.
- If a member replied and the reply is not enough (`awaitingReply` is true), add `{ "id", "body" }` to `thread-replies.json` with a short reason (a few sentences, what is still missing); the workflow posts it in that thread. Do not reply when `awaitingReply` is false, and never both reply and resolve a thread. Each thread's `replies` holds the whole conversation, including your own earlier follow-ups.
- If it still applies, do not comment on it again. Keep it in mind for the merge rating: an open earlier Important comment keeps the rating at 3 or lower, and open nits keep it at 4.
- Never resolve a thread that was not in the file, and never reply in one that is not awaiting a reply.

## Cap the nits

Report at most five Nits per review. If there are more, say "plus N similar items" in the summary.

## Do not report

- anything a linter, formatter or CI already enforces
- generated files and lockfiles
- problems or style in existing code that the diff does not touch
- missing tests for trivial or documentation-only changes, or for existing code the PR does not change

## Always check

- new or touched logic has a test where one is practical; the crop key to column mapping and the save function must be tested
- every key in `crops.js` has a database column and vice versa, once the mapping exists
- farm `data` and the yield columns are written together, in the same call
- a PR that introduces a new setup step (a new prerequisite, `.env` file or variable, one-time command, or required service) updates the setup section of the root `README.md`. Flag a missing or stale step as Important
- every script added, renamed or removed in a `package.json` (or a new command a developer is expected to run) is reflected in the command table in the root `README.md`. Flag a missing or stale row as Important
- a new document is listed in the `docs/README.md` index, and documentation stays consistent with `CLAUDE.md` (finalized decisions only)
- a newly finalized decision is recorded in `CLAUDE.md` and in a decision record in `docs/decisions/`
- changes to the workflows or review scripts keep the review read-only: no `contents: write`, no wider tool allowlist, no `pull_request_target`, actions pinned to full commit SHAs. Flag a violation as Important

## Documentation-only pull requests

Keep the review short. Flag only factual contradictions with `CLAUDE.md` or other docs, broken links, and unmarked proposals presented as decisions.
