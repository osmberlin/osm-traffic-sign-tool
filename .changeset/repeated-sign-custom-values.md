---
'@osm-traffic-signs/converter': patch
---

`trafficSignTagToSigns` keeps every custom value when the same sign appears more than once, for example `DE:437[Heinrich-Schicht-Straße];437[Bockhackerstraße]`. Before, the last value replaced the earlier ones. Each part of a tag value now parses as if it stood alone, so a repeated sign also keeps its own `svgName` and redirect info, and `DE:262-7.5;262` recognizes both signs.
