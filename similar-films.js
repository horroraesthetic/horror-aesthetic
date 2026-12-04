/* Similar films from the HORROR AESTHETIC review archive. */
const base = new URL('./', import.meta.url);
const featureRules = [
  // Russian and English captions, weight, review tags, and optional logline motifs.
  ['Техно-хоррор', 'Techno-horror', 17, /techno.horror|cyberpunk/, /cursed (?:video|phone|call)|through screens|virtual reality|computer network|pop-up curse/],
  ['Найденная плёнка', 'Found footage', 16, /found footage|mockumentary|screenlife/, /mockumentary|found footage|webcam séance|documentary crew|livestream from/],
  ['Джалло', 'Giallo', 16, /giallo/],
  ['Оборотни', 'Werewolves', 16, /werewolf|werewolves/, /werewolf|werewolves|turns? into a wolf/],
  ['Слэшер', 'Slasher', 15, /slasher/],
  ['Вампиры', 'Vampires', 15, /vampir|jiangshi/, /vampir|dracula|jiangshi/],
  ['Зомби', 'Zombies', 15, /zombie/, /zombies?|living dead|undead (?:horde|soldiers|corpses)/],
  ['Боди-хоррор', 'Body horror', 14, /body horror|mutation/, /body mutat|body transform|sprouts? wires|fuses? with|metamorphosis/],
  ['Фолк-хоррор', 'Folk horror', 13, /folk horror|folklore|urban legend|kaidan|shamanism/, /folk ritual|local legend|pagan cult|village ritual|shamans?/],
  ['Языческие культы', 'Pagan cults', 15, /cult rituals/, /pagan cult/],
  ['Обряды', 'Ritual horror', 12, /shamanism|ritual horror/, /forbidden ritual|shamanic|months-long ritual/],
  ['Одержимость', 'Possession', 13, /possession|exorcism|demonic/, /exorcis|possessed by|demonic possession/],
  ['Призраки', 'Ghosts', 11, /ghost|haunted|apparition|kaidan/, /ghosts?|haunted|vengeful spirit|apparitions?|the dead begin crossing/],
  ['Оккультизм', 'Occult', 11, /occult|witchcraft|satanic|demonic/, /occult|séance|witchcraft|black magic|satanic|summons a demon/],
  ['Фильмы о чудовищах', 'Creature features', 11, /creature(?: feature)?|monster|kaiju|giant bugs/, /(?:a|the) creature|giant (?:insect|crocodile|boar)|enormous shark|sea monster|little monsters/],
  ['Фантастика', 'Science fiction', 10, /sci.fi|science fiction|cyberpunk/, /space(?:ship| station| tug)|extraterrestrial|alien (?:organism|life)|scientific experiment|genetic experiment/],
  ['Выживание', 'Survival horror', 10, /survival|isolation horror/, /fights? to survive|battle for survival|trapped (?:inside|in an abandoned)/],
  ['Двойники', 'Doubles', 10, /doubles|doppelgänger|mirrors/, /doppelgänger|doppelganger|identical double|body snatcher|replaced by impostors/],
  ['Проклятие', 'Curses', 9, /curse|cursed/, /\bcurs(?:e|ed|es)\b/],
  ['Готика', 'Gothic horror', 9, /gothic/],
  ['Хоррор-комедия', 'Horror comedy', 9, /comedy|satire/],
  ['Психологический хоррор', 'Psychological horror', 8, /psychological|paranoia/, /loses? (?:his|her) grip on reality|paranoia|unreliable memories/],
  ['Месть', 'Revenge', 8, /revenge/, /\b(?:revenge|vengeance)\b/],
  ['Сюрреализм', 'Surreal horror', 8, /surreal|experimental/],
  ['Маньяки', 'Serial killer horror', 8, /serial.killer/, /serial killer|masked killer|masked maniac/],
  ['Каннибализм', 'Cannibalism', 8, /cannibal/],
  ['Плен и ловушки', 'Captivity and traps', 8, /torture horror|captivity/, /chained to|rooms full of traps/],
  ['Семейный кошмар', 'Family horror', 8, /domestic nightmare|family horror|dementia/],
  ['Кино о кино', 'Films about filmmaking', 8, /film about film/, /film censor|horror star|filmmakers? (?:shoot|stage)/],
  ['Трансгрессивный хоррор', 'Transgressive horror', 8, /transgressive|underground/],
  ['Антология', 'Anthology', 7, /anthology/, /anthology|three tales|three stories|five stories/],
  ['Японский хоррор', 'J-Horror', 6, /j.horror|japanese horror|kaidan/],
  ['Корейский хоррор', 'Korean horror', 5, /korean horror/],
  ['Итальянский хоррор', 'Italian horror', 5, /italian horror|giallo/],
  ['Гонконгский хоррор', 'Hong Kong horror', 5, /hong kong horror/],
  ['Сверхъестественное', 'Supernatural horror', 4, /supernatural/],
  ['Экстремальный хоррор', 'Extreme horror', 4, /extreme|splatter|gore/],
  ['Триллер', 'Thriller', 3, /thriller/],
];

const collectionRules = {
  'screens-and-tapes': ['Экраны и кассеты', 'Screens and tapes', 9],
  'folk-horror': ['Фолк-хоррор', 'Folk horror', 8],
  'possession': ['Одержимость', 'Possession', 7],
  'mirrors-and-doubles': ['Зеркала и двойники', 'Mirrors and doubles', 7],
  'cursed-objects': ['Проклятые предметы', 'Cursed objects', 6],
  'haunted-houses': ['Дома с привидениями', 'Haunted houses', 6],
  'ghost-children': ['Призрачные дети', 'Ghost children', 6],
  'water': ['Водные мотивы', 'Water motifs', 5],
  'forests-wilderness': ['Леса и глушь', 'Forests and wilderness', 5],
  'j-horror': ['Японский хоррор', 'J-Horror', 5],
};
const sameDirector = ['Тот же режиссёр', 'Same director', 12];
const remake = ['Оригинал и ремейк', 'Original and remake', 24];
const similarEra = ['Близкая эпоха и уровень жести', 'Similar era and gore level'];

// Older reviews with only a broad series label can have a more specific motif.
const additionalTags = {
  alien: 'creature feature',
  badtaste: 'creature feature · horror comedy',
  braindead: 'zombies · horror comedy',
  censor: 'film about film',
  conjuring2: 'ghosts · possession',
  darkwater: 'ghosts · family horror',
  dawn: 'zombies',
  dracula31: 'vampires · gothic',
  frankenstein: 'gothic · creature feature',
  hereditary: 'occult · family horror',
  insidious: 'ghosts · family horror',
  jaws: 'creature feature · survival',
  killlist: 'folk horror · occult',
  midsommar: 'folk horror · cult rituals',
  n2jessica71: 'ghosts · psychological',
  n2darkwicked20: 'family horror · demonic',
  n2signs02: 'science fiction · family horror',
  n2womaninblack12: 'gothic · ghosts',
  'nekromantik-1987': 'transgressive',
  nope: 'science fiction · creature feature',
  reanimator: 'zombies · horror comedy',
  ringu: 'techno-horror · ghosts · curse',
  saw: 'captivity',
  shutter: 'ghosts',
  'targets-1968': 'film about film · thriller',
  tetsuo: 'techno-horror',
  'tetsuo-ii-body-hammer-1992': 'techno-horror',
  theeye02: 'ghosts',
  thing: 'science fiction · creature feature · doubles',
  themedium: 'shamanism',
  'the-ritual-2017': 'cult rituals',
  videodrome: 'techno-horror',
  'visitor-q-2001': 'transgressive · family horror',
  wailing: 'occult · shamanism · korean horror',
  wickerman: 'folk horror · cult rituals',
};

export function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function createFilmIndex(rows, collections = {}, posters = {}, gore = {}) {
  const memberships = new Map();
  for (const [collection, rule] of Object.entries(collectionRules)) {
    for (const id of collections[collection] || []) {
      if (!memberships.has(id)) memberships.set(id, []);
      memberships.get(id).push(rule);
    }
  }
  return new Map(rows.map(([id, en, ru, year, director, rating, tags = [], logline = '', reviewGore, directorRu]) => {
    const tagText = tags.concat(additionalTags[id] || []).join(' · ');
    const synopsis = logline.toLowerCase();
    const names = [...new Set([en, ru, id.replace(/-\d{4}$/, '')].map(normalize).filter(Boolean))];
    const film = {
      id, en, ru: ru || en, year: Number(year), director, directorRu: directorRu || director,
      rating: Number(rating), poster: posters[id], gore: gore[id], reviewGore: reviewGore ?? gore[id],
      names, tags, logline, remake: tags.includes('remake'),
      directors: (director || '').split(/\s*(?:,|&|\band\b)\s*/i).map(normalize).filter(Boolean),
      features: featureRules.filter(([, , , tag, motif]) => tag.test(tagText) || motif?.test(synopsis)),
      collections: memberships.get(id) || [],
    };
    return [id, film];
  }));
}

export function findFilms(index, query, limit = 8) {
  const search = normalize(query);
  if (!search) return [];
  const words = search.split(' ');
  return [...index.values()].map(film => {
    let score = 0;
    for (const name of film.names) {
      const withYear = name + ' ' + film.year;
      if (search === name || search === withYear) score = Math.max(score, 4);
      else if (withYear.startsWith(search)) score = Math.max(score, 3);
      else if (words.every(word => withYear.includes(word))) score = Math.max(score, 1);
    }
    return {film, score};
  }).filter(({score}) => score)
    .sort((a, b) => b.score - a.score || b.film.rating - a.film.rating || a.film.year - b.film.year)
    .slice(0, limit).map(({film}) => film);
}

export function recommendFilms(index, id, limit = 8) {
  const source = index.get(id);
  if (!source) return [];
  const ranked = [];
  const fallback = [];
  for (const candidate of index.values()) {
    if (candidate.id === id) continue;
    const signals = source.features.filter(rule => candidate.features.includes(rule));
    for (const rule of source.collections) {
      if (candidate.collections.includes(rule) && !signals.some(([ru]) => ru === rule[0])) signals.push(rule);
    }
    if (source.directors.some(director => candidate.directors.includes(director))) signals.push(sameDirector);
    if (source.en === candidate.en && (source.remake || candidate.remake)) signals.push(remake);
    const years = source.year && candidate.year ? Math.abs(source.year - candidate.year) : Infinity;
    const difference = Number.isInteger(source.gore) && Number.isInteger(candidate.gore) ?
      Math.abs(source.gore - candidate.gore) : Infinity;
    if (!signals.length || signals.every(([, , weight]) => weight <= 4)) {
      if (years <= 10 && difference <= 1) fallback.push({film: candidate, reasons: [similarEra], score: 12 - years - difference});
      continue;
    }
    signals.sort((a, b) => b[2] - a[2]);
    const [main, supporting, other] = signals;
    const score = main[2] + (supporting?.[2] || 0) * .75 + (other?.[2] || 0) * .4 +
      (years <= 8 ? 1.5 : years <= 16 ? .7 : 0) + (difference <= 1 ? .75 : 0);
    ranked.push({film: candidate, reasons: signals.slice(0, 2), score});
  }
  const order = (a, b) => b.score - a.score || b.film.rating - a.film.rating || a.film.id.localeCompare(b.film.id);
  return (ranked.length ? ranked : fallback).sort(order).slice(0, limit);
}

let indexPromise;
export function loadFilmIndex() {
  const read = async file => {
    const response = await fetch(new URL('data/' + file + '.json', base));
    if (!response.ok) throw new Error('Film records are unavailable');
    return response.json();
  };
  indexPromise ||= Promise.all([
    read('daily'),
    ...['collections', 'posters', 'gore'].map(file => read(file).catch(() => ({}))),
  ]).then(data => createFilmIndex(...data)).catch(error => {
    indexPromise = null;
    throw error;
  });
  return indexPromise;
}

export function filmName(film, language) {
  return language === 'ru' ? film.ru : film.en;
}

export function reviewURL(id) {
  return new URL('reviews/' + encodeURIComponent(id) + '.html', base);
}

export function element(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function filmPoster(film) {
  const frame = element('div', 'ha-similar-poster');
  if (film.poster) {
    const image = element('img');
    image.src = new URL('img/posters/' + encodeURIComponent(film.poster), base);
    image.alt = '';
    image.width = 400;
    image.height = 600;
    image.loading = 'lazy';
    image.decoding = 'async';
    frame.append(image);
  }
  return frame;
}

export function recommendationCards(matches, language, choose) {
  const list = element('ul', 'ha-similar-grid');
  for (const {film, reasons} of matches) {
    const item = element('li', 'ha-similar-card');
    const link = element('a', 'ha-similar-review');
    link.href = reviewURL(film.id);
    const info = element('div', 'ha-similar-info');
    info.append(
      element('strong', 'ha-similar-title', filmName(film, language)),
      element('span', 'ha-similar-year', String(film.year || '')),
      element('span', 'ha-similar-reasons', reasons.map(pair => pair[language === 'ru' ? 0 : 1]).join(' · ')),
    );
    link.append(filmPoster(film), info);
    item.append(link);
    if (choose) {
      const button = element('button', 'ha-similar-chain', language === 'ru' ? 'Похожие на этот' : 'Find films like this');
      button.type = 'button';
      button.setAttribute('aria-label', language === 'ru' ?
        'Подобрать фильмы, похожие на «' + filmName(film, language) + '»' :
        'Find films like “' + filmName(film, language) + '”');
      button.addEventListener('click', () => choose(film.id));
      item.append(button);
    }
    list.append(item);
  }
  return list;
}

export function mountReviewRecommendations(anchor, id) {
  const href = new URL('similar/', base);
  href.searchParams.set('film', id);
  const jump = element('a', 'ha-similar-open-review');
  jump.href = href;
  const aiUrl = new URL(href);
  aiUrl.searchParams.set('mode', 'ai');
  const aiPicks = element('a', 'ha-similar-open-review');
  aiPicks.href = aiUrl;
  const map = new URL('connections/', base);
  map.searchParams.set('film', id);
  const connections = element('a', 'ha-connection-open-review');
  connections.href = map;
  const lists = new URL('my-lists/', base);
  lists.searchParams.set('film', id);
  const addToList = element('a', 'ha-list-open-review');
  addToList.href = lists;
  const links = element('div', 'ha-similar-review-links');
  links.append(jump, aiPicks, connections, addToList);
  const heading = anchor.parentElement.querySelector('h1');
  const synopsis = anchor.parentElement.querySelector('.dek');
  (synopsis || heading)?.after(links);
  const panel = element('section', 'ha-similar-embedded');
  panel.hidden = true;
  anchor.before(panel);

  const stylesheet = element('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('similar-films.css?v=4', base);
  document.head.append(stylesheet);

  const root = document.documentElement;
  let matches = [];
  const paint = () => {
    const language = (root.dataset.l || root.lang).startsWith('ru') ? 'ru' : 'en';
    const title = language === 'ru' ? 'Похожие фильмы' : 'Similar films';
    jump.textContent = title;
    aiPicks.textContent = language === 'ru' ? 'Подобрать с ИИ' : 'Find films with AI';
    connections.textContent = language === 'ru' ? 'Карта связей' : 'Film connections';
    addToList.textContent = language === 'ru' ? 'Добавить в список' : 'Add to a list';
    if (!matches.length) return;
    panel.setAttribute('aria-label', title);
    const more = element('a', 'ha-similar-more', language === 'ru' ? 'Открыть подбор' : 'Open film matcher');
    more.href = href;
    const head = element('div', 'ha-similar-panel-head');
    head.append(element('h2', '', title), more);
    panel.replaceChildren(head, recommendationCards(matches, language));
    panel.hidden = false;
  };
  paint();
  new MutationObserver(paint).observe(root, {attributes: true, attributeFilter: ['lang', 'data-l']});
  const load = () => loadFilmIndex().then(index => {
    matches = recommendFilms(index, id, 4);
    paint();
  }).catch(() => {});
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, {rootMargin: '350px'});
    observer.observe(anchor);
  } else {
    load();
  }
}
