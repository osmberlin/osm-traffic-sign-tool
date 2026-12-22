# tilda-geo Playwright patterns

Paths are relative to tilda-geo `app/`.

## Environment

- Repo `.env`: `VITE_PLAYWRIGHT_ENABLED=true`, database, app config. Vitest reads it too.
- `app/.env.test`: `TEST_OSM_USERNAME`, `TEST_OSM_PASSWORD`. Playwright only; used by the OAuth setup.
- `RUN_OAUTH_E2E=1`: turns on the real OSM login in `auth-setup.spec.ts` and `regions.spec.ts`.

## Specs

- `tests/smoke/public-routes.spec.ts`
- `tests/smoke/trailing-slash-redirect.spec.ts`
- `tests/smoke/region-before-load.spec.ts`
- `tests/pages/admin.stubbed-auth.spec.ts`: stubbed admin and role auth.
- `tests/pages/regions.spec.ts`: regions and map with real OAuth (`RUN_OAUTH_E2E=1`).
- `tests/pages/docs-region-downloads.spec.ts`
- `tests/pages/contact-profile-modal.spec.ts`

## Stubbed session flow

1. `createStubbedAdminSession` or `createStubbedUserSession(page, baseURL, { identityKey })`.
2. `collectConsoleErrors` / `collectServerErrors` before `goto`.
3. Assert `main` is visible and no blocking error occurred.
4. `cleanupStubbedSessionData('ADMIN' | 'USER', identityKey)` in the route's own `afterEach`.

## Map

1. `waitForMapLoad(page)` waits for the `mapLoaded` event, else for `.maplibregl-canvas`.
2. Optional: `getMapLayerIds(page)` reads `window.__mainMap.getStyle().layers` to assert layer order.
3. Optional: `verifyMapRendered(page)`, then `verifyMapNetworkRequests(page)` for tile and API requests (see `regions.spec.ts`).

## Route fixtures

`tests/fixtures/routes.ts` exports:

- `PUBLIC_SMOKE_ROUTES`: unauthenticated smoke list, including a docs topic with `?r=`, the OAuth error page and preview routes.
- `ADMIN_ROUTES`, `ADMIN_REDIRECT_SMOKE_ROUTE`.
- `TEST_REGION_URL`, `TEST_REGION_URL_WITH_CONFIG`: map-heavy region URLs.
