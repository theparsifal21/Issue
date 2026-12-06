# ISSUE. v2.0.1
Personal comic reader. Static files only: deploy by uploading everything in this folder to the root of your `Issue` repo (Settings > Pages > Deploy from branch > main / root). All paths are relative, so it works under `/Issue/`.

## Your existing data
v1 storage is untouched: localStorage `issue-progress`, IndexedDB `issue-library` v1 / store `files`. New state (favourites, statuses, preferences, import dates) is in a new key, `issue-meta`. The service worker only manages Cache Storage and never touches IndexedDB.

## Changelog 2.0.1
- New editorial dark UI per the spec palette; collapsible sidebar (desktop), bottom tab bar with safe-area support (mobile).
- Home: featured banner, continue reading, library, recently imported, recommendations (same publisher/genre, no AI).
- Discover, Library (grid/list, search, publisher/genre/year/status filters, 4 sorts, favourites, 5 statuses), Reading history, Downloads, Settings.
- Series pages with metadata, status, favourite, issue grid/list, local availability.
- Reader: single, double (spreads shown alone), vertical scroll (progress follows the visible page), LTR/RTL, fit width/height/original, zoom, brightness, fullscreen, page slider, prev/next issue, auto-hiding controls, keyboard and swipe. Page URLs are created on demand and revoked.
- Bulk import with filename detection and manual correction; natural page sorting.
- Provider architecture (`providers.js`) with consistent interface and error handling; metadata and reading providers kept separate.
- JSON backup/restore, cache clear vs. file deletion (confirmed), storage usage.
- Service worker: versioned cache, no forced takeover, "Update available" prompt, PNG icons.

## Not done / limitations (honest list)
- **No online reading.** BatCave is an external link only; I did not verify its terms or any API, so nothing is scraped.
- **Comic Vine / Metron** providers call a Cloudflare Worker you set in Settings, but **the Worker source is not included**, so they show as unavailable.
- **No cover artwork** is bundled; covers are typographic until you put authorized URLs in `catalog.js` (`cover`).
- **No reading orders**, no annuals/specials entries (no verified metadata).
- Catalog writers/artists and the #150-160 numbering should be checked against Marvel/GCD.
- **PDF** opens in the device viewer, not in the reader. **CBR** unsupported.
- CBZ decoding needs JSZip from jsDelivr (cached after first online load).
- Backups exclude imported files. "Recently added" lists imports only.

## Tested / not tested
Tested (headless Chromium, desktop + 390px): all routes load without JS errors, v1 progress preserved, image import, reading, progress saved, scroll mode.
**Not tested:** CBZ/ZIP (CDN unreachable here), PDF, double-page spreads, offline use, service-worker update flow, PWA install, real devices, GitHub Pages hosting.

## Review patch
Fixed completed issues appearing in Continue Reading, scoped cache clearing, added confirmation before bulk replacement, validated issue routes and corrected reader button direction. Syntax checked with Node; browser behavior not independently retested.
