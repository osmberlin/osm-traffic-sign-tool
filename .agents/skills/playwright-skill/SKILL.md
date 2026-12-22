---
name: playwright-skill
description: >-
  E2E tests and ad-hoc browser scripts for FMC TanStack Start apps: smoke tests, stubbed auth, map
  hooks. Use for @playwright/test suites, e2e in CI or quick automation scripts.
user-invocable: true
---

# Playwright for FMC apps

Read the project's `tests/README.md` first. It has the env vars, Docker setup and scripts.

Related skills: `tanstack-router-conventions` (routes, search params), `tanstack-start-auth` (sessions), `tanstack-start-conventions`.

## Pick the tool

- **Regression, CI, stubbed auth, map assertions**: project E2E with `@playwright/test` in `tests/*.spec.ts`.
- **Quick UI check, hydration debugging**: Claude Code's built-in browser (screenshots, JS on `window.__mainMap`). In Cursor: the `agent-browser` CLI (skill `tech-stack`).
- **One-off script, external site**: the ad-hoc runner of this skill (below).
- **Database tables**: Postgres MCP, skill `tech-stack` → `references/postgres-mcp.md`.

When an exploration finding should not regress, add a `tests/*.spec.ts` and run `bun run e2e`.

## Project setup

The reference implementation is tilda-geo `app/`. For its smoke, stubbed-auth and map specs, also read [references/tilda-patterns.md](references/tilda-patterns.md).

```bash
bun add -d @playwright/test dotenv
bunx playwright install chromium
```

```json
// package.json
"e2e": "playwright test --project=chromium"
```

```bash
bun run e2e                  # all specs
bun run e2e -- tests/smoke   # subset
bun run e2e -- --ui          # Playwright flags go after --
```

Start from [playwright.config.ts.template](playwright.config.ts.template). It loads env before `defineConfig`, so `webServer` sees `DATABASE_*` and `VITE_*`: repo `.env`, then app `.env`, then `.env.test`.

`webServer.command` per tier:

- **Local / smoke** (default): `bun run dev` on `http://127.0.0.1:5173`.
- **CI / release**: `bun run build && bun run start`. Set `PORT` / `VITE_SERVER_PORT` as in [TanStack e2e](https://github.com/TanStack/router/tree/main/e2e/react-start).
- **Preview**: `bun run build && bun run preview --port …` (built assets with SSR preview).

Start Postgres and tiles outside Playwright (`docker compose up db tiles -d`). Keep compose out of `webServer.command` unless CI already runs it that way.

## Test hooks in the app

`VITE_PLAYWRIGHT_ENABLED=true` in the repo `.env` turns on test IDs and map signals. Production HTML has neither.

```ts
// src/components/shared/utils/playwright.ts
import { createIsomorphicFn } from '@tanstack/react-start'

export function playwrightTestId(testId: string) {
  return import.meta.env.VITE_PLAYWRIGHT_ENABLED === 'true' ? testId : undefined
}

export const exposeMainMapForDebugging = createIsomorphicFn()
  .server((_map?: MaplibreMap) => {})
  .client((map?: MaplibreMap) => {
    const playwrightEnabled =
      import.meta.env.VITE_PLAYWRIGHT_ENABLED === 'true' || window.__PLAYWRIGHT_ENABLED === 'true'
    if (import.meta.env.DEV || playwrightEnabled) {
      window.__mainMap = map // dev and Playwright
    }
  })

export const firePlaywrightMapLoadedEvent = createIsomorphicFn()
  .server(() => {})
  .client(() => {
    const playwrightEnabled =
      import.meta.env.VITE_PLAYWRIGHT_ENABLED === 'true' || window.__PLAYWRIGHT_ENABLED === 'true'
    if (!playwrightEnabled) return // Playwright only
    window.dispatchEvent(new CustomEvent('mapLoaded'))
    window.__mapLoaded = true
  })
```

Call both from the map's `onLoad`: `exposeMainMapForDebugging(event.target)` and `firePlaywrightMapLoadedEvent()`. Why the map is exposed: skill `react-map-gl` → `references/map-debug-exposure.md`.

Use `playwrightTestId('…')` only when role, label and text locators do not work.

## Test helpers (tilda-geo `app/tests/`)

- `utils/maps.ts`: `waitForMapLoad`, `verifyMapRendered`, `checkMapTilesLoaded`, `getMapLayerIds`.
- `utils/network.ts`: `verifyMapNetworkRequests`; call it after `waitForMapLoad`.
- `utils/console.ts`, `utils/server.ts`: `collectConsoleErrors`, `expectNoConsoleErrors`, `collectServerErrors`. Attach the collectors before `goto`. Add known benign errors to `KNOWN_ACCEPTABLE_ERRORS`.
- `utils/regex.ts`: `escapeRegExp`. Use it when you build `toHaveURL(new RegExp(...))` from fixture paths.
- `fixtures/auth.ts`: stubbed sessions (see Auth).
- `fixtures/routes.ts`: route lists (see [references/tilda-patterns.md](references/tilda-patterns.md)).

For clicks and drags on the map canvas, consider [MapGrab](https://mapgrab.github.io/docs/getting-started/stage-two/playwright).

## Smoke specs

For each route in `PUBLIC_SMOKE_ROUTES` (`tests/fixtures/routes.ts`):

1. `page.goto(route)`.
2. Assert the pathname did not change (no crash redirect).
3. `expect(page.locator('main').first()).toBeVisible()`.
4. `expectNoConsoleErrors(page)`.

## Auth

- **Stubbed admin** (admin pages, search-param UI): `createStubbedAdminSession(page, baseURL, { identityKey })` creates a Prisma user and Better Auth cookies.
- **Stubbed user** (non-admin and modal flows): `createStubbedUserSession(page, baseURL, { identityKey })`.
- **Real OAuth** (map and regions regression only): `auth-setup.spec.ts` + `regions.spec.ts`, with `RUN_OAUTH_E2E=1` and `TEST_OSM_*` in `.env.test`.

Stubbed admin suites share database rows. Use `mode: 'serial'` and one nested `test.describe` per route, so `afterEach` cleanup (`cleanupStubbedSessionData('ADMIN' | 'USER', identityKey)`) does not delete another worker's session.

## Ad-hoc scripts

```bash
cd ${CLAUDE_SKILL_DIR} && bun run setup   # once: installs playwright + chromium
```

Then, from the project directory:

```bash
# localhost: find running dev servers first
bun -e "require('${CLAUDE_SKILL_DIR}/lib/helpers').detectDevServers().then(s => console.log(JSON.stringify(s)))"

# write the script to /tmp/playwright-test-*.js with TARGET_URL at the top, then run it from the project directory
bun ${CLAUDE_SKILL_DIR}/run.js /tmp/playwright-test-foo.js
```

- Keep ad-hoc scripts out of the skill folder.
- `run.js` resolves relative script paths and `takeScreenshot` output against the directory you ran it from. Give raw `page.screenshot({ path })` an absolute path.
- Run headless. Use `headless: false` only when a human wants to watch.
- Helpers in `lib/helpers.js`: `detectDevServers`, `createContext`, `getExtraHeadersFromEnv`, `takeScreenshot`.

Mark automated traffic with a header:

```bash
PW_HEADER_NAME=X-Automated-By PW_HEADER_VALUE=playwright-skill bun ${CLAUDE_SKILL_DIR}/run.js /tmp/my-script.js
PW_EXTRA_HEADERS='{"X-Automated-By":"playwright-skill"}' bun ${CLAUDE_SKILL_DIR}/run.js /tmp/my-script.js  # several headers
```
