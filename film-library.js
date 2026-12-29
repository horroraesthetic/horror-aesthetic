const base = '/horror-aesthetic/';
const aliases = {
  gonjiam: ['Конджиам', 'Гонджиам', 'Gonjiam', '곤지암'],
  noroi: ['Норой', 'Проклятие', 'ノロイ'],
  kairo: ['Кайро', '回路'],
  hausu: ['House', 'ハウス'],
  ringu: ['Звонок', 'The Ring', 'リング'],
  juon: ['Дзю-он', 'The Grudge', '呪怨'],
  cat42: ['Люди кошки'],
};
export const filmAliases = id => Object.hasOwn(aliases, id) ? aliases[id] : [];

export function normalize(value) {
  return String(value ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Group only after filtering so a diary mark or translated title on another
// card can still lead to that specific record. Undated homonyms stay separate.
export function catalogueFilms(rows) {
  const films = new Map();
  for (const film of rows) {
    const identity = film.source || (!film.year ? 'unknown:' + film.id :
      normalize(filmName(film, 'en').replace(/^the /i, '')) + ':' + film.year);
    const existing = films.get(identity);
    if (!existing || (film.review && !existing.review) ||
        (!film.review && !existing.review && film.id.startsWith('wd') && /^x\d+$/.test(existing.id))) {
      films.set(identity, film);
    }
  }
  return [...films.values()];
}

export function filmName(film, language) {
  return film[language].replace(/\s*\(\d{4}\)\s*$/, '');
}

// Share the catalogue inputs and grouping rules with the editorial report.
export function catalogueRecords(rows, updates) {
  const films = new Map(rows.map(([id, en, ru, year, review, director, metadata = []]) => [
    id, {id, en, ru, year, review, director, aliases: filmAliases(id),
      source: metadata[0], countries: metadata[1] || [], genres: metadata[2] || [],
      original: metadata[3] || '', directorRu: metadata[4] || '',
      letterboxd: metadata[5] || '', arrival: Boolean(metadata[6]),
      batch: metadata[6] || 0, format: metadata[7] || '', omdb: metadata[8] || '',
      screening: metadata[9] || '',
      programmes: metadata[10] || [], references: metadata[11] || []},
  ]));
  for (const {id, ru, en, y} of updates.films || []) {
    if (!id || !en || !y || films.has(id)) continue;
    films.set(id, {id, ru: ru || en, en, year: Number(y), aliases: [], countries: [], genres: []});
  }
  return [...films.values()];
}

// The diary, catalogue and related films can import different versioned
// URLs on the same page. Share the in-flight request and parsed records.
const catalogueKey = Symbol.for('horror-aesthetic.catalogue.records.v9');
export function loadCatalogue() {
  if (!globalThis[catalogueKey]) {
    const read = async file => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), file === 'updates.json' ? 5000 : 15000);
      try {
        const response = await fetch(base + 'data/' + file, {signal: controller.signal});
        if (!response.ok) throw new Error('Film catalogue unavailable');
        return await response.json();
      } finally { clearTimeout(timer); }
    };
    globalThis[catalogueKey] = Promise.all([read('catalogue.json'), read('updates.json').catch(() => ({}))])
      .then(([rows, updates]) => catalogueRecords(rows, updates))
      .catch(error => { delete globalThis[catalogueKey]; throw error; });
  }
  return globalThis[catalogueKey];
}

// Source records store only official archive paths, never arbitrary URLs.
export const festivalNames = {
  screamfest: 'Screamfest', bifan: 'BIFAN', filmquest: 'FilmQuest',
  lovecraft: 'H. P. Lovecraft', bits: 'Blood in the Snow', portland: 'Portland Horror',
  nyc: 'NYC Horror',
};

export function programmeURL([festival, year, key]) {
  if (typeof key !== 'string' || !Number.isInteger(year)) return '';
  switch (festival) {
    case 'bifan':
      return /^\d+$/.test(key)
        ? 'https://www.bifan.kr/eng/bifan/history_program_view.asp?sc_category1=&sc_year=' + year + '&pk_seq=' + key : '';
    case 'filmquest':
      if (key === 'guide-' + year && year >= 2014 && year <= 2019) {
        return 'https://www.filmquestfest.com/' + (year === 2015 ? '' : year + '-') + 'program-guide-pdf/';
      }
      return /^[a-z0-9-]+$/.test(key) && key.endsWith('-' + year) ? 'https://www.filmquestfest.com/speakers/' + key + '/' : '';
    case 'lovecraft':
      return /^\/(?:films\/(?:[a-zA-Z0-9_-]|%[89A-F][0-9A-F])+|node\/\d+)$/.test(key)
        ? 'https://hplfilmfestival.com' + key : '';
    case 'portland':
      return /^[a-z0-9-]+$/.test(key) ? 'https://portlandhorrorfilmfestival.com/film/' + key + '/' : '';
    case 'nyc':
      return /^[a-z0-9-]+$/.test(key) && key.includes(String(year)) ? 'https://nychorrorfest.com/' + key + '/' : '';
    case 'bits':
      if (key !== '') return '';
      return 'https://bloodinthesnow.ca/' + (year === 2026 ? '' : 'BITS' + year + '.html');
    default: return '';
  }
}

// Never accept a raw destination URL from an imported film record.
export const filmReferences = {
  gh1: ['Grave Noise Media', 'www.gravenoisemedia.com', /^\/(?:horror-)?(?:film|movie)-review-[a-z0-9-]+\/$/],
  horrorp: ['Heaven of Horror', 'www.heavenofhorror.com', /^\/reviews\/[a-z0-9-]+\/$/],
  horrornews: ['HorrorNews', 'horrornews.net', /^\/\d+\/[a-z0-9-]+\/$/],
  mania: ['Movies & Mania', 'moviesandmania.com', /^\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\/$/],
  ml: ['MovieLens', 'movielens.org', /^\/movies\/\d+$/],
  mm: ['MovieMeter', 'www.moviemeter.com', /^\/movies\/horror\/[a-z0-9-]+$/],
  moviefone: ['Moviefone', 'www.moviefone.com', /^\/movie\/[a-z0-9-]+\/[a-zA-Z0-9]+\/main\/$/],
  ofdb: ['OFDb', 'www.ofdb.de', /^\/film\/\d+,[\p{L}0-9,-]+\/$/u],
  pan: ['PopHorror', 'pophorror.com', /^\/[a-z0-9-]+\/$/],
  rt: ['Rotten Tomatoes', 'www.rottentomatoes.com', /^\/m\/[a-z0-9_-]+$/],
  screambox: ['Screambox', 'www.screambox.com', /^\/watch\/(?:CEG)?\d+\/[a-zA-Z0-9-]+$/],
  uncorked: ['Uncork’d Entertainment', 'uncorkedentertainment.com', /^\/film\/[a-z0-9-]+\/$/],
};

export function referenceURL(entry) {
  if (!Array.isArray(entry) || entry.length !== 2) return '';
  const [key, path] = entry;
  if (typeof key !== 'string' || typeof path !== 'string' || !Object.hasOwn(filmReferences, key)) return '';
  const [, host, pattern] = filmReferences[key];
  return pattern.test(path) ? 'https://' + host + path : '';
}

export function catalogueLink(id) {
  if (/^(?:wd\d+$|omdb-\d+$|(?:sf|fest|ref)-tt\d+$|winter-)/.test(id)) return base + 'catalogue/?film=' + encodeURIComponent(id);
  return base + '?film=' + encodeURIComponent(id) + '#catalog';
}

export function letterboxdFilmURL(film) {
  const slug = film.letterboxd;
  return slug && /^[a-z0-9][a-z0-9-]*$/.test(slug) ? 'https://letterboxd.com/film/' + slug + '/' : '';
}

function oneEdit(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) [a, b] = [b, a];
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

const keyboard = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const cyrillic = 'йцукенгшщзхъфывапролджэячсмитьбю';
const prepared = new WeakMap();

export function matchTitles(entries, rawQuery) {
  const query = normalize(rawQuery);
  if (!query) return [];
  const score = (entry, q, fuzzy) => {
    if (!prepared.has(entry)) {
      const names = [entry[1], entry[2], ...(entry[6] || [])].map(normalize);
      prepared.set(entry, {names, haystack: normalize(names.join(' ') + ' ' + (entry[4] || ''))});
    }
    const {names, haystack} = prepared.get(entry);
    if (names.includes(q)) return 0;
    if (names.some(name => name.startsWith(q))) return 1;
    const parts = q.split(' ');
    if (names.some(name => parts.every(part => name.includes(part)))) return 2;
    if (parts.every(part => haystack.includes(part))) return 3;
    if (!fuzzy) return -1;
    const words = names.join(' ').split(' ');
    return parts.every(part => words.some(word => word.startsWith(part) ||
      (part.length >= 4 && oneEdit(part, word)))) ? 4 : -1;
  };
  const rank = (q, fuzzy = false) => entries.map(entry => [entry, score(entry, q, fuzzy)])
    .filter(([, value]) => value >= 0).sort((a, b) => a[1] - b[1]).map(([entry]) => entry);
  const exact = rank(query);
  if (exact.length) return exact;
  const lower = rawQuery.toLowerCase();
  const from = /[а-яё]/.test(lower) ? cyrillic : keyboard;
  const to = from === cyrillic ? keyboard : cyrillic;
  const alternative = Array.from(lower, char => {
    return to[from.indexOf(char)] || char;
  }).join('');
  const layout = normalize(alternative);
  const laidOut = layout && layout !== query ? rank(layout) : [];
  return laidOut.length ? laidOut : rank(query, true);
}
