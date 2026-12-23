---
'@osm-traffic-signs/id-field': patch
---

The field no longer changes tags by accident:

- When several features with different `traffic_sign` values are selected, it shows "Multiple values" and cannot be edited. Before, adding a sign replaced the values of all of them.
- Focus and blur of a value input write nothing without an edit. Before, `DE:274` became `DE:274[47]`.

New translation key: `traffic_sign_field.multiple_values`.
