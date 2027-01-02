/* Export the homepage film registry and match it to the published review archive. */
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { programmeURL, referenceURL } from '../film-library.js';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const home = read('home.js');
const registry = home.slice(home.indexOf('/* film registry:'), home.indexOf('var REVIEWS='));
const context = {
  window: {},
  a: (ru, en) => ({ru, en}),
};
runInNewContext(registry, context, {timeout: 1000});
runInNewContext(read('reviews-more.js'), context, {timeout: 1000});

const films = new Map(Object.entries(context.F).map(([id, film]) => [
  id, [id, film.n.en, film.n.ru, film.y, '', ''],
]));
for (const {id, film} of context.window.HA_MORE) {
  if (!film) continue;
  const [ru, en, year] = film;
  films.set(id, [id, en, ru, films.get(id)?.[3] ?? year, '', '']);
}
const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, '');
const aliases = new Map();
for (const film of films.values()) {
  for (const title of new Set(film.slice(1, 3))) {
    const key = film[3] + ':' + normalize(title);
    if (!aliases.has(key)) aliases.set(key, new Set());
    aliases.get(key).add(film);
  }
}

const reviews = JSON.parse(read('data/daily.json'));
reviews.sort((a, b) => Number(films.has(b[0])) - Number(films.has(a[0])));
for (const [slug, en, ru, year, director] of reviews) {
  const candidates = new Set([en, ru].filter(Boolean).flatMap(title => [
    ...(aliases.get(year + ':' + normalize(title)) || []),
  ]));
  const film = films.get(slug) ??
    (candidates.size === 1 ? candidates.values().next().value : null);
  if (film && !film[4]) {
    film[4] = slug;
    film[5] = director;
  } else if (!films.has(slug)) {
    films.set(slug, [slug, en, ru || en, Number(year), slug, director]);
  }
}

const themeTitles = new Set();
const themeAliases = new Map();
for (const theme of JSON.parse(read('data/home-themes.json'))) {
  for (const [ru, en, year, homeId] of theme.f) {
    if (homeId) continue;
    const title = en.toLowerCase().replace(/^(the|a|an|la|le|il|el|les|der|die|das|los)\s+/, '')
      .replace(/[^0-9a-zа-я]/g, '') + '|' + year;
    if (themeTitles.has(title)) continue;
    const id = 'x' + themeTitles.size;
    themeTitles.add(title);
    // Theme films can acquire an editorial review under their original diary ID.
    if (films.get(id)?.[4] === id) {
      if (normalize(en) !== normalize(films.get(id)[1]) || (Number(year) && Number(year) !== films.get(id)[3])) {
        throw new Error('Theme review mismatch ' + id);
      }
      // The review may display a new translation. Retain the original title
      // for matching the imported metadata without changing the diary ID.
      if (ru && ru !== films.get(id)[2]) themeAliases.set(id, ru);
      continue;
    }
    films.set(id, [id, en, ru || en, Number(year) || 0, '', '']);
  }
}

const world = JSON.parse(read('data/world-catalogue.json'));
const winter = JSON.parse(read('scripts/winter-titles.json'));
const localWinterIds = new Set(winter.add.map(([id]) => id));
const titleKey = title => normalize(title.replace(/\s*\(\d{4}\)\s*$/, ''));
const keysFor = (...titles) => [...new Set(titles.filter(Boolean).map(titleKey).filter(Boolean))];
const worldTitles = new Map();
const allWorldTitles = new Map();
const arrivals = new Set(Object.keys(world.arrivals?.films || {}));
const supplements = new Set(world.letterboxdAdded || []);
const dated = new Map();
const undated = new Map();
function index(map, key, value) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
}
for (const row of films.values()) {
  // A review can introduce a local title before the import. Keep these records
  // separate even on exact title/year matches (two different films called Virus, 1980).
  if (localWinterIds.has(row[0])) continue;
  for (const key of keysFor(row[1], row[2], themeAliases.get(row[0]))) {
    if (row[3]) index(dated, row[3] + ':' + key, row);
    else index(undated, key, row);
  }
}
for (const [qid, en, ru, , , , , , original] of world.films) {
  // Later additions must not make a legacy undated match ambiguous.
  if (arrivals.has(qid)) continue;
  for (const key of keysFor(en, ru, original)) {
    if (!supplements.has(qid)) index(worldTitles, key, qid);
    index(allWorldTitles, key, qid);
  }
}
const matchingDirector = (existing, en, ru) => existing && [en, ru].some(names =>
  keysFor(...names.split(',')).includes(normalize(existing)));
for (const [qid, en, ru, year, director, directorRu, countries, genres, original] of world.films) {
  const id = 'wd' + qid.slice(1);
  const keys = keysFor(en, ru, original);
  const knownTitles = supplements.has(qid) ? allWorldTitles : worldTitles;
  const sameYear = keys.flatMap(key => [...(dated.get(year + ':' + key) || [])]);
  const adjacentYears = keys.flatMap(key => [year - 1, year + 1]
    .flatMap(y => [...(dated.get(y + ':' + key) || [])]));
  const confirmed = sameYear.filter(row => matchingDirector(row[5], director, directorRu));
  const candidates = new Set(confirmed.length ? confirmed : sameYear.length ? sameYear :
    adjacentYears.filter(row => matchingDirector(row[5], director, directorRu)));
  const reviewedImport = films.get(id);
  if (reviewedImport) candidates.add(reviewedImport);
  const metadata = [qid, countries.map(id => [id, ...world.countries[id]]),
    genres.map(id => [id, ...world.genres[id]]), original, directorRu];
  if (world.letterboxd?.[qid]) metadata.push(world.letterboxd[qid]);
  if (arrivals.has(qid)) {
    metadata[5] ||= '';
    metadata[6] = 1;
  }
  for (const key of arrivals.has(qid) ? [] : keys) {
    if (key.length < 9 || knownTitles.get(key).size !== 1) continue;
    for (const row of undated.get(key) || []) {
      if (!row[6] && keysFor(row[1], row[2]).every(alias => !knownTitles.has(alias) ||
        (knownTitles.get(alias).size === 1 && knownTitles.get(alias).has(qid)))) candidates.add(row);
    }
  }
  const available = [...candidates].filter(row => !row[6]);
  if (!available.length) {
    films.set(id, [id, en, ru || en, year, '', director, metadata]);
  } else {
    for (const row of available) {
      row[3] ||= year;
      row[5] ||= director;
      row[6] = metadata;
    }
  }
}

// Seasonal additions have stable local IDs. Keep editorial records separate
// from the Wikidata import and never manufacture a review, rating or QID.
function originLabels(codes) {
  return codes.map(code => [code, ...world.countries[code]]);
}
for (const [id, en, ru, year, director, codes] of winter.add) {
  const existing = films.get(id);
  if (!id.startsWith('winter-') || (existing && (existing[4] !== id || existing[1] !== en ||
      existing[3] !== year || existing[6]))) throw new Error('Invalid winter film ID ' + id);
  films.set(id, [id, en, ru, year, existing?.[4] || '', director, ['', originLabels(codes), []]]);
}
for (const [id, details] of Object.entries(winter.complete)) {
  const row = films.get(id);
  if (!row) throw new Error('Missing catalogue film ' + id);
  if (details.ru) row[2] = details.ru;
  row[3] ||= details.year;
  row[5] ||= details.director;
  if (details.countries && !row[6]?.[1]?.length) {
    row[6] ??= ['', [], []];
    row[6][1] = originLabels(details.countries);
  }
}

// Reviewed matches for legacy theme cards. Keep their stable diary IDs. Each
// tuple starts with [id, expected title, Wikidata QID]. If a QID is outside
// our regular horror import, its remaining CC0 facts come from Wikidata:
// P577, P57, P495, P136, P1476, Russian director label and P6127 respectively.
// Prefer the weekly import when it gains one of these films in the future.
const bySource = new Map([...films.values()].filter(r => r[6]?.[0]).map(r => [r[6][0],r]));
const recovered = new Set();
for (const [id, expected, qid, year, director, countries, genres, original, directorRu, letterboxd]
  of JSON.parse(read('scripts/catalogue-recovery.json'))) {
  const film = films.get(id);
  if (!film || recovered.has(id) || !/^Q[1-9]\d*$/.test(qid) || normalize(film[1]) !== normalize(expected)) {
    throw new Error('Review the catalogue match for ' + id);
  }
  recovered.add(id);
  const known = bySource.get(qid);
  if (film[6]?.[0] && film[6][0] !== qid) throw new Error('Conflicting film identity ' + id);
  const release = known?.[3] || year;
  if (!Number.isInteger(release) || release < 1880 || (film[3] && film[3] !== release)) {
    throw new Error('Check release year for ' + id);
  }
  film[3] = release;
  film[5] ||= director || known?.[5];
  if (known) film[6] = known[6];
  else {
    film[6] = [qid, originLabels(countries), genres.map(code => [code, ...world.genres[code]]), original, directorRu];
    if (letterboxd) film[6].push(letterboxd);
  }
}

for (const qid of arrivals) {
  if (films.get('wd' + qid.slice(1))?.[6]?.[0] !== qid) {
    throw new Error('Review new film identity ' + qid);
  }
}
// These additions have already been matched against the legacy cards. Keep
// their IDs stable when new reviews are published or weekly imports run.
const expansion = JSON.parse(read('data/global-films.json'));
const origin = {...expansion.countries, ...world.countries};
const imdbIds = new Set([...Object.values(world.weeklyImports || {}).map(row => row.imdb),
  ...Object.values(world.arrivals?.films || {}).map(row => row[0]), ...Object.values(world.excludedImports || {})]);
const referenceSources = new Set(Object.keys(expansion.references));
const usedReferences = new Set();
const slugs = new Set(Object.values(world.letterboxd || {}));
for (const [source, en, ru, year, director, directorRu, countries, genres, original, slug, imdb, omdb, batch = 2] of expansion.films) {
  const id = source.startsWith('Q') ? 'wd' + source.slice(1) : source;
  const prior = films.get(id);
  const references = expansion.references[source];
  if (batch === 7) {
    if (source !== 'ref-' + imdb || expansion.formats[source] !== 'feature' ||
        !Array.isArray(references) || !references.length) throw new Error('Missing feature reference ' + source);
    const publishers = new Set();
    for (const entry of references) {
      const url = referenceURL(entry);
      if (!url || publishers.has(entry[0]) || usedReferences.has(url)) {
        throw new Error('Check film reference ' + source + ' ' + entry);
      }
      publishers.add(entry[0]);
      usedReferences.add(url);
    }
    referenceSources.delete(source);
  }
  const archiveEntry = source === 'fest-' + imdb && expansion.programmes[source]?.length && director;
  const festivalOnly = archiveEntry || (source === 'sf-' + imdb && expansion.screamfest[source] && director);
  // A verified feature can have a country but no known director, or vice versa.
  const feature = batch === 6 && expansion.formats[source] === 'feature';
  if (batch === 8 && (!director || !countries.length || !expansion.formats[source] ||
      expansion.heldForReview.includes(source) || world.excludedImports?.[source])) throw new Error('Review world cinema addition ' + source);
  if (![2, 4, 5, 6, 7, 8].includes(batch) || (batch === 5) !== Boolean(archiveEntry) ||
      (batch === 6 && !feature) || (batch !== 7 && !director && !slug && !(feature && countries.length)) ||
      !/^Q[1-9]\d*$/.test(source) && batch !== 7 && !festivalOnly && (!omdb || source !== 'omdb-' + omdb) ||
      omdb && !/^[1-9]\d*$/.test(omdb) || bySource.has(source) || !en ||
      !Number.isInteger(year) || year < 1888 || year > Number(expansion.retrieved.slice(0,4)) ||
      !countries.length && batch !== 7 && !festivalOnly && !(feature && director) || !countries.every(key => origin[key]) || !genres.every(key => world.genres[key]) ||
      !/^tt\d{7,12}$/.test(imdb) || imdbIds.has(imdb) ||
      slug && (slugs.has(slug) || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) ||
      prior && (prior[4] !== id || prior[6] || prior[3] !== year || normalize(prior[1]) !== normalize(en))) {
    throw new Error('Review global film ' + source);
  }
  imdbIds.add(imdb);
  if (slug) slugs.add(slug);
  const metadata = [source, countries.map(key => [key, ...origin[key]]),
    genres.map(key => [key, ...world.genres[key]]), original, directorRu, slug, batch];
  if (batch === 7) metadata.push('feature', '', '', [], references);
  if (omdb) metadata.push('', omdb);
  films.set(id, [id, en, prior?.[2] || ru || en, year, prior?.[4] || '', prior?.[5] || director, metadata]);
}
if (referenceSources.size) throw new Error('Unknown reference source ' + [...referenceSources][0]);
const programmeSources = new Set(Object.keys(expansion.programmes));
const festivalSources = new Set(Object.keys(expansion.screamfest));
const festivalPaths = new Set(Object.values(expansion.screamfest));
if (festivalPaths.size !== festivalSources.size) throw new Error('Duplicate Screamfest path');
for (const film of films.values()) {
  const metadata = film[6];
  if (!metadata?.[0]) continue;
  const programmes = expansion.programmes[metadata[0]];
  if (programmes) {
    const festivals = new Set();
    for (const entry of programmes) {
      const [festival, year] = entry;
      if (entry.length !== 3 || !programmeURL(entry) || festivals.has(festival) ||
          year < film[3] || year > film[3] + 1 || year > Number(expansion.retrieved.slice(0,4))) {
        throw new Error('Review festival entry ' + film[0] + ' ' + entry);
      }
      festivals.add(festival);
    }
    programmeSources.delete(metadata[0]);
    while (metadata.length < 10) metadata.push('');
    metadata[10] = programmes;
  }
  const screening = expansion.screamfest[metadata[0]];
  if (screening) {
    if (!/^\/20\d{2}\/film\/[a-zA-Z0-9_-]+$/.test(screening) || Number(screening.slice(1,5)) !== film[3]) {
      throw new Error('Invalid Screamfest credit ' + metadata[0]);
    }
    festivalSources.delete(metadata[0]);
    while (metadata.length < 9) metadata.push('');
    metadata[9] = screening;
  }
  if (world.weeklyImports?.[metadata[0]]) {
    metadata[5] ||= '';
    metadata[6] = 3;
  }
  const format = expansion.formats[metadata[0]] || world.weeklyImports?.[metadata[0]]?.format;
  if (format) {
    if (!['short','tv','feature'].includes(format)) throw new Error('Unknown format ' + film[0]);
    while (metadata.length < 7) metadata.push('');
    metadata[7] = format;
  }
}
if (programmeSources.size) throw new Error('Unknown festival film ' + [...programmeSources][0]);
if (festivalSources.size) throw new Error('Unknown Screamfest film ' + [...festivalSources][0]);
const rows = [...films.values()];
if (!rows.length || rows.some(([id, en, ru, year]) => !/^[a-z0-9_-]+$/i.test(id) || !en || !ru || !Number.isInteger(year))) {
  throw new Error('Invalid film catalogue entry');
}
const json = JSON.stringify(rows);
if (process.argv.includes('--check')) {
  if (read('data/catalogue.json').trim() !== json) throw new Error('Run node scripts/build-catalogue.mjs to refresh data/catalogue.json');
} else {
  writeFileSync(new URL('../data/catalogue.json', import.meta.url), json + '\n');
  console.log(rows.length + ' catalogue records');
}
