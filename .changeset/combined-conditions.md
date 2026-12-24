---
'@osm-traffic-signs/converter': minor
---

Signs with several supplementary signs get correct conditional tags:

- A ban with a condition only gives the conditional tag. `DE:260,1040-31[08-11,16-18]` is `motor_vehicle:conditional=no @ (08:00-11:00,16:00-18:00)`, without `motor_vehicle=no`.
- Conditions and exceptions are combined. `DE:253,1053-33,1026-35` is `hgv:conditional=delivery @ (maxweightrating>7.5)`.
- Several conditions are joined with `AND`, several times and several vehicle classes are alternatives. `DE:260,1040-30[6-9],1040-30[16-18]` is `motor_vehicle:conditional=no @ (06:00-09:00); no @ (16:00-18:00)`. Keys such as `maxspeed:conditional:conditional` no longer occur.
- A time below "Lieferverkehr frei" limits the deliveries. `DE:242.1,1026-35,1040-30[7-11]` is `access:conditional=delivery @ (07:00-11:00)`. Exceptions that always apply are repeated: `destination;delivery @ (07:00-11:00)`.
- A time below exceptions with tags of their own limits those tags, when the main sign is no ban. `DE:242.1,1022-10,1040-30[18-10]` is `bicycle:conditional=yes @ (18:00-10:00)`, without `bicycle=yes`.
- Several exceptions of a limit are all kept. `DE:262[7.5],1020-30,1026-36` is `maxweight:conditional=none @ (destination); none @ (agricultural)`.
