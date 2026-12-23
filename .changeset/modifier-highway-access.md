---
'@osm-traffic-signs/converter': patch
---

Supplementary signs no longer suggest tags that do not fit their main sign:

- `DE:267,1022-10` and `DE:250,1022-10` no longer suggest `highway=footway`. "Radfahrer frei" only suggests it when it stands alone.
- `DE:331.1,1026-36` no longer gives `access=agricultural`. An exception opens `access` only when it stands alone or next to the sign of a foot, cycle or bridle path such as `DE:240`.
