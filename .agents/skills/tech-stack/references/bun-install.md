# Bun install

Load for global store setup, Vite dev with globalStore, phantom deps, Docker image install, or Netlify SSR / `Cannot find package` under `/var/task`.

**Templates:** [bunfig.toml](../examples/bunfig.toml.template) (local/dev) · [bunfig.netlify.toml](../examples/bunfig.netlify.toml.template) (Netlify `bun install`)

## Pin the Bun version

Pin one exact version in one place, `.bun-version` in the repo root. Everything else reads it or is checked against it:

```yaml
# CI
- uses: oven-sh/setup-bun@v2
  with:
    bun-version-file: .bun-version
```

```dockerfile
# Docker: a literal tag, no ARG, so Dependabot (ecosystem docker) keeps bumping it
FROM oven/bun:<version>-debian
```

```jsonc
// package.json: no packageManager field
"engines": { "bun": ">=<version>" }
```

- A CI check fails when `.bun-version`, the Dockerfile tags, `engines.bun` and Netlify's `BUN_VERSION` disagree, so a Dependabot bump of one of them becomes a deliberate upgrade. Reference implementation: [verify-bun-version.ts](https://github.com/FixMyBerlin/tilda-geo/blob/develop/.github/scripts/verify-bun-version.ts).
- `predev` warns when the local Bun differs from the pin, and when npm has a newer Bun. Reference implementation: [checkBunVersion.ts](https://github.com/FixMyBerlin/tilda-geo/blob/develop/app/scripts/predev/checkBunVersion.ts). Tell the user about a newer Bun and ask before upgrading.
- Version numbers in this skill are minimums for features, not the version to use.

## Decisions (not in templates)

- Bun [≥ 1.3.14](https://bun.com/blog/bun-v1.3.14) — `rm -rf node_modules && bun install` after Bun or bunfig changes
- **Bun / DOM type packages** (`@types/bun`, `bun-types`, `@types/web`): declare as direct `devDependencies` whenever tsconfig `compilerOptions.types` lists them — [SKILL.md tsconfig templates](../SKILL.md#tsconfig-templates)
- Commit `bunfig.toml` per repo ([template](../examples/bunfig.toml.template)); overrides `~/.bunfig.toml`
- Force Bun for CLIs that ship a Node shebang (notably Vite): [`bun --bun`](https://bun.sh/docs/cli/run) — e.g. `FORCE_COLOR=1 bun --bun vite dev …`. Without `--bun`, `bun run` can still end up on Node via the binary’s shebang
- Keep a root [`.nvmrc`](https://github.com/nvm-sh/nvm#nvmrc). Document `nvm use` for tools that still spawn Node (Prisma, Playwright). App `dev` under Bun is separate from that Node toolchain
- Vite + globalStore: extend [server.fs.allow](https://vite.dev/config/server-options.html#server-fs-allow) with `~/.bun/install/cache/links` (extend defaults — do not replace the project root) — do **not** disable globalStore first
- Explicit dep enforcement (your imports): [knip.md](knip.md)
- **Docker images:** Do **not** `COPY` `bunfig.toml` before image `bun install` — `globalStore` links into `/root/.bun/…` and breaks non-root `USER` (`EACCES`). Install from `package.json` + lockfile only (or `BUN_INSTALL_GLOBAL_STORE=0`)
- **Netlify SSR / functions:** Netlify’s `bun install` must not use the local `bunfig.toml` — see [below](#netlify-ssr-and-function-packaging)
- **TanStack Start** (Nitro `start` / `preview`, matching production `preset: bun`): skill `tanstack-start-conventions` → `references/local-runtime.md`

## Netlify SSR and function packaging

**Setup:** commit [bunfig.netlify.toml](../examples/bunfig.netlify.toml.template) (empty) and point install at it:

```toml
# netlify.toml
[build.environment]
BUN_VERSION = "<version>" # same as .bun-version; Netlify does not read that file
BUN_FLAGS = "--frozen-lockfile --config=bunfig.netlify.toml"
```

**`BUN_VERSION` is required.** Netlify's build image defaults to an older Bun, which may not read the current `bun.lock` format and fails within seconds with `UnknownLockfileVersion` in "Install dependencies". GitHub CI and the local build stay green. Keep it equal to `.bun-version`; the CI check above enforces that.

`--config` replaces the project `bunfig.toml` instead of merging, so Netlify gets a project-local tree while `bunfig.toml` keeps `globalStore` for local/dev. No `--linker=hoisted` needed.

**Why:** `globalStore` realpaths packages outside the repo, and Netlify’s tracer ([`@vercel/nft`](https://github.com/vercel/nft)) only zips project files — the build stays green and the SSR function then fails with `Cannot find package '…'` under `/var/task`. `.netlifyignore` cannot help: Git-connected builds clone the whole repo and `bun install` runs **before** the build command. CI that only runs scripts is unaffected.

**Verify:** `~/.bunfig.toml` still merges, so use a clean `HOME` like Netlify’s:

```bash
HOME=$(mktemp -d) bun install --frozen-lockfile --config=bunfig.netlify.toml
realpath node_modules/<pkg>   # project node_modules, not ~/.bun/install/cache/links
```

## Phantom dependencies under `globalStore`

With [`globalStore = true`](https://bun.com/docs/pm/global-store), packages realpath into `~/.bun/install/cache/links/…`. From there, Node/TS **cannot** walk up into the project’s hidden hoist (`node_modules/.bun/node_modules/`). Only **declared** deps of that package are linked into its store entry.

Bun docs call out [phantom-dependency fallback](https://bun.com/docs/pm/global-store#phantom-dependency-fallback). Important distinction:

- **Who `require`s:** Your app code (or a config you own)  
  **Fix:** Add the missing module as a **direct** `package.json` dependency (and comment why). `publicHoistPattern` / top-level hoist helps **your** resolution only.
- **Who `require`s:** A third-party package inside `/links/` (e.g. `eslint-plugin-compat` → `caniuse-lite`)  
  **Fix:** Adding the helper as an **app** direct dep does **not** help. Prefer, in order: (1) upstream declare the dep, (2) `trustedDependencies` / `bun patch` so that package stays **project-local**, (3) `globalStore = false` as last resort.

### `trustedDependencies` (project-local carve-out)

List packages that must stay under `node_modules/.bun/<pkg>@…/` (real dir, not a symlink into `cache/links/`):

```json
{
  "trustedDependencies": ["eslint-plugin-compat"]
}
```

Also use this when TypeScript peer/lib resolution breaks because a type-shipping package lives in the global store (e.g. `bun-types` needing `undici-types` without DOM; UI libs whose `.d.ts` walk for `@types/react`). Keep the list **small** — each entry leaves the shared store.

A package installed under an npm alias (`"nitro": "npm:nitro-nightly@…"`) is listed under its real name (`nitro-nightly`). Bun writes that name into the `trustedDependencies` of `bun.lock`. Dependabot's Bun may drop this line; the next local `bun install` adds it back. The install result is the same either way: commit it, never revert it.

After changing `trustedDependencies` or bunfig: `rm -rf node_modules && bun install`.

Verify: `realpath node_modules/<pkg>` should be under the **project** `node_modules/.bun/…`, not `~/.bun/install/cache/links/…`.

### Related upstream

- Bun (same resolution class): [oven-sh/bun#29614](https://github.com/oven-sh/bun/issues/29614)
- TS peers from global-store packages: [oven-sh/bun#29727](https://github.com/oven-sh/bun/issues/29727)
- `eslint-plugin-compat` missing `caniuse-lite`: [amilajack/eslint-plugin-compat#692](https://github.com/amilajack/eslint-plugin-compat/issues/692) — see [browser-target.md](browser-target.md)

## Pointers

- Does the global store work? [bun-install-verify.md](bun-install-verify.md)
- `EACCES` / `permission denied` on `node_modules/…` in Docker as non-root: Decisions → Docker images (above)
- Netlify SSR or function `Cannot find package '…'` under `/var/task`: [Netlify SSR and function packaging](#netlify-ssr-and-function-packaging)
- `ERR_LOAD_URL` / `cache/links`: [vitejs/vite#22662](https://github.com/vitejs/vite/issues/22662), [server.fs.allow](https://vite.dev/config/server-options.html#server-fs-allow) (above)
- compat / `caniuse-lite`: [browser-target.md](browser-target.md)

Bun docs: [global store](https://bun.com/docs/pm/global-store) · [minimumReleaseAge](https://bun.com/docs/runtime/bunfig#install-minimumreleaseage)
