---
'@osm-traffic-signs/converter': patch
---

France: `trafficSignTagToSigns` recognizes the signs C4a, C4b, B14, B25, B30, B33 and B43 with any value in brackets, for example `FR:C4a[70]` or `FR:B14[35]`, and the tag recommendations use that value (`recommended_speed=70`, `maxspeed=35`, `minspeed`). Before, only values with their own catalogue entry were recognized.
