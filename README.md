# ISSUE. v3.1.0 — Ultimate Universe

Personal comic reader for the original Earth-1610 Ultimate Marvel imprint (2000–2015), including the 2014 relaunch titles and the 2015 Ultimate End finale. Not the 2023 Earth-6160 reboot. The catalog contains 76 series/special groups and 709 issue entries, based on the publication lists linked below. It includes annuals, miniseries, one-shots, special numbering and selected related titles such as Spider-Men and Hunger. It is not a verified exhaustive list of every Earth-616 crossover, variant or promotional edition. No comic pages or cover images are bundled.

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

## Deployment
GitHub Pages, main / root. Refresh after deployment. Application shell cache: issue-v3.1.0. Browser testing and live deployment verification remain outstanding.
