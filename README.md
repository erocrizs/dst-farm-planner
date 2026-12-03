# DST Farm Planner

A browser-based farm planner for *Don't Starve Together* (Vue 2, Vue CLI 4, plain JavaScript). Farms are saved in the browser's `localStorage`.

## Prerequisites

- Git
- Node.js with npm. The commands below were verified with Node 24.20.0 and npm 11.19.0.
- **Node 17 or newer needs `--openssl-legacy-provider`** to serve or build: webpack 4 otherwise fails with `ERR_OSSL_EVP_UNSUPPORTED`. The commands below already pass it.

## Setup

The app lives in `farm-planner/`. Run all commands from there.

```
cd farm-planner
npm ci --registry=https://registry.npmmirror.com --replace-registry-host=registry.npm.taobao.org
npm run serve --node-options=--openssl-legacy-provider
```

Then open the local address that `serve` prints (by default `http://localhost:8080/`).

Why the long install command: most download URLs in `farm-planner/package-lock.json` point to `registry.npm.taobao.org`, whose TLS certificate has expired, so a plain `npm install` or `npm ci` fails with `CERT_HAS_EXPIRED` unless the packages are already cached. The options above fetch those packages from its successor, `registry.npmmirror.com` (a third-party mirror); npm still checks them against the lockfile's integrity hashes. Do not turn off TLS verification instead.

## Commands

| Task | Command (in `farm-planner/`) |
|---|---|
| Install dependencies | `npm ci --registry=https://registry.npmmirror.com --replace-registry-host=registry.npm.taobao.org` |
| Run the development server | `npm run serve --node-options=--openssl-legacy-provider` |
| Build for production (output in `farm-planner/dist/`) | `npm run build --node-options=--openssl-legacy-provider` |

`--node-options` is an npm option that sets `NODE_OPTIONS` for the script, so the same command works in bash, PowerShell and cmd.

The production build expects to be served under `/dst-farm-planner/` (`publicPath` in `farm-planner/vue.config.js`).

## Documentation

- [docs/](docs/README.md): index of all documentation
- [Roadmap](docs/plans/roadmap.md): planned work
- [Farms and feed spec](docs/product/farms-and-feed.md): product and data spec
- [Decision records](docs/decisions/README.md)
- [CLAUDE.md](CLAUDE.md): rules for AI agents
