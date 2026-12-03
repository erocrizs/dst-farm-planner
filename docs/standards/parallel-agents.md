# Running tasks in parallel

Status: **adopted.**

Several Vikunja tasks can be worked on at the same time: one subagent per task, each in its own git worktree, on its own branch, ending in its own pull request. The project skill `.claude/skills/parallel-tasks/SKILL.md` runs this routine; this page holds the conventions it follows. Task status lives only in the **DST Farm Planner** Vikunja project, so this page does not track it.

## Choosing a batch

- Tasks are named by their plan reference at the start of the title (such as `P1-2`; see the [roadmap](../plans/roadmap.md)). A plan reference is not a Vikunja id: resolve the project and task ids by name each session, and never guess them.
- A task is ready when it is open and every task that blocks it is done. Check the dependency links and the "Blocked by" line in Vikunja, and the dependencies and owner-only prerequisites in the roadmap. Do not infer them from titles.
- Owner tasks (`O-` references) are the owner's to do. A task waiting on one is not ready.
- Pick tasks that touch disjoint files and shared state. In particular, keep these apart: Supabase migrations, Row Level Security policies and database functions; changes to a shared database or hosted service; dependency changes; and edits to the same component or configuration file. If two tasks must be ordered, propose a dependency link to the owner.
- Tasks that each add a decision record can claim the same number. Assign the numbers in the briefs.
- The owner confirms the batch before anything starts.

## Base branch

New branches start from, and pull requests target, the branch that holds the current docs. Work it out for each batch after `git fetch --prune origin`:

- If `origin/main` has `docs/README.md` and no integration branch holds newer docs, the base is `main`.
- Otherwise it is the integration branch that holds them (`ai` when this page was written).
- If both look current, ask the owner.

## One task, one subagent, one worktree, one branch, one PR

- Each subagent works in its own worktree, on a new branch: `git fetch origin`, then `git switch -c <branch> origin/<base>`. A new worktree may start from a different or older commit, so do this before reading anything.
- Branch names: `p<phase>-<nn>-short-slug`, lowercase and hyphenated, with a two-digit task number (`P1-2` becomes `p1-02-eslint`).
- Each task is told which files it owns and stays inside them. A needed change elsewhere is reported, not made.
- All worktrees share one git stash stack. Do not use bare `git stash` or `git stash pop`; set work aside with a temporary commit.

## Commits and pull requests

- Commit in small, non-breaking steps. Messages are imperative and end with the Co-Authored-By line given in the session.
- The app lives in `farm-planner/` and uses npm. Before pushing, run the checks the task lists, plus any lint, test and build scripts in `farm-planner/package.json`. If a check cannot run or already fails on the base branch, say so in the PR.
- The PR title starts with the plan reference. The body links the Vikunja task, then has a summary, a verification section, deviations from the task and open questions for the owner, and ends with the generated-with line given in the session.
- The task link is `<Vikunja web address>/tasks/<task id>`. Take the address from the session (the brief or the Vikunja tool responses). Do not write the server's address into committed files.
- Never put secrets, email addresses or local machine paths in commits or PR text.
- Agents commit, push and open a PR only when the owner has authorized it for that batch. They never merge, force-push, push directly to the base branch or `main`, or change repository settings. When a decision belongs to the owner, they say so in their report instead of guessing.

## Rules every task follows

- The rules in `CLAUDE.md` apply, including minimal code changes, the security rules, and recording finalized decisions.
- A change to setup steps or scripts updates the setup section and command table in the root `README.md`. If another task in the batch owns that file, put the needed lines in the PR description instead.
- A new document is added to the index in `docs/README.md`.
- A new dependency is justified in the PR description.

## Shared files that conflict

`farm-planner/package.json`, its lockfile, the docs indexes and the root README are edited by many tasks. Keep edits there small and localized. When two PRs conflict, merge `origin/<base>` into the PR merged second:

- Lockfile: do not merge it by hand. Resolve `package.json` first, take the base branch's `farm-planner/package-lock.json`, then run `npm install` in `farm-planner/` so this branch's dependencies are added back. Check the diff: a different npm version can rewrite the whole file (watch `lockfileVersion`), and that needs to be called out in the PR.
- Docs indexes and README tables: keep both sides' entries. Do not reformat the rest of the file.

## Vikunja

Known limits of this project's Vikunja setup:

- The bulk-create endpoint returns 404 on this server. Create tasks one at a time.
- The API token lacks the kanban bucket scopes (see the owner-only prerequisites in the [roadmap](../plans/roadmap.md)). Do not rely on moving tasks between columns; if the owner has since widened the scopes, update this section.

Subagents read tasks but do not change them. After a PR is merged and the task's acceptance criteria are met, the orchestrating session marks the task done with `update_task` (`done: true`) when the owner asks it to follow up.

## Cleanup

After the PRs are merged (or when the owner asks), remove the batch's worktrees and their placeholder branches. Leave worktrees you did not create, and any that are locked by a running agent. On Windows, deep paths inside `node_modules` can make `git worktree remove` fail with "Filename too long"; delete the folder with Node instead (`fs.rmSync(path, { recursive: true, force: true })`), then run `git worktree prune`. Keep the PR branches until the PRs are merged.
