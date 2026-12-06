# ISSUE. v2.1.0

Personal comic reader, hosted on GitHub Pages. Import your own CBZ, ZIP, PDF or images manually. No automatic cover fetching, external reading providers, metadata descriptions or background downloads.

## Issue numbering
- Existing series numbers and IDs are preserved.
- Absolute Universe numbers are extended automatically from confirmed manual imports, including numbers beyond the original catalog.
- A number-only GCD lookup runs when the app is opened, at most once per 24 hours. It accepts only an unambiguous English US series with the correct title and start year and plain positive integer issue descriptors. Existing numbers are never removed. GCD metadata is credited to Grand Comics Database (https://www.comics.org/), CC BY-SA 4.0.
- If the GCD endpoint rejects browser requests or is unavailable, the local catalog and manual imports remain usable. Live GCD lookup has not been verified.
- Covers can be supplied manually using the cover field of catalog.js; no artwork is fetched automatically.

## Data and reading
Existing localStorage issue-progress and issue-meta, and IndexedDB issue-library / files are unchanged. Number extensions are stored separately under issue-numbers. The PWA service worker updates only application cache. The existing reader, progress, favorites, backup and import features remain. PDF opens in a device viewer; CBR is unsupported. JSZip is loaded from jsDelivr and cached for offline use.

## Deployment
Deploy main / root with GitHub Pages. Refresh the installed app after deployment.
