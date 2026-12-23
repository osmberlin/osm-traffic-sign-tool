---
'osm-traffic-sign-tool': patch
---

Fixes in the tool:

- A sign that is selected twice, such as "Radfahrer frei" for two main signs, can be edited, moved and removed on its own. Pasting such a value keeps both.
- Value inputs keep the focus while typing, and accept a decimal comma.
- A broken link, blocked browser storage or a failed image no longer replaces the page with an error or leaves empty tiles.
- Ctrl+K opens the search on Windows and Linux.
- Buttons and inputs have names for screen readers, and the last English texts are translated.
