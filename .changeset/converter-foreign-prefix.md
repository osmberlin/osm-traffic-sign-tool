---
'@osm-traffic-signs/converter': patch
---

`signsToTrafficSignTagValue` keeps the prefix of a sign from another country. `ES:R101` plus `240` is `ES:R101;DE:240` and no longer `DE:ES:R101;240`.
