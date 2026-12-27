# World catalogue additions, 2026-12-27

This batch adds 1,393 film identities from 68 countries and territories, including shorts and television films. The public counter went from 12,726 to 14,119. It includes updates.json and groups alternate entries. Use `node scripts/catalogue-coverage.mjs` to see the same counts as the catalogue. Review and poster work is tracked independently.

## Sources and checks

* Facts come from [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) under CC0. Each film in data/world-catalogue.json has a QID. The arrivals.films map stores the IMDb ID when available and a source marker per QID.
* Markers beginning with wd: refer to a genre (P136). The wd-description marker denotes a genre term in a Wikidata description. Other markers give the language and Wikipedia category used for discovery. For instance, en-American_slasher_films means [this category](https://en.wikipedia.org/wiki/Category:American_slasher_films). These candidates also required genre evidence in the introduction in that language and a film identifier. No article text or artwork was imported.
* Fetch facts with arrivals.rq in batches of up to 160 QIDs. Use the earliest listed release year (P577), director labels (P57), countries of origin (P495), genres in the existing facet vocabulary (P136), titles and original title (P1476). Keep P6127 as a Letterboxd link when available. Skip missing credits, future releases, conflicting external IDs and ambiguous matches.
* Compare QIDs, IMDb and Letterboxd identifiers with the existing catalogue and earlier candidates. Check normalized English, Russian and original titles against undated records and years within one year of release. This is a conservative filter. Titles can still have multiple festival dates or localizations.
* Build with `node scripts/build-catalogue.mjs`. An arrival must keep its own wd ID. Its metadata flag powers the recently added filter on the site and in the app. Preserve prior arrival IDs when extending the source map so old diary links and undated matches remain stable. Weekly discovery is independent and checks these IMDb IDs too.
