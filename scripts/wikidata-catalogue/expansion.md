# World catalogue additions, 2026-12-28

The second batch adds 2,685 films from 102 countries and territories. The grouped catalogue grew from 14,119 to 16,804. This includes mixed genres, short films and TV films. It is an open-ended catalogue. Release dates, credits, genre labels and external links vary by source.

## Sources and processing

* [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) (CC0) supplies 2,517 film identities. Read labels, original titles, dates, directors, countries, genre and format from P1476, P577, P57, P495, P136 and P31, and external IDs from P345 and P6127.
* [Open Media Database contributors](https://www.omdb.org/en/us/content/Help:DataDownload) ([CC BY 2.0 DE](https://creativecommons.org/licenses/by/2.0/de/)) supply 168 further films and director credits for 70 Wikidata films. Adaptations include label selection, date truncation, combining credits, normalization and mapping countries and genres to the site's vocabulary. The last field identifies the source at https://www.omdb.org/en/us/movie/ followed by the numeric ID.
* Cross-check horror candidates against IMDb identifiers, release years and alternate titles. Compare IDs and normalized English, Russian and original titles against the existing catalogue, including undated records and neighboring release years. Keep the original title where no English title is available. The archive scan also checks Wikidata horror genres directly. Ambiguous matches can be held for review. Only confirmed format tags are displayed. No review text, artwork or viewer data is included.
* In data/global-films.json the film columns are source ID, display title, Russian title, release year, directors, localized directors, country IDs, genre IDs, original title, Letterboxd slug, IMDb ID and Open Media Database ID. The formats map can also label older entries. An empty field means unknown or redundant. Each addition requires a country and either a director or a Letterboxd link.

## Maintenance

Run `node scripts/build-catalogue.mjs` and `node scripts/catalogue-coverage.mjs`. Public metadata positions 6, 7 and 8 store batch number, format and Open Media Database credit. Batch 3 groups weekly imports.

Run `python3 scripts/wikidata_refresh.py` for a dry run. The Monday job checks recent releases first, then a rotating window of up to 100 missing historical Wikidata IDs. It holds back known conflicts, future dates, incomplete credits and possible duplicates. The combined cap stays at 25 accepted records per run. Failure of archive discovery alone does not block the recent release query.
