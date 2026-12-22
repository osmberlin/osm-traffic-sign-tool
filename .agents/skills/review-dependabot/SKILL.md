---
name: review-dependabot
description: >-
  Review and merge the open Dependabot PRs of the current repo: changelog triage, risk tiers, CI,
  rebase merge. Use for "review dependabot" or Dependabot PRs in this repo.
user-invocable: true
---

# Review Dependabot PRs

This skill covers review and merge decisions. Dependabot config (groups, schedule, ignores) lives in skill `tech-stack` → `references/dependabot.md`.

## Scope

- Work only in the repo of the current workspace. Run `gh` from the project root without `--repo`. Stop if there is no git repo or no `.github/dependabot.yml`.
- FMC app repos merge into `develop`, never `main`. Check `baseRefName` on each PR and use AskUserQuestion if it looks wrong.
- The config allows one open PR per ecosystem (`open-pull-requests-limit: 1`). Merge or defer each PR, so the next one can open.

## 1. Gather

```bash
gh pr list --author app/dependabot --state open --json number,title,baseRefName,headRefName,labels
gh pr view <number> --json title,body,baseRefName,mergeable,statusCheckRollup,labels   # per PR
gh pr diff <number> --name-only

# Open security alerts; an empty PR list does not mean nothing is open
gh api repos/{owner}/{repo}/dependabot/alerts \
  --jq '.[] | select(.state=="open") | "\(.dependency.package.name) \(.security_advisory.severity) \(.dependency.manifest_path) fixed in \(.security_vulnerability.first_patched_version.identifier)"'
```

The PR body is the changelog. Fetch external release notes only when the body is empty or incomplete for a package you must decide on. A grouped PR (group name in the title, e.g. `app-framework-minor-patch`) has one section per package: read all of them, since one risky entry blocks the group. Read the breaking-change, migration and deprecation headings first.

## 2. Classify risk

- **Low:** patch of dev tools (`knip`, `husky`), typings, isolated utilities. CI green → merge.
- **Medium:** grouped minor/patch framework deps, `vite`, `oxlint`/`oxfmt`, Playwright. Read the notes and spot-check usage. Run `bun run build` and `bun oxlint` if the notes mention behavior changes.
- **High:** `react`, `@tanstack/*`, `maplibre-gl`, `react-map-gl`, `prisma`, `better-auth`, `zod`, `tailwindcss`, `typescript` majors. Read all notes and migration sections, grep for affected APIs, run build, lint and unit tests, and Playwright if maps, auth or routing are touched. Then merge when green.
- **Ask:** semver major, explicit breaking change, peer-dep conflict, red CI, unclear changelog. Use AskUserQuestion and do not merge until the user chooses. This is the only tier that asks.

Security updates are medium at least. They skip the cooldown, so they may propose very fresh releases.

## 3. Investigate

When the tier calls for it:

1. `gh pr diff <number>`: look at `package.json`, not the lockfile noise.
2. Grep the checkout for APIs named in breaking sections (props, exports, config keys).
3. Load the FMC skill for the touched area (`react-dev`, `react-map-gl`, `tanstack-router-conventions`, `tanstack-start-conventions`, `playwright-skill`, …).
4. Check CI logs for peer-dependency warnings.

- **browserslist:** Dependabot never changes the query, but the lockfile may refresh `caniuse-lite`. After merge, `bun oxlint` and `bun run build` must still pass (skill `tech-stack` → `references/browser-target.md`).
- **GitHub Actions:** check release notes for renamed inputs or runners. The workflow must keep working with org secrets and `permissions`.
- **Docker:** monthly base images. Check OS and package changes; rebuild locally if the app ships containers.

## 4. Security alerts without a PR (Bun)

Dependabot cannot open security PRs in Bun repos. GitHub files the alert under `npm`, so the security job runs as `npm_and_yarn`, ignores the `bun` entry and aborts on `bun.lock`. This shows as a failed run named `npm_and_yarn in /<dir> for <packages> - Update #…` on every push while the alert is open. Neither `dependabot.yml` nor a workflow can fix this, so do not try. Keep the failed run as the signal and bump by hand:

1. Take package, directory and fixed version from the alert list.
2. Direct dependency: set the fixed version in `package.json` and run `bun install` in that directory. Transitive (`bun why <package>`): bump the parent, or use AskUserQuestion before you add an `overrides` entry.
3. Treat it as at least medium risk. There is no PR body, so read the advisory: `gh api repos/{owner}/{repo}/dependabot/alerts/<number>`.
4. Run the project check and commit via skill `clean-commits` as `Dev: Bump <package> to <version>`, with a body line saying it is a security fix. Push the way the repo normally takes changes.
5. Confirm the alert list is empty and the next push has no failed `npm_and_yarn` run.

Report the work as done only when no security alert is open.

## 5. AskUserQuestion

Ask when you cannot decide safely alone, and offer concrete options (merge after a local build, close and add an `ignore`, defer to next week):

- Semver major of a production or framework dependency
- A breaking change in code paths you cannot verify in this session
- Red CI where the fix is not obvious or goes beyond the bump
- A grouped PR that mixes safe and risky packages (merge all, split, or close and regroup)
- Missing or contradictory release notes
- Adding an `ignore` rule instead of taking the update
- Merging now vs waiting for a sibling PR or an upstream fix
- A known release with no PR yet (it may be in cooldown or waiting for the next scheduled run)

## 6. Merge

Merge only when all required checks pass, the tier is handled and no review thread blocks. Never merge red to unblock the queue. Review each PR before you merge it.

```bash
gh pr merge <number> --rebase --delete-branch   # or "Rebase and merge" in the GitHub UI
```

Use rebase merge, not squash: one commit per bump keeps bisect easy. After the merge, act again only if CI on the base branch fails.

## 7. Defer

Close without merging when a major needs its own migration time, a group is too large for one pass, or upstream has a known regression (link the issue in a PR comment). Add a targeted `ignore` to `.github/dependabot.yml` and give the reason in a PR comment. Do not leave the PR open: it blocks the queue.

## Limits

- Refactor app code only when the bump requires it.
- Do not change CI workflows to make a bad bump pass; flag it instead.
