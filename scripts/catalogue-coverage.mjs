import {readFileSync} from 'node:fs';
import {catalogueRecords, catalogueFilms} from '../film-library.js';

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
const catalogue = load('catalogue');
const posters = load('posters');
const guides = load('viewing-guides');
const imports = load('world-catalogue').weeklyImports || {};
const reviews = new Set(catalogue.map(row => row[4]).filter(Boolean));
const records = catalogueRecords(catalogue, load('updates'));
const films = catalogueFilms(records);
const withoutReview = films.filter(film => !film.review);
const withoutPoster = [...reviews].filter(id => !posters[id]);
const withGuide = [...reviews].filter(id => Object.hasOwn(guides, id));

console.log('## Catalogue coverage\n');
console.log('- All films: ' + films.length);
console.log('- Reviewed films: ' + (films.length - withoutReview.length));
console.log('- Latest catalogue batch: ' + films.filter(film => film.batch === 7).length);
console.log('- Festival films: ' + films.filter(film => film.screening || film.programmes?.length).length);
console.log('- Screamfest films: ' + films.filter(film => film.screening).length);
console.log('- Confirmed feature films: ' + films.filter(film => film.format === 'feature').length);
console.log('- Confirmed short films: ' + films.filter(film => film.format === 'short').length);
console.log('- Confirmed TV films: ' + films.filter(film => film.format === 'tv').length);
console.log('- All records including aliases: ' + records.length);
console.log('- Films without an editorial review: ' + withoutReview.length);
console.log('- Reviews without a poster: ' + withoutPoster.length);
console.log('- Reviewed films with a verified viewing guide: ' + withGuide.length);
if (withoutPoster.length) {
  console.log('\n### Reviews awaiting a poster\n');
  for (const id of withoutPoster.slice(0, 20)) {
    console.log('- ' + id);
  }
}

const pendingImports = films.flatMap(({id, en: title, year, review, source}) => {
  if (!Object.hasOwn(imports, source)) return [];
  const needs = [];
  if (!review) needs.push('review');
  if (!posters[id] && !posters[review]) needs.push('poster');
  return needs.length ? [{id, title, year, release: imports[source].release, needs}] : [];
});
if (pendingImports.length) {
  pendingImports.sort((a, b) => b.release.localeCompare(a.release) || a.title.localeCompare(b.title));
  console.log(`\n### Imported films awaiting editorial work (${pendingImports.length})\n`);
  for (const {id, title, year, needs} of pendingImports.slice(0, 25)) {
    const name = title.replace(/[\\[\]]/g, '\\$&');
    console.log(`- [${name} (${year})](https://horroraesthetic.github.io/horror-aesthetic/catalogue/?film=${encodeURIComponent(id)}) · ${needs.join(', ')}`);
  }
}
