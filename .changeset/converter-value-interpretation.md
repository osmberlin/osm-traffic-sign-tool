---
'@osm-traffic-signs/converter': patch
---

Fixes how `traffic_sign` values are read and turned into tags:

- Exceptions no longer depend on their order. `DE:260,1026-32,1020-30` is `bus=yes` and not `bus=yes;destination`, and an exception is not listed twice.
- An unknown sign after `;` is a sign of its own and no longer a supplementary sign of the one before. The written value keeps the `;`.
- A value on a supplementary sign keeps its condition. `DE:253,1053-33[12]` is `hgv:conditional=no @ (maxweightrating>12)`.
- Conditions of several signs are all kept, for example `maxspeed:conditional=30 @ (22:00-06:00); 50 @ (06:00-22:00)`.
- Numbers in tags are valid. `DE:262[7,5]` is `maxweight=7.5` and `DE:108[10%]` is `incline=-10%`.
- Time ranges with minutes on one side, such as `6-18:15`, are read.
- The country prefix is found in any case and only removed at the start of a sign. Free text such as `437[Straße am Ende: 5]` stays complete.
- Signs with `traffic_sign` in their id, such as `AU:Australian_traffic_signal`, are recognized.
- `validateTrafficSignValue` no longer suggests the example value of the catalogue for `DE:274[]`.
