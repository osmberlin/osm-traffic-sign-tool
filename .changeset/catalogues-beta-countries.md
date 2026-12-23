---
'@osm-traffic-signs/converter': minor
---

Corrects the catalogues of Austria, Australia, Belgium, Brazil, Canada, France, Italy and Poland:

- Signs no longer recommend the tags of the row above in the wiki table, placeholders such as `xx%` or leftovers of wiki templates.
- Stop and give way signs recommend `highway=stop` and `highway=give_way`. No parking and no stopping signs recommend `parking:<side>:restriction`.
- Limits use the value on the sign: `FR:B13[19]` is `maxweightrating=19`, `AT:52.10a[50]` is `maxspeed=50`.
- When the wiki lists alternatives, the usual one is recommended and the others are optional tags. `signsToOptionalTags` returns all of them, as a list when a key has several values.
- Brazilian signs got the tags that were missing, Polish signs too.
- Wrong ids are corrected, and most old ids redirect to the new ones: `AU:R4-212__2` is `AU:R4-212[40]`, `BR:A-6a` is `BR:A-6`, `PL:zone30` is `PL:B-43`, `FR:zone30` is `FR:B30[30]`. `BE:(` is now `BE:F101a`, `AU:frameless_120px` is `AU:R6-240n` and `PL:A-3,T-5` is read as two signs.
- The exported presets changed with them: `sharedParkingRestrictionRecommendation` returns `parking:right:restriction` instead of `no_parking=yes`.
- Austrian supplementary signs (`AT:54…`) are modifiers and join their main sign with a comma.
