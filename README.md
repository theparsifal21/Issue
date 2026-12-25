# ISSUE. v3.10.1 — Ultimate Marvel & Amalgam Comics

Personal comic reader for the original Earth-1610 Ultimate Marvel imprint (2000–2015), including the 2014 relaunch titles and the 2015 Ultimate End finale. Not the 2023 Earth-6160 reboot. The catalog contains 76 series/special groups and 710 issue entries, based on the publication lists linked below. It includes annuals, miniseries, one-shots, special numbering and selected related titles such as Spider-Men and Hunger. It is not a verified exhaustive list of every Earth-616 crossover, variant or promotional edition. No comic pages or cover images are bundled.

## Amalgam Comics

The original 76 Ultimate Marvel catalog groups and 710 issue entries remain unchanged. Added 24 Amalgam one-shots (12 from April 1996 and 12 from June 1997), plus 3 related four-issue crossover miniseries (DC vs. Marvel, DC Marvel All Access and Unlimited Access). Total: 103 catalog groups and 746 issue entries. Home groups the two Amalgam waves and related crossovers separately; Discover and Library have universe filters.

Place Amalgam series directly alongside your Ultimate series in the same series/ root, for example:

    series/
      Ultimate Vision/
      Legends of the Dark Claw/
        Legends of the Dark Claw 001/
          000.jpg
      Spider-Boy/
        Spider-Boy 001/
          000.jpg
      DC vs Marvel/
        DC vs Marvel 001/
          000.jpg

Use Windows-safe folder names (omit colons); one-shots also support images directly inside their title folder. Do not put an additional Amalgam subfolder inside series/. A separate Google Drive series root can be connected if desired. Amalgam cards have text placeholders until cover images are supplied; no comic images are bundled.

References: https://en.wikipedia.org/wiki/List_of_Amalgam_Comics_publications and https://www.comics.org/brand_group/507/?display=list and https://crushingkrisis.com/crushing-comics-guide-collecting-dc-comic-books/complete-guide-to-dc-elseworlds-infinite-earths-alternate-realities/

## Simplified folder names

The original titles and the shortened names with "Comics" removed are both supported, including Ultimate Miles Morales (2014–2015). Existing catalog IDs, covers and progress remain unchanged. Preserve years or volume labels when titles overlap: Ultimate Spider-Man (2009), Ultimate Spider-Man (2011), Ultimate X-Men (2011), Ultimate Iron Man (2012). The original bare title is matched to its original series if the competing volumes are explicitly present under distinct names; otherwise ambiguous folders are reported and skipped. For a partial library use explicit year labels on ambiguous original titles as well (2000 Spider-Man, 2001 X-Men, 2005 Iron Man). Do not merge issue folders from different volumes. Both local browser and Google Drive scans use the same matcher. The original 677-folder template and a simulated renamed template using the years above passed local indexing tests.

## Prepared folder structure

The supplied ISSUE-series-folder-structure.zip contains 58 series folders and 677 issue folders under series/. The matching reference is folder-layout.json. All 677 paths were tested with synthetic page files in the browser indexer; names match the catalog, including Ultimate Six #0 (added for compatibility with the supplied structure), Ultimate Vision #0, Cataclysm #0.1, the X-Men Wizard Special #1/2, and year-labelled Spider-Man volumes. The remaining catalog entries are preserved; they are not present in the supplied template. The separate extras/ folder is not indexed. Put image files in the numbered issue folders and select only series/. Empty local folders are not marked available; Google Drive indexes issue folder names and checks for readable pages when an issue is opened. Do not upload empty placeholders expecting readable comics. Original files and progress are untouched.

## Local PC library in the browser

Open ISSUE on GitHub Pages in Chrome or Edge, then Settings > Local library > Select series folder. Choose the existing series directory on your PC. Use the compatible folder picker if the primary picker is unavailable. The folder is indexed without transferring images, copying them into browser storage, or changing files. Local comics are preferred to Google Drive if both are available (previously saved imported issues take precedence). Pages are read only when opening an issue. The selected folder is held in memory: select it again after reloading. Rescan refreshes a directory handle, or select again with the compatible picker. The local library works independently of Google authentication. Reading progress uses the existing browser storage. The existing Python localhost launcher remains optional.

## Private Google Drive library (no running PC required)

Upload only files you are authorized to store to one or more private Drive folders named series. Keep the existing series/title/issue/images structure. One large account is supported, or split whole series across three accounts. Share each secondary account's series folder privately with your main account as Viewer. Do not transfer ownership or publicly share.

1. In https://console.cloud.google.com/ create a project, enable the Google Drive API, and set up Google Auth Platform (Branding, Audience, Data Access).
2. For personal testing choose External, add your own Google account as a test user, and configure the scope https://www.googleapis.com/auth/drive.readonly. This is a restricted read-only scope that allows reading all files your account can access; ISSUE only scans the folder you choose. Do not distribute this unverified client to other users. Google may require verification for broader use.
3. Create an OAuth client of type Web application. Set Authorized JavaScript origins to https://theparsifal21.github.io (no /Issue/ path). Do not use or disclose a client secret.
4. Open ISSUE Settings > Libraries > Private Google Drive. Enter the OAuth client ID and one private series folder URL per line (up to 20). Sign in with the main account that can view every folder. Connect & scan, sign in, and authorize. Use Rescan after uploading additional folders.
5. The app scans folders and issue numbers, and downloads only the selected issue's page images into the reader. Access tokens and indexed Drive file IDs stay in memory, and private pages are not saved to GitHub or service-worker cache. OAuth client ID and selected root folder IDs stay in browser storage. Reconnect after session expiry or reload. Disconnect revokes the active token.
6. Ambiguous series folders are skipped, rather than incorrectly matched. Include publication year in ambiguous titles, e.g. Ultimate Comics Spider-Man (2009) and Ultimate Comics Spider-Man (2011). The Settings report lists inaccessible folders, skipped series and duplicate issue conflicts. Identical folder IDs are deduplicated; conflicting copies of an issue are skipped until resolved. An inaccessible root does not prevent other roots from being indexed. No automatic uploads or downloads of entire collections.

The implementation has not been tested with a live Google OAuth client. No cloud backend or client secret is needed.

## Read your existing series folder privately (Windows)

No in-app uploader, no renaming, no conversion, no public comic uploads. Download or clone this repository to your PC. Install Python 3.9 or later if needed. Open a terminal in the extracted ISSUE folder and run:

    py -3 serve_library.py "C:\Users\YOURNAME\Downloads\ultimate\series"

Replace the example path with your actual series folder. Alternatively put the series folder inside the local ISSUE folder and run:

    py -3 serve_library.py

The server opens http://127.0.0.1:8765/ and is accessible only on your computer. Leave the terminal open while reading. Press Ctrl+C to stop it. Restart after changing files. GitHub Pages cannot see your PC's files, and the public site remains separate.

Expected layout:

    series/
      Ultimate Vision/
        Ultimate Vision 000/
          Ultimate Vision 000-000.jpg
          Ultimate Vision 000-001.jpg
        Ultimate Vision 001/

The indexer recognizes catalog titles, case and punctuation differences, issue numbers including #0 and decimals, and natural page order. Supported images: JPG, JPEG, PNG, WebP, GIF, AVIF. It does not modify the source folder. The indexer uses series-catalog.json, a snapshot of the 76-title catalog. Only unambiguous series/issue matches are loaded. Ambiguous or unknown folders, duplicates and missing issues are listed in series-report.json. To resolve ambiguous folders, create series-map.json in the ISSUE folder, e.g.:

    {"Ultimate Comics Spider-Man 2009": "ucs", "Ultimate Comics Spider-Man 2011": "ucsm-miles"}

Use exact folder names on the left and catalog IDs on the right. To inspect without starting the server, add --check.

Localhost and GitHub Pages have separate browser storage. Transfer reading progress through Settings > Export JSON on the old site and Import JSON on the local site. Existing imported comic files are not included in that backup and are not deleted.

The private series folder and reports are ignored by Git. Do not publish copyrighted comic pages to public GitHub without permission. The optional issues.js manifest for authorized hosted files under comics/ remains supported on the public site.

Existing Ultimate Spider-Man IDs (usm and ucs), progress and imported files are preserved. Other comics are removed from the visible catalog, not erased from browser storage. Backup exports progress and metadata, not imported files.

## References
- https://www.thepopverse.com/marvel-comics-ultimate-universe-reading-guide
- https://en.wikipedia.org/wiki/List_of_Ultimate_Marvel_publications
- https://www.marvel.com/comics/series

## Backup and restore
Backup exports include reading progress and metadata, not comic page files. Imports are validated and merged safely: missing entries are restored, newer reading progress takes priority, and existing favourites, statuses, library selections and preferences are preserved when a backup contains conflicting values. Invalid backup structures are rejected. Export format version: 3.9.2.

## Deployment
GitHub Pages, main / root. Refresh after deployment. Application shell cache: issue-v3.9.2. Browser testing and live deployment verification remain outstanding.


## Public Google Drive image library

ISSUE can read issue-page images from a publicly shared Google Drive folder. Set the folder to **Anyone with the link · Viewer**, enable the Google Drive API in Google Cloud, and create an API key restricted to the Drive API and the deployed website's HTTP referrer. Add that key to `drive-public-config.js`; the supplied folder ID is already configured there. The folder should contain series folders, issue folders, then image files (JPG, PNG, WEBP, GIF or AVIF). The public library is read-only and does not change collection progress or backup data. The API key is visible in the frontend, so HTTP-referrer and API restrictions are required.


## Cross-device sync (Firebase)

ISSUE uses Firebase Authentication (Google) and Cloud Firestore to sync reading progress, favourites, series statuses, library selections, and reading preferences. Comic files remain in their existing local or Google Drive storage and are not uploaded to Firestore.

### Firebase setup

1. Enable Google as an Authentication provider in Firebase Authentication.
2. Create a Cloud Firestore database.
3. In Firebase Authentication settings, add `theparsifal21.github.io` to Authorized domains.
4. Publish the contents of `firestore.rules` in the Firestore Rules tab.
5. Keep `firebase-config.js` populated with the Firebase web app configuration for this project.

Each signed-in user can read and write only their own `users/{uid}/appData/state` document. First sign-in merges local and cloud progress by the newest progress timestamp; missing collection settings are restored without blindly replacing existing local values.
