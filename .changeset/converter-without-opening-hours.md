---
'@osm-traffic-signs/converter': minor
---

Times such as `1040-30[6-18]` are formatted without the `opening_hours` library, so the browser entry for the iD field is about 115 KB (gzip) smaller. Times next to holidays are formatted too: `Su,PH 6-18` is `Su,PH 06:00-18:00` in conditional tags. Only `validateConditionalOpeningHours` still uses the library.

`countries` no longer loads the catalogues.
