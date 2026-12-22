# Dependabot defaults

On scaffold, copy [examples/dependabot.yml.template](../examples/dependabot.yml.template) (derived from [tilda-geo](https://github.com/FixMyBerlin/tilda-geo/blob/develop/.github/dependabot.yml)) to `.github/dependabot.yml`. Set the schedule first, then tune groups and directories. Every project type uses this one template; do not fork a second one.

## Schedule

Pick **one** schedule and apply it to every `bun` and `github-actions` entry. If FixMyCity vs private OSS is unclear, **AskUserQuestion** — do not guess.

| Project                       | Schedule                                              |
| ----------------------------- | ----------------------------------------------------- |
| **FixMyCity** apps            | Weekly, Monday 07:00 Europe/Berlin (template default) |
| **Private open-source** repos | First Thursday of the month, 07:00 Europe/Berlin      |
| **Astro** sites               | Same as private OSS. Same template.                   |

Thursday, not Friday: the weekly Claude usage window resets Friday 07:00, so the run lands while there is still budget for the review sweep.

FixMyCity (already in the template):

```yaml
schedule:
  interval: weekly
  day: monday
  time: '07:00'
  timezone: Europe/Berlin
```

Private OSS and Astro — replace that block with:

```yaml
schedule:
  interval: cron
  cronjob: '0 7 * * THU#1'
  timezone: Europe/Berlin
```

Docker stays `interval: monthly` in the template.

## Policy

| Setting                    | Value                        | Why                                                                       |
| -------------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| `open-pull-requests-limit` | `1` per ecosystem            | One active Dependabot PR at a time — merge or close before the next opens |
| `cooldown.default-days`    | `5`                          | Version updates wait before a PR opens; security updates are not delayed  |
| Bun groups                 | dev / framework / misc patch | Bundles related bumps; security updates still get their own group         |

Majors are not grouped; each opens as its own PR when no other PR is open. With schedule and cooldown, a new release may get its PR only at the first run after the cooldown.

## Commonly tuned per project

- **`browserslist` stack** — keep `browserslist`, `browserslist-to-esbuild`, and `eslint-plugin-compat` as direct `devDependencies` so scheduled Bun PRs refresh `caniuse-lite`; Dependabot does not edit query strings — [browser-target.md](browser-target.md).
- **`bun-types`** — not `@types/*`, so without an explicit pattern it falls into the catch-all patch group. The template lists it in `app-dev-minor-patch` and `security-dev-tools` so it updates with `@types/bun`.
- **`directories`** — single-package apps use `/`. Monorepos list each Bun workspace root (tilda-geo: `/app`, `/processing`).
- **`groups`** — add patterns for project-specific packages; split or merge groups if PRs become too large or too fragmented.
- **`ignore`** — tilda-geo pins `nitro` (TanStack Start stack); drop or adjust if your deploy target changes.
- **`exclude-paths`** — extend for generated or vendored trees (`.claude/**` and `.cursor/**` are excluded by default).
- **Docker** — remove the `docker` ecosystem block if the repo has no `Dockerfile`; keep monthly schedule when present.

## Monorepo processing package

When a repo has a separate Bun package for geo/scripts work (tilda-geo `processing/`), add a group scoped to shared processing deps:

```yaml
processing-deps:
  applies-to: version-updates
  patterns:
    - '@date-fns/*'
    - '@turf/*'
    - 'date-fns'
    - 'geojson'
    - 'zod'
  update-types:
    - minor
    - patch
```

List `/processing` under `directories` alongside `/app`.
