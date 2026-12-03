# 0008: Test runner: Vitest, standalone

- Status: Accepted (pending owner review in the P1-3 pull request)
- Date: 2026-12-03
- Deciders: owner

## Context

The app has no tests. New or touched logic will need them (for example the crop column mapping and the save function, see [0007](0007-minimal-change-policy.md)). The runner must test the plain JavaScript modules in `farm-planner/src/library/` without changing the Vue CLI 4 / webpack 4 build or upgrading any library, and must understand the aliases in `farm-planner/aliases.config.js`.

## Decision

Use **Vitest**, run standalone beside the Vue CLI build.

- One new direct dev dependency, pinned exactly: `vitest` 4.1.12.
- Config in `farm-planner/vitest.config.mjs`. It reuses the webpack aliases from `aliases.config.js`, so they are defined in one place.
- Tests live in `farm-planner/tests/unit/` as `*.spec.js`. They import `describe`, `it` and `expect` from `vitest` (no globals).
- `npm test` runs once (`vitest run`). The default environment is Node; no DOM library is installed and no time zone is set.

Version 4.1.12 was chosen over the newer 5.x line because 4.1 brings Vite as its own dependency (5.x declares it as a peer dependency, so it would be a second package to manage) and 4.1 accepts a wider range of Node versions.

## Alternatives considered

Both candidates were installed and run on Node 24 on Windows.

- **Vue CLI unit-jest plugin (`@vue/cli-plugin-unit-jest` 4.5):** fits the Vue CLI and brings `.vue` component testing for Vue 2.6. It works on Node 24, but it is tied to Jest 24 (end-of-life), adds about 340 packages including a native module with an install script (`deasync`), and does not read `aliases.config.js`: the `@src` alias failed until it was repeated in `moduleNameMapper`. Not chosen.
- **Vitest 5.x:** the current major line. See the version note above.
- **Node's built-in test runner:** no dependency, but it cannot resolve the aliases or the extensionless imports used in `src/library/` without custom loader code. Not tried.

## Consequences

- Tests run Vite's transforms, not the webpack and Babel pipeline. A passing test does not prove that the production build works; CI should also run the build.
- The tests need Node `^20.19.0 || >=22.12.0`. Choose the CI Node version (P1-5) with this in mind. Separately, the existing webpack 4 build needs `NODE_OPTIONS=--openssl-legacy-provider` on Node 17 and later.
- Testing `.vue` components is not set up. Vite's official Vue 2 plugin requires Vue 2.7, so component tests on Vue 2.6 would need a separate decision.
- The dependency tree includes platform-specific native packages (Rolldown, Lightning CSS), installed as optional dependencies.
- `farm-planner/package-lock.json` stays at lockfile version 1; the entries for Vitest were added with npm 6 so that existing entries are unchanged. The older entries point at `registry.npm.taobao.org`, whose certificate has expired, so a clean `npm ci` fails until those URLs are replaced. This predates this decision and needs its own fix before CI.
