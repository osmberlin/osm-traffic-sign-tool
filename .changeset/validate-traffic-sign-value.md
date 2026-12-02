---
'@osm-traffic-signs/converter': minor
---

New `validateTrafficSignValue(value, countryPrefix)` checks a raw `traffic_sign` value. It returns findings with stable codes, their position in the value and a fix each, plus two suggestions for the whole value. `suggestion` only applies `safe` fixes (a pasted key, whitespace, empty parts, a missing, malformed, lowercase or repeated country prefix, a supplementary sign after `;`, `no` → `none`) and never drops a sign, so tools can apply it automatically. `confirmSuggestion` also applies fixes a person should confirm, like `274[30]` → `274-30`, `"Kfz frei"` → `"Kfz-Verkehr frei"` or dropping `none` next to signs. Warnings without a fix flag unknown signs, duplicate signs, a foreign country prefix, an unclosed `[` or `"`, supplementary signs without a main sign and signs with several supplementary signs.

The new entry `@osm-traffic-signs/converter/validate` offers `validateTrafficSignValueWithCatalogue` and `trafficSignTagToSignsWithCatalogue`, which take the catalogue as an argument and import none, so editors only load the countries they need. `trafficSignTagToSigns` now caches its lookup per catalogue instead of rebuilding it on every call.
