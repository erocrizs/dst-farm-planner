# DST Farm Planner

A browser-based farm planner for *Don't Starve Together* (Vue 2, Vue CLI 4, plain JavaScript). Farms are saved in the browser's `localStorage`.

## Prerequisites

- Git
- Node.js with npm. The commands below were verified with Node 24.20.0 and npm 11.19.0. Lint and tests need Node `^20.19.0`, `^22.13.0` or `>=24`; CI uses Node 24.
- **Node 17 or newer needs `--openssl-legacy-provider`** to serve or build: webpack 4 otherwise fails with `ERR_OSSL_EVP_UNSUPPORTED`. The commands below already pass it.

## Setup

The app lives in `farm-planner/`. Run all commands from there.

```
cd farm-planner
npm ci
npm run serve --node-options=--openssl-legacy-provider
```

Then open the local address that `serve` prints (by default `http://localhost:8080/`).

`npm ci` may warn that the lockfile is old: `farm-planner/package-lock.json` is deliberately kept at lockfile version 1. `npm install` on npm 7 or later rewrites it in the newer format, so use `npm ci` unless you are changing dependencies.

## Commands

| Task | Command (in `farm-planner/`) |
|---|---|
| Install dependencies | `npm ci` |
| Run the development server | `npm run serve --node-options=--openssl-legacy-provider` |
| Lint JS and Vue files (does not modify files) | `npm run lint` |
| Run the unit tests once | `npm test` |
| Build for production (output in `farm-planner/dist/`) | `npm run build --node-options=--openssl-legacy-provider` |

`--node-options` is an npm option that sets `NODE_OPTIONS` for the script, so the same command works in bash, PowerShell and cmd.

CI (`.github/workflows/ci.yml`) runs install, lint, test and build on pull requests into `ai` and `main`, and on pushes to those branches.

The production build expects to be served under `/dst-farm-planner/` (`publicPath` in `farm-planner/vue.config.js`).

## Documentation

- [docs/](docs/README.md): index of all documentation
- [Roadmap](docs/plans/roadmap.md): planned work
- [Farms and feed spec](docs/product/farms-and-feed.md): product and data spec
- [Decision records](docs/decisions/README.md)
- [CLAUDE.md](CLAUDE.md): rules for AI agents
