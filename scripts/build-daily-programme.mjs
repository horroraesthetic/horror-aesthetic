import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {motifLabels} from '../viewing-data.js';

const root = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const hasFile = path => existsSync(new URL(path, root));
const guides = read('data/viewing-guides.json');
const posters = read('data/posters.json');
const titles = new Map(read('data/daily.json').map(row => [row[0], row]));
const films = Object.entries(guides).filter(([id, guide]) => {
  const title = titles.get(id);
  return /^[a-z0-9-]+$/.test(id) && title?.[1] && title[2] &&
    /^[a-z0-9][a-z0-9.-]*\.webp$/.test(posters[id]) &&
    hasFile('img/posters/' + posters[id]) && hasFile('reviews/' + id + '.html') &&
    Number.isInteger(guide.minutes) && guide.minutes > 0 && guide.minutes <= 180 &&
    Number.isInteger(guide.tension) && guide.tension >= 0 && guide.tension <= 5 &&
    /^https:\/\//.test(guide.source) && Array.isArray(guide.motifs) &&
    guide.notes?.length === 2 && guide.notes.every(note => typeof note === 'string' && note.trim());
});
const motifCounts = {};
for (const [, guide] of films) {
  for (const motif of guide.motifs) motifCounts[motif] = (motifCounts[motif] || 0) + 1;
}

const candidates = [];
for (const [i, [first, a]] of films.entries()) {
  for (const [second, b] of films.slice(i + 1)) {
    if (a.minutes + b.minutes > 235) continue;
    const shared = a.motifs.filter(motif => b.motifs.includes(motif) && Object.hasOwn(motifLabels, motif));
    if (!shared.length) continue;
    shared.sort((left, right) => motifCounts[left] - motifCounts[right] || left.localeCompare(right, 'en'));
    const ids = a.tension <= b.tension ? [first, second] : [second, first];
    const order = createHash('sha256').update(ids.join('/')).digest('hex');
    candidates.push({ids, motif: shared[0], order});
  }
}
candidates.sort((a, b) => a.order.localeCompare(b.order, 'en'));

// Keep recent titles and motifs apart while retaining a stable sequence between runs.
const lastShown = new Map();
const entries = [];
while (entries.length < 120 && candidates.length) {
  const previous = entries.at(-1)?.motif;
  const lastDay = id => lastShown.get(id) ?? -Infinity;
  const eligible = candidates.findIndex(({ids, motif}) =>
    motif !== previous && ids.every(id => entries.length - lastDay(id) >= 8));
  if (eligible < 0 && entries.length >= 30) break;
  const [{ids, motif}] = candidates.splice(Math.max(eligible, 0), 1);
  for (const id of ids) lastShown.set(id, entries.length);
  entries.push({films: ids, motif});
}
if (entries.length < 30) throw new Error('Insufficient sourced films for a month of daily programmes');

const output = new URL('data/daily-programme.json', root);
const contents = JSON.stringify({version: 1, entries}) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== contents) throw new Error('Daily programme data is out of date');
} else {
  writeFileSync(output, contents);
}
console.log(`Validated ${entries.length} daily programmes across ${lastShown.size} reviewed films.`);
