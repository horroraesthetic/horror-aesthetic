import {readFileSync} from 'node:fs';

const load = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
const catalogue = load('catalogue');
const posters = load('posters');
const guides = load('viewing-guides');
const reviews = new Set(catalogue.map(row => row[4]).filter(Boolean));
const withoutReview = catalogue.filter(row => !row[4]);
const withoutPoster = [...reviews].filter(id => !posters[id]);
const withGuide = [...reviews].filter(id => Object.hasOwn(guides, id));

console.log('## Catalogue coverage\n');
console.log('- Catalogue entries: ' + catalogue.length);
console.log('- Entries without an editorial review: ' + withoutReview.length);
console.log('- Reviews without a poster: ' + withoutPoster.length);
console.log('- Reviewed films with a verified viewing guide: ' + withGuide.length);
if (withoutPoster.length) {
  console.log('\n### Reviews awaiting a poster\n');
  for (const id of withoutPoster.slice(0, 20)) {
    console.log('- ' + id);
  }
}
