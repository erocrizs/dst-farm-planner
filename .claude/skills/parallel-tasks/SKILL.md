---
name: parallel-tasks
description: Work on several ready Vikunja tasks at once, one subagent per task in its own git worktree, each ending in a pull request. Use when the owner asks to work on the next ready tasks, or on several named tasks, in parallel.
---

# Parallel tasks

Conventions live in `docs/standards/parallel-agents.md`. Read it before starting; do not duplicate it here.

## Steps

1. **Find ready tasks.** List open tasks in the DST Farm Planner Vikunja project. For each candidate, read its dependency links with `get_task` (resolve the project and task ids by name; never guess ids). Check readiness as the doc describes.
2. **Pick the base branch** using the doc's rule.
3. **Propose a batch.** Pick ready tasks that do not touch the same files or shared state (see the doc). Show the owner the base branch and the batch, with a one-line reason and the files owned per task, and wait for confirmation. If the owner already named the tasks, confirm only if they conflict, are not ready, or the base branch is unclear.
4. **Get authorization.** Ask whether the subagents may commit, push and open PRs, unless the owner has already said so for this batch. Without a yes, they edit files and report only.
5. **Start one subagent per task**, in parallel, each with `isolation: "worktree"` and run in the background. Each brief contains:
   - the task reference (such as `P1-2`) and the Vikunja task id you resolved, with an instruction to fetch the task and follow its scope, acceptance criteria and out-of-scope sections;
   - `git fetch origin` and a new branch `p<phase>-<nn>-short-slug` from `origin/<base>`;
   - read `CLAUDE.md`, `docs/README.md`, `docs/plans/roadmap.md`, `docs/standards/parallel-agents.md` and, if it exists, `REVIEW.md`;
   - the files the task owns, the other tasks in the batch, and the shared files to keep edits small in;
   - the authorization from step 4, and the commit, PR and reporting rules from the doc;
   - report back (PR link, files changed, verification, deviations, open questions) instead of guessing when a decision is the owner's.
6. **Collect the reports.** Summarize each PR link, deviations and open questions for the owner. Do not merge anything.
7. **Follow up when asked.** Resolve conflicts on the PR merged second, mark tasks done after merge as the doc describes, and clean up worktrees using the doc's cleanup section.

Do not commit or push yourself beyond what the owner authorized for this batch.
