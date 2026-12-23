---
'@osm-traffic-signs/converter': patch
---

`getSignWithRedirects` and `getRedirectsForSign` no longer rebuild the catalogue on every call and are more than a hundred times faster. `hasBundledSvg` and `isSignSvgUnavailable` no longer pull one chunk per SVG of every country into a bundle.
