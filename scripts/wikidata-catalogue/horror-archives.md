# Horror archives

Batch 7 adds 1,423 features from 1961–2025. It is a fixed selection independent of the weekly import. It includes genre crossovers. A catalogue card records a film's identity and points to sources. Links can lead to articles, distributor listings or databases and do not imply streaming availability.

## Selection

Start with the unplaced feature candidates from the previous round. The title index screen requires a movie of at least 60 minutes classified as horror. Compare normalized titles, alternate names, IMDb IDs and nearby years with earlier records. Check the remaining candidates against independent sources.

* For review indexes, match the film title and year embedded in an article's path. Use the year attached to the film, not the article publication date. Restrict matches to film entries and omit short film reviews. The indexes include Movies & Mania, HorrorNews, PopHorror, Heaven of Horror and Grave Noise Media.
* For film listings use structured film credits, title and release dates or dated title paths. Sources include Moviefone, OFDb, MovieMeter, Rotten Tomatoes, Screambox and Uncork’d Entertainment. For an undated Screambox entry require matching title, director and running time. A search result with the same title alone is insufficient.
* Cross-check MovieLens references by IMDb ID, title, year and horror genre and look for the title in another index. When other films share a title within two years, keep links with corroborating director credits or ID matches. Use only confirmed director names. No country is inferred from language or distributor. Links matched by index can still need editorial corrections.

The 1,956 links are selected references. They are not a complete list of articles or a guarantee that every URL will remain accessible. External reviews are not counted as Horror Aesthetic reviews. No review text, artwork, ratings, tags or viewer information is included.

[MovieLens latest](https://grouplens.org/datasets/movielens/latest/) was used for cross-checks. See the [usage conditions](https://files.grouplens.org/datasets/movielens/ml-latest-README.html) and F. Maxwell Harper and Joseph A. Konstan, 2015, [The MovieLens Datasets: History and Context](https://doi.org/10.1145/2827872), ACM Transactions on Interactive Intelligent Systems 5(4), article 19. Review permissions before commercial use.

## Layout and checks

The reference map in `data/global-films.json` is keyed by a stable `ref-tt…` identifier. Store pairs of source code and path. The shared URL builder restricts hosts and path shapes. Catalogue metadata position 11 contains the list of references. One film can appear in several source filters while keeping a single diary ID.

Run `node scripts/build-catalogue.mjs --check` and `node scripts/catalogue-coverage.mjs`. The builder checks URLs, source identity, format, duplicate links and unused entries. The world-catalogue Playwright tests exercise the site and web app filters and diary persistence.
