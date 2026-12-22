---
name: tech-stack
description: >-
  Default FMC stack for geo-heavy React apps: Bun, Vite, React 19, TanStack, maps, tsconfig,
  browserslist, Knip, Claude Code MCP. Use when scaffolding an app, choosing libraries or making
  stack decisions.
user-invocable: true
---

# FMC tech stack

The default stack for geo-heavy React SPAs at FixMyBerlin / FMC. Use it for stack decisions when you create or change an app; library details live in the specialized skills.

Install a missing sibling skill with `bunx skills add FixMyBerlin/fixmyskills --skill <name> -g -a claude-code -y`.

For library docs, load only the entry of [references/llm-resources.md](references/llm-resources.md) that the task touches.

## Specialized skills

- **Maps (react-map-gl):** `react-map-gl`
- **Rust/WASM geo:** `rust-wasm-geo`
- **React TS patterns, useEffect discipline:** `react-dev`
- **TanStack Router (search, loaders, Query):** `tanstack-router-conventions` (refs: `params-search-ui-routes.md`, `router-search-serialization.md` for pretty URLs, `router-and-query.md`, `devtools.md`)
- **TanStack Start (boundaries, SSR, server):** `tanstack-start-conventions` (ref: `app-structure.md` for folder layout)
- **URL state with TanStack Router:** `tanstack-router-conventions` → `params-search-ui-routes.md`
- **URL state in a Vite app without Router:** `nuqs`
- **Client global state:** `zustand-state-management`
- **Prisma schema naming, migrations:** `prisma`
- **E2E / Playwright:** `playwright-skill`

## Runtime and build

- **Runtime and package manager:** [Bun](https://bun.sh) ≥ 1.3.14, one exact version pinned in `.bun-version`, with the global store, `bun --bun` for Vite, and `.nvmrc` for Prisma and Playwright. Pinning, Docker and Netlify installs: [references/bun-install.md](references/bun-install.md).
- **Build:** latest Vite.
- **Lint and format:** oxlint and oxfmt with fix flags. Templates: [examples/oxfmt.config.mjs](examples/oxfmt.config.mjs), [examples/oxlint.config.mjs](examples/oxlint.config.mjs); setup and per-project tuning: [references/oxc-config.md](references/oxc-config.md). Key settings:
  - class, import and `package.json` sorting
  - `printWidth` 100, no semicolons, single quotes
  - `'typescript/switch-exhaustiveness-check': 'error'`
  - React Compiler: oxlint `react` plugin + `'react/unsupported-syntax': 'error'`; in Vite `viteReact({ compiler: true })` + `oxc-transform-react`, not Babel
- **Client browser target:** `browserslist` in `package.json` drives the Vite client `build.target` and `eslint-plugin-compat` in oxlint: [references/browser-target.md](references/browser-target.md).

## React and TypeScript

- **UI:** React 19, React Compiler on (skill `react-dev`).
- **TypeScript:** `typescript@^7` (the native port; [7.0 release](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)). The workspace `typescript` package provides both `tsc` and the editor language service; add no separate compiler binary. Nightlies: `typescript@next`, not `@typescript/native-preview`. Add `typescript` only to repos with TS source.
- **Scaffold:** in `package.json`, `devDependencies.typescript` `^7` and `"type-check": "tsc --noEmit"` (add `-p` with split tsconfigs). When CI runs on another platform than dev, pin `@typescript/typescript-darwin-arm64` and `@typescript/typescript-linux-x64` in `optionalDependencies` at the same version. `bunfig.toml`: [references/bun-install.md](references/bun-install.md).
- **Editor (VS Code / Cursor):** commit `.vscode/settings.json` from [examples/vscode.settings.typescript.json.template](examples/vscode.settings.typescript.json.template) (merge with the oxc keys from [references/oxc-config.md](references/oxc-config.md)) and recommend the **TypeScript 7** extension (`TypeScriptTeam.native-preview`) via [examples/vscode.extensions.json.template](examples/vscode.extensions.json.template). `js/ts.tsdk.path` must point to the same `typescript` package root as `tsc` (not `lib/`); otherwise editor diagnostics disagree with `bun run type-check`. In a monorepo, prefix it with the package folder (`app/node_modules/typescript`, as in [tilda-geo](https://github.com/FixMyBerlin/tilda-geo/blob/develop/.vscode/settings.json)). Switch back with **Disable TypeScript 7 Language Server** when an editor plugin still needs TS 6 (Vue, Astro, Svelte, Angular templates).
- **Verify:** the first two print 7.x, `type-check` passes, and the editor shows TypeScript 7 as enabled:

  ```bash
  node -e "console.log(require('typescript/package.json').version)"
  tsc --version
  bun run type-check
  ```

- **GeoJSON:** `@types/geojson` for all GeoJSON payloads.
- **Dates and times:** `@date-fns/tz`.
- **Validation:** Zod 4.

### tsconfig templates

Use two profiles; do not merge app and scripts into one config.

| Profile                   | Template                                                         | Analogue                          |
| ------------------------- | ---------------------------------------------------------------- | --------------------------------- |
| App (DOM, TanStack Start) | [examples/tsconfig.app.json](examples/tsconfig.app.json)         | total-typescript `bundler/dom`    |
| Scripts (CLI, no DOM)     | [examples/tsconfig.scripts.json](examples/tsconfig.scripts.json) | total-typescript `bundler/no-dom` |

Type-check both:

```bash
tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.scripts.json
```

- Copy and adapt on scaffold: set `paths` to the layout (`./src/*` or `./*`); add `allowJs: true` only while the repo has `.js` files. An optional root `tsconfig.json` may reference both.
- Never install or `extends` `@total-typescript/tsconfig`; keep the settings inline with comments on each deviation.
- An existing single-config repo is fine. Greenfield TanStack Start apps use the split.
- **TanStack Start (app only):** `verbatimModuleSyntax: false`; otherwise type-only imports can become empty runtime imports and leak server code into client bundles. See the header comments in `tsconfig.app.json`.
- **Astro (single config):** keep `extends: astro/tsconfigs/strict`, set `types` to `["bun-types", "web"]`, and do not add `vite/client` (Astro's client types come from `.astro/types.d.ts`).
- **ES2025:** keep `target` and `lib` in sync. New ES2025 runtime APIs are fine on server, Bun and scripts; on the client, use them deliberately ([references/browser-target.md](references/browser-target.md)).

When `compilerOptions.types` lists `bun-types` or `web`, install these as **direct** `devDependencies` (Knip and `globalStore` ignore transitive deps: [knip.md](references/knip.md), [bun-install.md](references/bun-install.md)):

- `@types/bun`, pinned to the Bun floor (`1.3.14`)
- `bun-types` (`^` that floor): `types` looks up the package name `bun-types`, so `@types/bun` alone is not enough
- `@types/web` if the config lists `"web"`

The scripts profile needs both Bun packages too. Without them, `Glob` and `Bun.file()` are untyped and agents fall back to `node:fs`.

## Data and state

- **Server and async data:** TanStack Query, no raw `useEffect` fetch; Suspense where the router supports it. Loader + Query: skill `tanstack-router-conventions` → `router-and-query.md`.
- **Non-trivial forms:** TanStack Form.
- **Routing:** TanStack Router / Start.
- **Shareable URL state with TanStack Router:** route `validateSearch` (Zod), never nuqs (skill `tanstack-router-conventions` → `params-search-ui-routes.md`).
- **Shareable URL state in a Vite app without TanStack Router:** nuqs (skill `nuqs`).
- **High-frequency URL updates:** [`@tanstack/react-pacer`](https://tanstack.com/pacer/latest).
- **Global client state:** Zustand, tkdodo patterns (skill `zustand-state-management`).
- **Local UI state:** `useState`.
- **Prisma schema and migrations:** skill `prisma`.

## Styling and UI

- **CSS:** Tailwind CSS, `@tailwindcss/forms`, `@tailwindcss/typography`
- **Class merging:** `tailwind-merge` with `twJoin`, `twMerge`
- **Fonts:** Fontsource imports
- **Accessibility:** semantic HTML; keyboard-accessible map controls

## Maps and geo (JS)

Stack choices only. Map components, layers, events and URL viewport: skill `react-map-gl`.

- **Library:** `react-map-gl/maplibre`, not raw MapLibre in components.
- **Basemap:** [OpenFreeMap](https://openfreemap.org/); Maptiler if required.
- **Coordinates:** WGS84 at API boundaries, validated with Zod.
- **Turf:** per-function `@turf/*` imports, not `import * as turf`.
- **Feature editing:** [`@osm-editor-kit/react-map-gl-draw`](https://github.com/osm-editor-kit/react-map-gl-draw/tree/main/packages/react-map-gl-draw) (controlled `value` / `onChange`, styles as layer styles). Example: [tilda-geo drawing](https://github.com/FixMyBerlin/tilda-geo/tree/develop/app/src/components/regionen/pageRegionSlug/Map/Calculator/drawing). Alternative: [TerraDraw](https://github.com/JamesLMilner/terra-draw) with [maplibre-gl-terradraw](https://github.com/watergis/maplibre-gl-terradraw).
- **Rust / WASM:** Turf vs WASM, crates, Vite wiring: skill `rust-wasm-geo`.

## Tooling for agents

- **Claude Code MCP:** user scope only (`claude mcp add --scope user`, stored in `~/.claude.json`), template [examples/mcp.json.template](examples/mcp.json.template). Postgres: [references/postgres-mcp.md](references/postgres-mcp.md). No browser MCP.
- **Browser exploration:** Claude Code uses its built-in browser (desktop app). Cursor and sessions without that pane use the `agent-browser` CLI (`brew install agent-browser`, then `agent-browser doctor`). It is also the tool for React tree and render profiling (`open --enable react-devtools`, `react tree`).
- **Script-name rule:** on scaffold, copy [examples/package-json-scripts.md.template](examples/package-json-scripts.md.template) to `.claude/rules/package-json-scripts.md` ([references/package-json-scripts.md](references/package-json-scripts.md)).

## Dependency updates (Dependabot)

Template [examples/dependabot.yml.template](examples/dependabot.yml.template); schedule per project type and per-project tuning: [references/dependabot.md](references/dependabot.md). Reviewing and merging PRs: skill `review-dependabot`.

## CI (GitHub Actions)

PR dependency review uses a permissive `allow-licenses` list (not the deprecated `deny-licenses`) that includes `AGPL-3.0` and `AGPL-3.0-or-later` for AGPL projects. Template: [examples/ci.yml.template](examples/ci.yml.template).

## Tests and quality

- **Unit and component tests:** Vitest, always.
- **Cross-route, map or auth flows:** skill `playwright-skill`. Pure logic and utils need no Playwright.
- **Explicit deps and dead exports:** [knip.md](references/knip.md). Verify scripts: [package-json-scripts.md](references/package-json-scripts.md).
