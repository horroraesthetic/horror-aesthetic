# World cinema additions, 2 January 2027

Batch 8 contains 100 titles from 24 production countries, counting each co-production once. The selection covers 1970–2026 and includes horror hybrids and documentaries about the genre. It adds 51 features, 37 shorts and 12 TV films. The grouped catalogue grew from 21,448 to 21,548 films.

## Sources and selection

* [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) (CC0) supplies 42 entries. Each QID links to its record. Match film type, IMDb ID, title, first release year, director and production country using P31, P345, labels and P1476, P577, P57 and P495. Keep available Letterboxd IDs from P6127.
* [Open Media Database contributors](https://www.omdb.org/en/us/content/Help:DataDownload) supply 58 entries under [CC BY 2.0 DE](https://creativecommons.org/licenses/by/2.0/de/). The number following omdb- identifies each record at https://www.omdb.org/en/us/movie/ followed by the number. Use movie names and aliases, dates, links, horror category, countries and director credits. Transformations include selecting display names, normalizing punctuation, extracting years, combining credits and mapping country codes.
* Cross-check identifiers, alternate titles, years, film types, horror classification, running times and directors against the IMDb title and credit indexes. Require a movie of at least 60 minutes for the feature filter. TV films have their own category. Exclude ambiguous identifiers, candidates held for review, undated title conflicts and normalized title collisions within two years. Check Russian titles separately. Some Russian names are editorial translations or transliterations for search. The source titles remain searchable.
* No posters, ratings or review text are imported. Existing diary IDs stay unchanged. These additions are independent of the weekly import.

## Verification

Run `node scripts/build-catalogue.mjs --check` and `node scripts/catalogue-coverage.mjs`. The world-catalogue Playwright tests exercise `catalogue/?batch=8` and `app/#catalogue/batch=8`, the three format filters, Russian title search and a source link.
