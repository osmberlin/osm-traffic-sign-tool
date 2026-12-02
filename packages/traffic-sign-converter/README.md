# OpenStreetMap Traffic Sign Converter

> Convert traffic sign IDs to OSM tags
> Suggest a `traffic_sign`-tag based on OSM tags.

- [Project page](https://www.osm-verkehrswende.org/traffic-signs/)
- [Github repo](https://github.com/osmberlin/osm-traffic-sign-tool/tree/main/packages/traffic-sign-converter)
- [Package on NPM](https://www.npmjs.com/package/@osm-traffic-signs/converter)

## Installation

```
npm install @osm-traffic-signs/converter
```

## Main methods

| Function                     | Input                                        | Output                                                                  |
| ---------------------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| `trafficSignTagToSigns`      | `'DE:250,1022-10'`, country                  | `[{ /* Sign Object */ }]`                                               |
| `tagsToSigns`                | country, `['vehicle=no', 'bicycle=yes']`     | `[{ /* Sign Object */ }]`                                               |
| `signsToTrafficSignTagValue` | `[{ /* Sign Object */ }]`, country           | `'DE:250,1022-10'`                                                      |
| `validateTrafficSignValue`   | `'de:250;1022-10'`, country                  | `{ suggestion, findings }`, see [below](#validate-a-traffic_sign-value) |
| `signsToTags`                | `[{ /* Sign Object */ }]`, country, geometry | `Map` of recommended OSM tags                                           |
| `signsToComments`            | `[{ /* Sign Object */ }]`, geometry          | `Map` of comments per tag                                               |
| `getSignRelation`            | country, `'274.1'` or a sign object          | `{ kind, topic, role, counterpart }`                                    |

Geometry is one of `GEOMETRY_TYPES` (`'node'`, `'way'`, `'way_centerline'`, `'area'`, `'relation'`): a sign can recommend different tags depending on the object it is mapped on.

## Main data

Use `countryDefinitions` to access the traffic sign objects per country and `countries` for the list of country prefixes. `DE` is the main catalogue; `AT`, `AU`, `BE`, `BR`, `CA`, `FR`, `IT` and `PL` are beta catalogues imported from the OSM Wiki (see `getCountryCatalogueMeta()`).

### Related signs

`getSignRelation()` returns the sign that belongs to another one: the end of a zone (`274.1` → `274.2`) or of a rule along the road (`274-50` → `278-50`), the other side of a place sign (`310` → `311`), or the opposite direction of a slope (`108[12]` → `110[12]`). `kind` is `zone`, `section`, `place` or `incline`, `role` is `start`, `end`, `downhill` or `uphill`. The pairs per country are in `signRelations`.

## Example usage

```ts
import {
  signsToTags,
  signsToTrafficSignTagValue,
  trafficSignTagToSigns,
} from '@osm-traffic-signs/converter'

const signs = trafficSignTagToSigns('DE:240', 'DE')

signsToTrafficSignTagValue(signs, 'DE')
// 'DE:240'

Object.fromEntries(signsToTags(signs, 'DE', 'way'))
// {
//   highway: ['path'], // allowed values
//   foot: 'designated',
//   bicycle: 'designated',
//   segregated: 'no',
//   traffic_sign: 'DE:240',
// }
```

## Validate a `traffic_sign` value

`validateTrafficSignValue(value, countryPrefix)` checks a raw `traffic_sign` value, for example from OSM data or an editor field. The value syntax is the same for `traffic_sign:forward` and the other `traffic_sign*` keys.

```ts
import { validateTrafficSignValue } from '@osm-traffic-signs/converter'

validateTrafficSignValue('de:239;DE:1022-10,"Kfz frei"', 'DE')
// {
//   value: 'de:239;DE:1022-10,"Kfz frei"',
//   parts: [
//     { text: 'de:239', start: 0, end: 6, sign: { /* Sign Object */ } },
//     { text: 'DE:1022-10', start: 7, end: 17, sign: { /* … */ } },
//     { text: '"Kfz frei"', start: 18, end: 28, sign: { /* … */ } },
//   ],
//   suggestion: 'DE:239,1022-10,"Kfz frei"',
//   confirmSuggestion: 'DE:239,1022-10,"Kfz-Verkehr frei"',
//   findings: [
//     { code: 'prefix_case', level: 'safe', start: 0, end: 6, part: 'de:239', partIndex: 0,
//       suggestion: 'DE:239', fix: 'DE:239;DE:1022-10,"Kfz frei"' },
//     { code: 'prefix_repeated', level: 'safe', start: 7, end: 17, part: 'DE:1022-10', partIndex: 1,
//       suggestion: '1022-10', fix: 'de:239;1022-10,"Kfz frei"' },
//     { code: 'supplementary_separator', level: 'safe', start: 7, end: 17, part: 'DE:1022-10',
//       partIndex: 1, otherPartIndex: 0, fix: 'de:239,DE:1022-10,"Kfz frei"' },
//     { code: 'alternative_value', level: 'confirm', start: 18, end: 28, part: '"Kfz frei"',
//       partIndex: 2, suggestion: '"Kfz-Verkehr frei"', fix: 'de:239;DE:1022-10,"Kfz-Verkehr frei"' },
//     { code: 'conflicting_modifiers', level: 'warning', start: 0, end: 28,
//       part: 'de:239;DE:1022-10,"Kfz frei"', partIndex: 0 },
//   ],
// }
```

- `suggestion` applies all `safe` findings. It never drops a sign part and never changes which sign is meant, so a tool may apply it without a person, for example as a MapRoulette tag fix. It is only set when it differs from `value`.
- `confirmSuggestion` also applies all `confirm` findings, the normalizations of this package. A person should confirm them. It is only set when it differs from `suggestion ?? value`.
- `warning` findings have no fix.
- Findings have stable `code`s and no texts, so each tool can word and style them. `start`, `end` and `partIndex` point into the input `value` and `parts`, for every level. `suggestion` replaces `part`; `fix` is the whole `value` with only this finding applied; other findings stay, so a `fix` is not always a clean value. Use `suggestion` or `confirmSuggestion` to fix everything.
- `trafficSignValueFindingCodes` lists every code, `trafficSignValueFindingLevelByCode` gives its level.

| Code                              | Level   | Example                                                                               |
| --------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| `key_included`                    | safe    | `traffic_sign=DE:237` → `DE:237`                                                      |
| `whitespace`                      | safe    | `DE:237, 1022-10` → `DE:237,1022-10`                                                  |
| `empty_part`                      | safe    | `;DE:237;` → `DE:237`, `DE:244.1;,1020-30` → `DE:244.1,1020-30`                       |
| `prefix_case`                     | safe    | `de:237` → `DE:237`                                                                   |
| `prefix_malformed`                | safe    | `DE.237`, `DE: 237`, `DE237`, `D:237`, `D.237` → `DE:237`                             |
| `prefix_missing`                  | safe    | `237` → `DE:237`, only before a known sign (`30` and `Radweg` stay)                   |
| `prefix_repeated`                 | safe    | `DE:239;DE:240` → `DE:239;240`                                                        |
| `prefix_misplaced`                | safe    | `237;DE:240` → `DE:237;240`, only onto a known sign (`Radweg;DE:240` stays)           |
| `supplementary_separator`         | safe    | `DE:239;1022-10` → `DE:239,1022-10`, only after a known main sign                     |
| `named_value`                     | safe    | `no` → `none`                                                                         |
| `alternative_value`               | confirm | Redirects of the catalogue: `274[30]` → `274-30`, `"Kfz frei"` → `"Kfz-Verkehr frei"` |
| `value_format`                    | confirm | `1040-30[06:00-18:00]` → `1040-30[6-18]`; never adds a value the input did not have   |
| `main_sign_separator`             | confirm | `DE:1022-10,237` → `DE:1022-10;237`                                                   |
| `none_with_signs`                 | confirm | `none;DE:237` → `DE:237`                                                              |
| `unbalanced_syntax`               | warning | `DE:274[30;240`: an unclosed `[` or `"`; no other findings then                       |
| `foreign_prefix`                  | warning | `AT:…` checked as `DE`; no other findings then                                        |
| `unknown_sign`                    | warning | `DE:9999`, `DE:Radweg` (quoted free text is fine)                                     |
| `duplicate_sign`                  | warning | `DE:237;237`, `otherPartIndex` is the first one                                       |
| `supplementary_without_main_sign` | warning | `DE:1000-30`                                                                          |
| `conflicting_modifiers`           | warning | `DE:237,1022-10,1020-30`: check the tags of `signsToTags`                             |
| `empty_value`                     | warning | `;` (an empty string has no findings)                                                 |

TILDA's Lua sanitizer implements the `safe` rules a second time; the shared cases are in [`safeSuggestionCases.json`](src/validateTrafficSignValue/safeSuggestionCases.json). The package is stricter in two places: it adds or moves a prefix only onto a known sign, and it attaches a supplementary sign only to a known main sign.

### Without loading every catalogue

The main entry loads the catalogues of all countries. `@osm-traffic-signs/converter/validate` imports none: pass the catalogue you need. The catalogue array is cached by identity, so pass the same array on every call. The entry still bundles `opening_hours` (about 1 MB), which formats time plates like `1040-30[6-18]`.

```ts
import { trafficSignData } from '@osm-traffic-signs/converter/data/DE'
import {
  signsToTrafficSignTagValue,
  trafficSignTagToSignsWithCatalogue,
  validateTrafficSignValueWithCatalogue,
} from '@osm-traffic-signs/converter/validate'

validateTrafficSignValueWithCatalogue('de:237', { countryPrefix: 'DE', catalogue: trafficSignData })
trafficSignTagToSignsWithCatalogue('DE:237', 'DE', trafficSignData)
```

## Browser build (iD traffic sign field)

For editors that load the converter at runtime without a bundler, the package ships a self-contained, minified ESM build. It has no bare imports (`opening_hours` is bundled).

| Import                                          | File                       | Content                                                                                             |
| ----------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------- |
| `@osm-traffic-signs/converter/id-field-browser` | `dist/id-field-browser.js` | `trafficSignTagToSigns`, `signsToTags`, `signsToTrafficSignTagValue`, `countries` and a few helpers |
| `@osm-traffic-signs/converter/data/DE`          | `dist/data/<COUNTRY>.js`   | `trafficSignData`: the sign catalogue of one country, to load only the countries you need           |

The files share chunks in `dist/`, so copy or serve the whole set (`id-field-browser.js`, `data/` and the chunk files next to them) rather than single files. They are used by [`@osm-traffic-signs/id-field`](https://github.com/osmberlin/osm-traffic-sign-tool/tree/main/packages/traffic-sign-id-field).

## JSON catalogues

For tools without JavaScript (Python, QGIS, wiki scripts) each country's catalogue is also available as JSON: `dist/data/<COUNTRY>.json`, importable as `@osm-traffic-signs/converter/data/DE.json`. It holds `country`, the package `version`, the sign configs in `signs` (the same objects as `countryDefinitions`) and the sign pairs in `relations` (see `getSignRelation()`).

## SVG assets / Vite lazy loading

Bundled traffic-sign SVGs ship as separate subpath exports. For runtime loading in Vite (or similar bundlers), prefer lazy APIs so only the SVGs you actually render are fetched.

| Use case                                   | Import                                                                                                                                                    |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Recommended** — load one sign at runtime | `loadTrafficSignSvg('DE', sign)` from the main entry, or `import { SvgLoadersDE } from '@osm-traffic-signs/converter/data-svgs/DE/loaders'`               |
| Check whether a bundled SVG exists         | `hasBundledSvg` from the main entry                                                                                                                       |
| Eager namespace (legacy)                   | `import { SvgsDE } from '@osm-traffic-signs/converter/data-svgs/eager'`                                                                                   |
| Single static SVG                          | `import x from '@osm-traffic-signs/converter/data-svgs/DE/svgs/DE_274_30.svg'` or `import { DE_274_30 } from '@osm-traffic-signs/converter/data-svgs/DE'` |

```ts
import { hasBundledSvg, loadTrafficSignSvg } from '@osm-traffic-signs/converter'

if (hasBundledSvg('DE', sign)) {
  const svgUrl = await loadTrafficSignSvg('DE', sign)
}
```

**Vite pitfall:** Do not import eager SVG namespaces from `@osm-traffic-signs/converter/data-svgs/eager` (or the old combined root barrel) unless you intend to bundle every SVG for that country. The root `@osm-traffic-signs/converter/data-svgs` entry exports loader maps only.

Per-country loaders are the documented default for direct map access:

```ts
import { SvgLoadersDE } from '@osm-traffic-signs/converter/data-svgs/DE/loaders'

const loader = SvgLoadersDE['DE_274__30__']
const { default: svgUrl } = loader ? await loader() : { default: undefined }
```

## Licence: GNU AGPLv3

[LICENCE](https://github.com/osmberlin/osm-traffic-sign-tool/blob/main/LICENSE)
