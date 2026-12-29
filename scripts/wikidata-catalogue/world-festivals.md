# International festival programmes

Batch 5 is a fixed selection independent of the weekly import. The festival filter also includes earlier films that could be matched to the following public archives.

* [H. P. Lovecraft Film Festival](https://hplfilmfestival.com/films) lists individual films. Its year is the film year, which may differ from the screening date.
* [Bucheon International Fantastic Film Festival](https://www.bifan.kr/eng/bifan/history_program_list.asp?sc_year=2020) lists annual programmes from 1997 through 2026.
* [FilmQuest](https://www.filmquestfest.com/archives/) includes short film programme pages and older printed guides. Only accept printed titles with a matching director on the same page. Skip screenplay entries.
* [Blood in the Snow](https://bloodinthesnow.ca/) publishes Canadian lineups by year.
* [Portland Horror Film Festival](https://portlandhorrorfilmfestival.com/films/) provides individual film pages.
* [New York City Horror Film Festival](https://nychorrorfest.com/past-festivals/) includes past award selections.

A programme can include fantasy, science fiction and other genres. For new films, cross-check horror classification, director, title, type and year against the IMDb title and credit indexes. Include horror crossovers. Match the festival year to the release year or the following year. Skip ambiguous matches, conflicting identifiers and nearby or undated title collisions with the existing catalogue. Keep festival spellings. Do not infer production countries from screening locations or republish images, descriptions or reviews. Programme links indicate a match in the archive and make no claim of premiere status or complete coverage.

Each new source ID is `fest-` followed by the film's IMDb ID. Earlier films retain their existing IDs. The `programmes` map in `data/global-films.json` stores one tuple per confirmed festival and film, with festival key, year and source path or programme number. The builder checks source IDs and years and writes these tuples into metadata slot 10. The shared URL builder limits links to known official hosts. Screamfest paths remain in slot 9. Use `node scripts/build-catalogue.mjs --check`, `node scripts/catalogue-coverage.mjs` and the world-catalogue Playwright tests to check the published index, filters and diary.
