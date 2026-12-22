# Knip (explicit deps)

Load for knip config, `knip` / `knip-warn` scripts, or husky pre-push scaffold.

**Templates:** [knip.config](../examples/knip.config.mjs.template) · [husky pre-push](../examples/husky/pre-push.template) · [ensure-bun.sh](../examples/husky/ensure-bun.sh.template)

**Verify orchestrators** (`check`, `check-pre-push`): [package-json-scripts.md](package-json-scripts.md).

## Decisions (not in templates)

- Advisory **`knip-warn`** (`|| true`) runs inside mutating **`check`**; strict **`knip`** runs in **`check-pre-push`** — not in read-only **`check-ci`**
- [Phantom deps](bun-install.md) are bugs inside third-party `node_modules`; Knip only covers **your** imports

## Customize the template

Copy [knip.config.mjs.template](../examples/knip.config.mjs.template) to the project root as `knip.config.mjs` and tune it before the first green run. The defaults target a TanStack Start `app/` layout.

- **`entry`:** the roots Knip traces from. A missing entry causes false "unused file/dep" reports. Keep the app entrypoints: router, route files, tests, `scripts/`, seeds. Add config files that Knip plugins miss (`vite.config.ts`, `playwright.config.ts`). Drop globs that match nothing.
- **`paths`:** alias mapping for unlisted-import resolution. Omit it when the aliases live only in tsconfig; add only Vite or webpack aliases that tsconfig lacks.
- **`ignoreBinaries`:** CLIs used in scripts that are not npm deps; suppresses false "unlisted binary". Keep the tools you shell out to (`gh`, `rg`, `code`), add project CLIs, remove names you never call.
- **`ignore`:** skips matched paths entirely. `.agents/**` covers agent scratch. Add generated output dirs if needed; prefer `ignoreFiles` when only "unused file" is wrong.

[Knip config reference](https://knip.dev/reference/configuration).
