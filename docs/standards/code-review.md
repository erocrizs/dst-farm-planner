# Automated pull request review

Status: adopted ([ADR 0006](../decisions/0006-pr-review-private-repo.md)). **Not active until the owner prerequisite O-1 is done** (repository private, `CLAUDE_CODE_OAUTH_TOKEN` secret added). While the repository is public both workflows skip their job.

Every pull request gets one automatic AI review when it is opened. After that, a review happens only when someone with write access asks for it by commenting `@claude` on the pull request.

## How it works

| Event | What happens | Workflow |
|---|---|---|
| PR opened, or a draft marked ready for review | One automatic review: inline comments on real issues plus a short summary led by a merge rating out of 5 | `.github/workflows/claude-review.yml` |
| Push to an open PR | Nothing | none (deliberate) |
| `@claude review` (or any `@claude` request) commented on a PR | One response, acknowledged with an eyes reaction on the comment, plus a rocket reaction when done (a failed run has only the eyes) | `.github/workflows/claude.yml` |

- Review rules live in [`REVIEW.md`](../../REVIEW.md) and `CLAUDE.md`. Edit these to tune the reviewer; no workflow change is needed.
- The summary is a single comment per PR. Claude writes it to `review-summary.md`, and `scripts/post-review-summary.mjs` creates the comment on the first review and edits it on later ones, finding it by a hidden marker.
- On a re-review, `scripts/review-threads.mjs` lists the unresolved bot-authored review threads in `previous-review-comments.json`. Claude lists the addressed ones in `resolved-threads.json` and answers insufficient replies through `thread-replies.json`. The script, not Claude, posts and resolves, and it touches only threads that are bot-authored and still unresolved (and, for replies, awaiting an answer).
- Findings are comments, not approvals. They never block a merge.

## Which branch the files come from

PRs currently target the `ai` branch, and the default branch is `main`.

| Trigger | Workflow file read from | Scripts, `REVIEW.md` and `CLAUDE.md` read from |
|---|---|---|
| Automatic review | The PR (merged with its base) | The PR (merged with its base) |
| `@claude` in a top-level PR comment (`issue_comment`) | **`main` only** | The PR's base branch |
| `@claude` in an inline review comment (`pull_request_review_comment`) | The PR (merged with its base) | The PR's base branch |

- Top-level `@claude` comments do nothing until `claude.yml` is on `main`. Later changes to it take effect for those comments only once they reach `main`.
- For `@claude` on a PR that targets `main`, `main` also needs `scripts/`, `REVIEW.md` and `CLAUDE.md`.

## Who can trigger it, and what it can do

- The automatic review skips drafts and fork PRs.
- `@claude` requires the commenter to be the owner, a member or a collaborator **and** to have write access, and it refuses fork PRs. It does answer on a draft, because the request is explicit.
- Both jobs run only while the repository is private.
- Workflows use the built-in `GITHUB_TOKEN` with `contents: read`, so Claude cannot push commits. `pull-requests: write` (plus `issues: write` on demand) is for comments and reactions. Comments appear from `github-actions[bot]`.
- Claude's tool allowlist is read-only apart from `Edit(review-summary.md)`, `Edit(resolved-threads.json)` and `Edit(thread-replies.json)` (Edit rules also govern the Write tool).
- PR titles, bodies, comments and code are untrusted input and could contain prompt injection. Keep the allowlists tight; do not add write tools or `pull_request_target` triggers.
- Third-party actions are pinned to full commit SHAs (`actions/checkout` v6, `anthropics/claude-code-action` v1). Update them deliberately.

## Cost controls

- Model `claude-sonnet-5-5`, `--max-turns 15`, `timeout-minutes: 15`.
- One automatic run per PR; no run per push.
- Authentication is the owner's Claude subscription token, so reviews draw on the subscription usage allowance, which is shared with interactive use. There is no separate spend limit.
- Runs on a private repository also use GitHub Actions minutes.
- If the repository becomes public or gains collaborators, switch to a workspace-scoped API key with a spend limit ([ADR 0006](../decisions/0006-pr-review-private-repo.md)): create the key, store it as `ANTHROPIC_API_KEY`, replace the `claude_code_oauth_token` input with `anthropic_api_key` in both workflows, revoke the token, and revisit the private-repository condition in both workflows.

## Setup (owner, one time)

1. Make the repository private (GitHub: Settings, Danger Zone) and check the Actions minutes allowance for the plan.
2. On a machine signed in to the Claude account, run `claude setup-token`.
3. In GitHub, add the printed value as the Actions repository secret `CLAUDE_CODE_OAUTH_TOKEN`. It grants access to the whole account: never commit or print it, and revoke it first if it may have leaked.
4. Merge the pull request that adds the workflows, and get them onto `main` for `@claude` comments (see above).

## Using it

- Automatic review: open a non-draft PR and wait a few minutes.
- Another review: comment `@claude review` on the PR.
- A question: comment `@claude` followed by the request.

## Testing the scripts

The helper scripts need only Node (no install). Their pure logic is tested with the built-in test runner, from the repository root:

```
node --test scripts/review-threads-core.test.mjs
```

## Troubleshooting

- No review on a new PR: check the Actions tab. A skipped job means the repository is public, or the PR is a draft or from a fork. Otherwise confirm the secret exists.
- To re-trigger the automatic review, convert the PR to draft and back to ready (`gh pr ready <n> --undo`, then `gh pr ready <n>`).
- `@claude` does nothing: confirm `claude.yml` is on `main`, the comment is on a pull request, and it contains `@claude`.
- `@claude` fails in the first step: the commenter lacks write access, or the PR is from a fork.
- A step fails with "Cannot find module": the branch the files come from (see above) does not have `scripts/` yet.
- Authentication errors: the token may have expired or been revoked, or the usage allowance may be exhausted.
- A failed run with no visible reason: the action hides Claude's output by default. `show_full_output: true` shows it, but prints tool results into the logs, so remove it afterwards.
