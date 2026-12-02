# osm-traffic-sign-tool

## 3.2.0

### Minor Changes

- ae53f6f: Paste a copied `traffic_sign` value like `DE:250,1020-30,1022-10` into the search field to add its signs to the selection. Typing a sign ID like `237` and pressing Enter adds that sign. Normal search words stay a search.

### Patch Changes

- Updated dependencies [992a49c]
- Updated dependencies [071e469]
- Updated dependencies [5ea16ab]
  - @osm-traffic-signs/converter@0.9.0

## 3.1.2

### Patch Changes

- Add `DE:1026-34` (Zusatzzeichen „Krankenfahrzeuge frei“), tagged like `DE:1026-33` with `emergency=yes` as on the OSM Wiki.
- Add `DE:626-10` (Leitplatte, Aufstellung rechts) and `DE:626-30` (Leitplatte, Aufstellung Mitte, beidseitige Vorbeifahrt) next to `DE:626-20` ([#193](https://github.com/osmberlin/osm-traffic-sign-tool/issues/193)).
- Updated dependencies [d42df94]
  - @osm-traffic-signs/converter@0.8.1

## 3.1.1

_2026-10-17_

- Germany: add `DE:290.1` / `DE:290.2` (eingeschränktes Haltverbot für eine Zone) and the Ortstafel `DE:310` / `DE:311`. The parking zone signs are now `DE:314.1` / `DE:314.2` as in the StVO; `DE:314-1` / `DE:314-2` are shown with the new id.

## 3.1.0

_2026-10-17_

- Add a **beta catalogue for Italy** (`IT`, 303 signs from the OSM Wiki page `IT:Road_signs_in_Italy`), with sign graphics, wiki and taginfo comparison ([#173](https://github.com/osmberlin/osm-traffic-sign-tool/pull/173)).
- France: many more signs, among them 289 signs from the PanierAvide list (with speed variants like `B14[30]`), the location signs `E32` to `E60` and the direction sign idiograms `ID01a` to `ID39`, which suggest `destination:symbol=*`. Signs with a free text or value such as `B19[…]`, `B29[…]`, `A16[…]`, `M2[…]` and `M9z[…]` now ask for it.
- Germany: add `DE:600` (Absperrschranke). Old notations are recognized again and shown with the agreed one, e.g. `274.1[20]` as `274.1-20`, `278[50]` as `278-50`, `394` as `394-50`, and any `262-7.5` as `262[7.5]` (see [#60](https://github.com/osmberlin/osm-traffic-sign-tool/issues/60#issuecomment-2563086843)).
- Germany: Sperrflächen `DE:298` and the Grenzmarkierung `DE:299` ask for the road marking colour instead of only mentioning `colour=white` ([#117](https://github.com/osmberlin/osm-traffic-sign-tool/issues/117), [#118](https://github.com/osmberlin/osm-traffic-sign-tool/issues/118)).
- Fix pressing Enter in a custom value field, which broke the selected signs ([#116](https://github.com/osmberlin/osm-traffic-sign-tool/issues/116)).
- Fix the sign graphic of `FR:B55`, which did not show.
- Fix Australian signs on the wiki comparison page that did not match their wiki entry because of their variant ids.
- Time and opening-hours inputs: the validation hints no longer show the irrelevant "no public holiday rule" warning in non-German UI languages (it was only hidden in German).
- QA pages: the pre-filled GitHub issues no longer start a Cursor cloud agent. They now have a title prefix per QA page (`[tagging-qa]`, `[combination-qa]`, `[question-qa]`, `[taginfo-qa]`, `[wiki-qa]`) and a short brief for an agent session that maintainers start by hand, see [QA_ISSUES.md](https://github.com/osmberlin/osm-traffic-sign-tool/blob/main/.github/QA_ISSUES.md).

## 3.0.0

_2026-06-06_

- Show missing-SVG placeholder (Tabler photo-off icon) in the sign grid and wherever sign graphics render when the catalogue marks `image: 'missing'` or no bundled SVG loader exists.
- Show unified missing-SVG callout on the home recommended-tags column and on maintainer QA pages (tagging QA, combinations QA, questions QA, wiki comparison, taginfo comparison); wiki-upload messaging vs no-preview messaging for non-SVG wiki sources; wiki deeplink via TanStack Router with inactive styling on the target row/page.
- Wiki comparison: corner placeholders for missing tool/wiki images, per-row hash anchors (`#wiki-qa-BR-A-49a`), scroll-on-load highlight, and `missing_svg` filter.

- **Major release**: Rework all maintainer QA pages (tagging, sign combinations, sign questions, wiki comparison, taginfo comparison) with shared navigation, per-sign review flows, country-aware filters, and Cursor-automated GitHub issue export.
- Add **beta traffic sign catalogues** for Belgium (`BE`), Canada (`CA`), Poland (`PL`), Austria (`AT`), France (`FR`), Australia (`AU`), and Brazil (`BR`), imported from their OSM Wiki pages.
- Add catalogue metadata flags: `isBeta`, `catalogueName`, `osmTrafficSignPrefix`, and per-country `qaCapabilities`.
- Add shared cross-country recommendation presets for semantically equivalent signs (cycle/foot paths, access bans, speed, parking).
- Show **Beta** labels in the catalogue switcher, under “Choose Signs”, on geometry-specific recommendation headings, and in the about intro for beta catalogues.
- Gate wiki comparison, taginfo comparison, and footer QA links by country capability configuration.
- Make QA GitHub issue export country-aware (paths and URLs include active catalogue prefix).
- Add country isolation tests and shared preset tests in `@osm-traffic-signs/converter`.

- Add **Sign questions QA** page at `/$lang/questions-qa` with with/without/all filters, one-sign-at-a-time review of catalogue `questions` and answers, per-sign suggestion tasks, and pre-filled GitHub issues (label `question-qa`) with Cursor automation (see `.github/QUESTION_QA_AUTOMATION.md`, skill `.cursor/skills/update-sign-questions`).
- Add tagging **questions** for selected signs (sidepath, surface colour, guidance mode, highway class, hazard sign orientation) with translated labels (EN/DE), per-sign editors in the selected-sign column, and an aggregated choices section in the results column.
- Persist question answers in the URL (`answers` search param) with LocalStorage cache hydration when signs are loaded or changed.
- Show a sign-grid badge on signs that expose tagging choices; keep the existing value-prompt pencil badge.
- Render **optional tags** separately from required recommendations (e.g. `colour=white`), based on converter `optionalTags` data.
- Update QA issue guidance for `questions` and `optionalTags` in sign config.
- **BREAKING**: Rework result sidebar to show geometry-aware recommendations (nodes, ways, way centerline, areas, relations) with per-geometry copy, applicability details, and split general vs geometry-specific comments.
- Update Taginfo comparison table to render recommendations/comments by geometry.
- Update QA issue guidance and combination export text for `tagRecommendationsByGeometry`.
- Add **Tagging QA** page at `/$lang/signs-qa` to review sign tagging suggestions with focus and QA filters, record per-sign tasks, and open pre-filled GitHub issues (label `tagging-qa`).
- Rework **Sign combinations QA** at `/$lang/check-sign-combinations` to review one primary sign at a time (primary picker, combination filters, per-row feedback) and export tasks via pre-filled GitHub issues (label `combination-qa`).
- Add GitHub issue templates and Cursor catalogue workflows for tagging, combination, and sign-questions QA: submitting an issue runs a GitHub Actions workflow that posts an `@cursor` comment; the Cursor GitHub app reads the issue body, follows the matching skill, and opens a PR updating DE sign config in `@osm-traffic-signs/converter` (see `.github/TAGGING_QA_AUTOMATION.md`, `.github/COMBINATION_QA_AUTOMATION.md`, and `.github/QUESTION_QA_AUTOMATION.md`).
- Fix filter URL updates on QA pages to stay on the current route without scroll jumps.
- Enable TanStack Router route code splitting.
- Rename all-signs table column to “Raw sign config data”.
- Migrate from Next.js to TanStack Router SPA (Vite), including route migration, TanStack search-param handling with Zod validation, and static-hosting compatibility for GitHub Pages.
- Fix layout, width, and responsive behaviour after the TanStack migration (content pages, footer and header links, `/$lang/` route).
- Add Focus filter row to browse signs by thematic catalogue views (Standard, Fuß und Rad, Parkraum, Straßenraum, Alle).
- Add live syntax validation for `opening_hours` and `time_restriction` value prompts using `opening_hours.js`, with localized fatal errors and soft warnings.
- Preserve sign description open/closed state in local storage.
- Make the custom value prompt overlay narrower for long input strings.
- Fix search validation when `q` is a bare number in the URL.
- Refresh bundled DE sign data and SVGs from converter updates (many new signs and catalogue focus rework).
- Move country-specific catalogue metadata out of app code into `@osm-traffic-signs/converter` and consume package exports for reference links/wiki URL builders.
- Simplify country prefix state management: remove app-level country-prefix provider/context and derive prefix directly from TanStack route state (`/$lang`).
- Tighten country-prefix and locale contracts (no fallback naming/contracts, strict typing for route-derived prefix, `WikiLinkKey` requires `lang`).
- Update SVG loader flow to use country-specific converter loader entrypoints and exhaustive country-prefix switching (no permissive default branch).
- Align opening-hours validation message locale with current UI locale while keeping country code from route context.
- Move conditional opening-hours parsing/validation logic to `@osm-traffic-signs/converter` and consume shared package exports in the app (UI now focuses on rendering feedback only).
- Remove direct `opening_hours` dependency from the app package now that validation is owned by the converter package.
- Update bundled converter package release to `0.5.0`.

## 2.1.9

_2026-05-20_

- Update app SVG loading flow to support runtime lazy loading from `@osm-traffic-signs/converter`.
- Update bundled converter package release to `0.3.1` (dual API support for legacy namespace and new loaders).

## 2.1.8

_2026-01-28_

- Update signs.

## 2.1.7

_2025-12-26_

- Refactor redirects to be part of sign configs and enhance search to include alternative identifiers.
- Add and update signs.

## 2.1.6

_2025-12-09_

- Add signs, update logic for signs.
- Add links to the OSM wiki sign page (the list) and the Wikipedia sign list in the sidebar under "More…"

## 2.1.5

_2025-12-09_

- Update all dependencies to latest versions

## 2.1.4

_2024-12-29_

- Rework how SVG images are handeled. ([Learn more…](../../packages/traffic-sign-converter/CHANGELOG.md#014))

## 2.1.3

- Fix bug in package to handle two types of modifier signs ([more…](../../packages/traffic-sign-converter/CHANGELOG.md#013))
- Add `/check-sign-combinations` to allow checking primary and secondary sign combinations

## 2.1.2

- Fix and improve search
- Fix and improve `/signs` page with a list of all signs that the tool uses
- Add `/wiki` page to compare parsed wiki data with what the tool has
- Add `/taginfo` page to compare the tool against taginfo traffic sign values
- Update `@osm-traffic-signs/converter`

## 2.1.1

- Custom sign value: Fix form not working for more than one character
- Modifier signs now add `access=*` when traffic sign does not provide access tags to modify.

## 2.1.0

_2024-10-30_

- Full rewrite of the internal logic
- Logic was moved into the [`@osm-traffic-signs/converter`](https://www.npmjs.com/package/@osm-traffic-signs/converter) package
- Data: Improved structure
- Data: New signs
- UI: Allow to drag & drop selected signs
- Logic: Better signs recognition from sign tags
- Logic: Improved parsing of URL params
- Logic: Improved logic to apply access and conditional restrictions
- New page /taginfo to see results for the most used traffic sign values
- Disclaimer: This migration to split the app and package is still WIP
- Fix layout for mobile – however, the UI is not optimized for Mobile in any ways, it is just not broken

## 2.0.13

_2024-09-14_

- Migrate to NextJS
- Update all dependencies
- Add `cmd+k` shortcut to jump into search
- Add `x` icon to delete search input
- Change project font, [see Notes](./app/_components/layout/fonts/README.md)
- Change the version number system to start with `2.0` in the spirit that https://osmtools.de/traffic_signs/ was the `1.0`.

## 2.0.12

_2024-04-01_

Initial verions written in Svelte.

## 2.0.0

_2023-05-01_

Start of the proof of concept. We call it version `2.0.0` in the spirit that https://osmtools.de/traffic_signs/ was the `1.0`.
