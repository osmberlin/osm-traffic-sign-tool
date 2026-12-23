---
'@osm-traffic-signs/converter': patch
---

Corrects the German catalogue:

- `DE:205` recommends `highway=give_way` on the node.
- `DE:201-50`, `201-51`, `720` and `721` recommend their tags on the node instead of the way.
- `DE:277` works with conditions. `DE:277,1053-33` is `overtaking:hgv:conditional=no @ (maxweightrating>7.5)`.
- `DE:1020-31` counts as an exception for `destination`.
- The old numbers `DE:256` and `DE:258` redirect to `257-50` and `257-51`.
- Names and texts of about 20 signs are corrected, for example "Zeitliche Beschränkung" and "Parkhaus, Parkgarage" (`314-50`).
