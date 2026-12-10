import {letterboxdFilmURL, loadCatalogue, matchTitles, normalize} from '../film-library.js?v=4';
import {mountCatalogueAI} from './ai-picks.js?v=3';
import {importedCover, loadImportedEditorial, renderImportedFacts} from './imported-editorial.js?v=1';

const base = '/horror-aesthetic/';
const pageSize = 30;
const filterKeys = ['q', 'country', 'decade', 'year', 'genre', 'coverage', 'source', 'diary', 'sort'];

export function catalogueFilters(params) {
  return Object.fromEntries(filterKeys.map(key => [key, params.get(key) || '']));
}

function node(tag, className = '', label = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = label;
  return element;
}

function link(label, href, className) {
  const element = node('a', className, label);
  element.href = href;
  return element;
}

export function letterboxdLink(film, language, className = 'wc-secondary') {
  const url = letterboxdFilmURL(film);
  return url ? link(language === 'ru' ? 'На Letterboxd' : 'On Letterboxd', url, className) : null;
}

function catalogueFilms(rows) {
  const films = new Map();
  for (const film of rows) {
    if (!film.year) continue;
    const identity = film.source || normalize(film.en.replace(/\s*\(\d{4}\)\s*$/, '').replace(/^the /i, '')) + ':' + film.year;
    const existing = films.get(identity);
    if (!existing || (film.review && !existing.review)) films.set(identity, film);
  }
  return [...films.values()];
}

function filmName(film, language) {
  return film[language].replace(/\s*\(\d{4}\)\s*$/, '');
}

function credits(film, language) {
  return [film.year || '', ...(film.countries || []).map(label => label[language === 'ru' ? 2 : 1]),
    language === 'ru' && film.directorRu ? film.directorRu : film.director].filter(Boolean).join(' · ');
}

export function catalogueFacets(film, language, hrefFor = params => base + 'catalogue/?' + params) {
  const ru = language === 'ru';
  const title = ru ? 'Открыть в каталоге' : 'Explore the catalogue';
  const items = [];
  if (film.year) items.push(['year', String(film.year), String(film.year)]);
  for (const [id, en, localized] of film.countries) items.push(['country', id, ru ? localized : en]);
  for (const [id, en, localized] of film.genres) items.push(['genre', id, ru ? localized : en]);
  const director = ru && film.directorRu ? film.directorRu : film.director;
  if (director) items.push(['q', director, director]);
  if (!items.length) return null;
  const section = node('nav', 'wc-facets');
  section.setAttribute('aria-label', title);
  section.append(node('p', 'wc-facet-title', title));
  const links = node('div', 'wc-facet-links');
  for (const [key, value, label] of items) {
    links.append(link(label, hrefFor(new URLSearchParams({[key]: value})), 'wc-chip'));
  }
  section.append(links);
  return section;
}

function poster(film, posters, notes) {
  const editorial = posters[film.review] || posters[film.id];
  const cover = importedCover(film.id, notes);
  if (!editorial && !cover) return null;
  const image = node('img', 'wc-poster');
  image.src = editorial ? base + 'img/posters/' + encodeURIComponent(editorial) : cover;
  image.alt = '';
  image.width = 120;
  image.height = 180;
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

async function getPosters() {
  try {
    const response = await fetch(base + 'data/posters.json');
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

export async function mountCatalogue(host, {language, state = {}, fromApp = false, posters, update = () => {}}) {
  const t = (ru, en) => language === 'ru' ? ru : en;
  const format = new Intl.NumberFormat(language);
  const heading = node('header', 'wc-hero');
  heading.append(
    node('h1', '', t('Мировой каталог хоррора', 'World horror catalogue')),
    node('p', 'wc-totals', t('Загружаем каталог…', 'Loading the catalogue…'))
  );
  host.replaceChildren(heading);
  let films;
  try {
    films = catalogueFilms(await loadCatalogue());
  } catch {
    if (host.isConnected) {
      heading.lastElementChild.textContent = t('Не удалось загрузить каталог.', 'Could not load the catalogue.');
      const retry = node('button', 'wc-secondary', t('Повторить', 'Try again'));
      retry.type = 'button';
      retry.onclick = () => mountCatalogue(host, {language, state, fromApp, posters, update});
      heading.append(retry);
    }
    return;
  }
  if (!host.isConnected) return;
  const fields = Object.create(null);
  const countries = new Map();
  const genres = new Map();
  const decades = new Set();
  const years = new Set();
  const index = films.map(film => {
    for (const tuple of film.countries) countries.set(tuple[0], tuple[language === 'ru' ? 2 : 1]);
    for (const tuple of film.genres) genres.set(tuple[0], tuple[language === 'ru' ? 2 : 1]);
    decades.add(Math.floor(film.year / 10) * 10);
    years.add(film.year);
    const title = filmName(film, 'en');
    return [film.id, title, filmName(film, 'ru'), 'film',
      [film.year, film.director, film.directorRu].filter(Boolean).join(' '),
      0, [film.original, ...film.aliases].filter(Boolean)];
  });
  const byId = new Map(films.map(film => [film.id, film]));
  const countryLabel = {one: 'страна и территория', few: 'страны и территории', many: 'стран и территорий'};
  heading.lastElementChild.textContent = t(
    `${format.format(films.length)} фильмов · ${countries.size} ${countryLabel[new Intl.PluralRules('ru').select(countries.size)]}`,
    `${format.format(films.length)} films · ${countries.size} countries and territories`
  );
  const form = node('form', 'wc-controls');
  form.setAttribute('role', 'search');
  form.setAttribute('aria-label', t('Мировой каталог', 'World catalogue'));
  const diary = window.HA_DIARY;
  const diaryReady = diary ? await diary.ready().catch(() => false) : false;
  if (!host.isConnected) return;
  const search = node('input');
  search.type = 'search';
  search.name = 'q';
  search.maxLength = 100;
  search.placeholder = t('Название, год или режиссёр', 'Title, year or director');
  search.value = (state.q || '').slice(0, search.maxLength);
  function field(key, label, input, className) {
    const wrapper = node('label', className);
    wrapper.append(node('span', '', label), input);
    form.append(wrapper);
    fields[key] = input;
  }
  function select(key, label, options) {
    const input = node('select');
    input.name = key;
    for (const [value, text] of options) input.add(new Option(text, value));
    input.value = options.some(([value]) => value === state[key]) ? state[key] : '';
    field(key, label, input);
  }
  const sortLabels = entries => [...entries].sort((a, b) => a[1].localeCompare(b[1], language));
  field('q', t('Поиск фильма', 'Find a film'), search, 'wc-search');
  select('country', t('Страна', 'Country'), [['', t('Все страны', 'All countries')], ...sortLabels(countries)]);
  select('decade', t('Десятилетие', 'Decade'), [['', t('Все десятилетия', 'All decades')],
    ...[...decades].sort((a, b) => b - a).map(year => [String(year), t(year + '-е', year + 's')])]);
  select('year', t('Год выпуска', 'Release year'), [['', t('Все годы', 'All years')],
    ...[...years].sort((a, b) => b - a).map(year => [String(year), String(year)])]);
  select('genre', t('Поджанр', 'Subgenre'), [['', t('Все поджанры', 'All subgenres')], ...sortLabels(genres)]);
  select('coverage', t('Рецензии', 'Reviews'), [['', t('Все фильмы', 'All films')],
    ['editorial', t('С рецензией редакции', 'With an editorial review')]]);
  select('source', t('Кинобаза', 'Film database'), [['', t('Все карточки', 'All films')],
    ['letterboxd', t('Есть на Letterboxd', 'Listed on Letterboxd')]]);
  select('diary', t('Мои отметки', 'My activity'), [['', t('Любые отметки', 'Any activity')],
    ['unseen', t('Не смотрел', 'Unwatched')], ['seen', t('Смотрел', 'Watched')],
    ['want', t('Хочу посмотреть', 'Watchlist')], ['liked', t('Нравится', 'Liked')],
    ['rated', t('С моей оценкой', 'Rated by me')]]);
  if (!diaryReady) {
    fields.diary.value = '';
    fields.diary.disabled = true;
  }
  select('sort', t('Сортировка', 'Sort by'), [['', t('По умолчанию', 'Default')],
    ['newest', t('Сначала новые', 'Newest first')], ['oldest', t('Сначала ранние', 'Oldest first')],
    ['title', t('По названию', 'Title')], ...(diaryReady ? [['myrating', t('По моей оценке', 'My rating')]] : [])]);
  const reset = node('button', 'wc-secondary wc-reset', t('Сбросить фильтры', 'Reset filters'));
  reset.type = 'button';
  form.append(reset);
  const active = node('div', 'wc-active');
  const ai = node('div');
  const resultsCount = node('p', 'wc-results-count');
  resultsCount.setAttribute('role', 'status');
  const results = node('ul', 'wc-results');
  const more = node('button', 'wc-secondary wc-more', t('Показать ещё', 'Show more'));
  more.type = 'button';
  host.append(form, active, ai, resultsCount, results, more);
  const source = link('Wikidata · CC0', 'https://www.wikidata.org/wiki/Wikidata:Licensing', 'wc-source');
  const attribution = node('p', 'wc-attribution', t('Источник части сведений о фильмах — ', 'Some film metadata comes from '));
  attribution.append(source);
  host.append(attribution);

  const [posterMap, notes] = await Promise.all([posters || getPosters(), loadImportedEditorial()]);
  if (!host.isConnected) return;
  let matches = [];
  const invalidatePicks = mountCatalogueAI(ai, {language, fromApp, getFilms: () => matches});
  let previousFilters;
  let rendered = 0;
  let queryTimer;
  let marks = {};
  const entryFor = film => marks[film.review || film.id] || marks[film.id] || {};
  const activityPredicates = {
    unseen: entry => diary.status(entry) !== 'seen',
    seen: entry => diary.status(entry) === 'seen',
    want: entry => diary.status(entry) === 'want',
    liked: entry => Boolean(entry.l),
    rated: entry => entry.r > 0,
  };
  function appendFilms(limit) {
    const batch = document.createDocumentFragment();
    for (const film of matches.slice(rendered, limit)) {
      const item = node('li');
      const href = fromApp ? '#film/' + encodeURIComponent(film.review || film.id) :
        '?film=' + encodeURIComponent(film.id);
      const card = link('', href, 'wc-film');
      const image = poster(film, posterMap, notes);
      if (image) card.append(image);
      const copy = node('span', 'wc-film-copy');
      const alternate = language === 'ru' ? filmName(film, 'en') : film.original;
      const title = filmName(film, language);
      copy.append(node('strong', '', title));
      if (alternate && alternate !== title) copy.append(node('span', 'wc-alt', alternate));
      copy.append(node('span', 'wc-credits', credits(film, language)));
      const tags = film.genres.map(label => label[language === 'ru' ? 2 : 1]);
      if (tags.length) copy.append(node('span', 'wc-tags', tags.join(' · ')));
      if (film.review) copy.append(node('span', 'wc-reviewed', t('Рецензия редакции', 'Editorial review')));
      const entry = entryFor(film);
      const status = diaryReady ? diary.status(entry) : '';
      const personal = [status === 'seen' ? t('Смотрел', 'Watched') : status === 'want' ?
        t('Хочу посмотреть', 'Watchlist') : '', entry.l ? t('Нравится', 'Liked') : '',
        entry.r > 0 ? `★ ${format.format(entry.r / 2)}` : ''].filter(Boolean);
      if (personal.length) copy.append(node('span', 'wc-personal', personal.join(' · ')));
      card.append(copy, node('span', 'wc-arrow', '›'));
      card.lastElementChild.setAttribute('aria-hidden', 'true');
      item.append(card);
      batch.append(item);
    }
    results.append(batch);
    rendered = limit;
    more.hidden = rendered >= matches.length;
  }
  function refresh(restore = false) {
    clearTimeout(queryTimer);
    if (!host.isConnected) return;
    const criteria = Object.fromEntries(filterKeys.map(key => [key, fields[key].value.trim()]));
    const {q, country, decade, year, genre, coverage, source, diary: activity, sort} = criteria;
    const filterState = JSON.stringify(criteria);
    if (previousFilters !== filterState || activity) invalidatePicks();
    previousFilters = filterState;
    marks = diaryReady ? diary.all() : {};
    const candidates = films.filter(film =>
      (!country || film.countries.some(label => label[0] === country)) &&
      (!decade || Math.floor(film.year / 10) * 10 === Number(decade)) &&
      (!year || film.year === Number(year)) &&
      (!genre || film.genres.some(label => label[0] === genre)) &&
      (!coverage || film.review) &&
      (!source || film.letterboxd) &&
      (!activity || activityPredicates[activity](entryFor(film))));
    if (q) {
      const candidateIds = new Set(candidates.map(film => film.id));
      matches = matchTitles(index.filter(entry => candidateIds.has(entry[0])), q).map(entry => byId.get(entry[0]));
    } else matches = candidates;
    if (sort === 'newest') matches.sort((a, b) => b.year - a.year);
    else if (sort === 'oldest') matches.sort((a, b) => a.year - b.year);
    else if (sort === 'title') matches.sort((a, b) => filmName(a, language).localeCompare(filmName(b, language), language));
    else if (sort === 'myrating') matches.sort((a, b) => (entryFor(b).r || 0) - (entryFor(a).r || 0));
    else if (!q) matches.sort((a, b) => Number(Boolean(b.review)) - Number(Boolean(a.review)) || b.year - a.year);
    const count = format.format(matches.length);
    resultsCount.textContent = matches.length ? t(`Найдено фильмов: ${count}`, `${count} films found`) :
      t('По этим условиям ничего не найдено.', 'No films match these filters.');
    results.replaceChildren();
    active.replaceChildren();
    for (const key of filterKeys) {
      if (!criteria[key] || key === 'sort') continue;
      const field = fields[key];
      const name = key === 'q' ? criteria[key] : field.selectedOptions[0].textContent;
      const chip = node('button', 'wc-chip', name + ' ×');
      chip.type = 'button';
      chip.setAttribute('aria-label', t('Убрать фильтр «' + name + '»', 'Remove filter “' + name + '”'));
      chip.onclick = () => { field.value = ''; refresh(); field.focus(); };
      active.append(chip);
    }
    active.hidden = !active.childElementCount;
    rendered = 0;
    appendFilms(Math.min(restore && state.limit ? state.limit : pageSize, matches.length));
    Object.assign(state, criteria, {limit: Math.max(rendered, pageSize)});
    update(state);
  }
  search.addEventListener('input', () => {
    state.q = search.value;
    clearTimeout(queryTimer);
    queryTimer = setTimeout(refresh, 120);
  });
  form.addEventListener('change', event => {
    if (event.target === search) return;
    const {year, decade} = fields;
    if (year.value && decade.value && Math.floor(Number(year.value) / 10) * 10 !== Number(decade.value)) {
      if (event.target === year) decade.value = '';
      if (event.target === decade) year.value = '';
    }
    refresh();
  });
  form.addEventListener('submit', event => { event.preventDefault(); refresh(); });
  reset.addEventListener('click', () => {
    for (const field of Object.values(fields)) field.value = '';
    refresh();
    search.focus();
  });
  more.addEventListener('click', () => {
    const firstNew = rendered;
    appendFilms(Math.min(rendered + pageSize, matches.length));
    state.limit = rendered;
    results.children[firstNew]?.firstElementChild?.focus({preventScroll: true});
  });
  results.addEventListener('click', event => {
    if (!fromApp && event.target.closest('a')) {
      const url = new URL(event.target.closest('a').href);
      for (const key of filterKeys) if (state[key]) url.searchParams.set(key, state[key]);
      if (state.limit > pageSize) url.searchParams.set('limit', String(state.limit));
      event.target.closest('a').href = url.href;
    }
  });
  refresh(true);
}

async function mountFilm(host, id, language, listUrl) {
  const t = (ru, en) => language === 'ru' ? ru : en;
  const back = link(t('‹ Все фильмы', '‹ All films'), listUrl, 'wc-back');
  host.replaceChildren(back, node('p', 'wc-results-count', t('Загружаем карточку…', 'Loading the film…')));
  const [rows, posters, notes] = await Promise.all([loadCatalogue(), getPosters(), loadImportedEditorial()]);
  if (!host.isConnected || language !== document.documentElement.lang) return;
  const film = rows.find(row => row.id === id || row.review === id);
  if (!film) {
    host.lastElementChild.textContent = t('Фильм не найден.', 'Film not found.');
    return;
  }
  const card = node('article', 'wc-detail');
  const image = poster(film, posters, notes);
  if (image) card.append(image);
  const body = node('div', 'wc-detail-body');
  const title = filmName(film, language);
  document.title = title + ' | HORROR AESTHETIC';
  body.append(node('h1', '', title), node('p', 'wc-credits', credits(film, language)));
  const alternatives = [...new Set([film.original, filmName(film, language === 'ru' ? 'en' : 'ru')])].filter(name => name && name !== title);
  if (alternatives.length) body.append(node('p', 'wc-alt', alternatives.join(' · ')));
  if (film.genres.length) body.append(node('p', 'wc-tags', film.genres.map(tag => tag[language === 'ru' ? 2 : 1]).join(' · ')));
  const facets = catalogueFacets(film, language);
  if (facets) body.append(facets);
  const actions = node('div', 'wc-detail-actions');
  const share = node('button', 'wc-secondary', t('Поделиться', 'Share'));
  share.type = 'button';
  share.dataset.haShare = film.review
    ? base + 'reviews/' + encodeURIComponent(film.review) + '.html'
    : base + 'catalogue/?film=' + encodeURIComponent(film.id);
  share.dataset.shareTitle = title;
  if (image) share.dataset.shareImage = image.src;
  actions.append(share);
  if (film.review) actions.append(link(t('Читать рецензию', 'Read the review'),
    base + 'reviews/' + encodeURIComponent(film.review) + '.html', 'wc-primary'));
  if (film.source) {
    for (const alternate of rows.filter(row => row.source === film.source && row.review && row.review !== film.review)) {
      actions.append(link(t('Ещё рецензия редакции', 'Another editorial review'),
        base + 'reviews/' + encodeURIComponent(alternate.review) + '.html', 'wc-secondary'));
    }
  }
  actions.append(link(t('Рецензии зрителей', 'Viewer reviews'),
    base + 'film-reviews/?film=' + encodeURIComponent(film.id), 'wc-secondary'));
  const external = letterboxdLink(film, language);
  if (external) actions.append(external);
  body.append(actions);
  const facts = notes[film.id];
  if (facts) renderImportedFacts(body, facts, language);
  if (facts?.cover && !posters[film.review] && !posters[film.id]) {
    body.append(node('p', 'wc-art-credit', t('Обложка каталога HORROR AESTHETIC', 'HORROR AESTHETIC catalogue artwork')));
  }
  if (film.review) {
    const guide = node('div');
    body.append(guide);
    import('../viewing-guide.js?v=2').then(module =>
      module.mountViewingGuide(guide, {id:film.review, language})).catch(() => {});
  }
  if (!facts && film.source && /^Q\d+$/.test(film.source)) {
    body.append(link(t('Данные о фильме на Wikidata', 'Film metadata on Wikidata'),
      'https://www.wikidata.org/wiki/' + film.source, 'wc-source'));
  }
  card.append(body);
  const related = node('section');
  host.replaceChildren(back, card, related);
  import('../related-films.js?v=1').then(({mountRelatedShelf}) => {
    if (related.isConnected) mountRelatedShelf(related, {id:film.id, reference:film, language});
  }).catch(() => {});
  const diary = window.HA_DIARY;
  if (!diary || !await diary.ready() || !actions.isConnected) return;
  for (const [value, label] of [['want', t('Хочу посмотреть', 'Watchlist')], ['seen', t('Смотрел', 'Watched')]]) {
    const button = node('button', 'wc-secondary', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', diary.status(diary.get(film.id)) === value);
    button.onclick = () => {
      if (diary.toggleStatus(film.id, value) === false) {
        const status = node('p', 'wc-results-count', t('Не удалось сохранить отметку.', 'Could not save your selection.'));
        status.setAttribute('role', 'status');
        body.append(status);
        return;
      }
      for (const mark of actions.querySelectorAll('button[data-status]')) {
        mark.setAttribute('aria-pressed', diary.status(diary.get(film.id)) === mark.dataset.status);
      }
    };
    button.dataset.status = value;
    actions.append(button);
  }
}

const site = document.getElementById('world-catalogue');
if (site) {
  const button = document.getElementById('wc-language');
  const params = new URLSearchParams(location.search);
  const id = params.get('film');
  const state = catalogueFilters(params);
  state.limit = Math.min(300, Math.max(pageSize, Number(params.get('limit')) || pageSize));
  function start() {
    const language = document.documentElement.lang;
    button.textContent = language === 'ru' ? 'EN' : 'RU';
    button.setAttribute('aria-label', language === 'ru' ? 'Switch to English' : 'Переключить на русский');
    const host = node('div', 'world-catalogue');
    site.replaceChildren(host);
    const listUrl = new URL(location.href);
    listUrl.searchParams.delete('film');
    if (id) {
      mountFilm(host, id, language, listUrl.href).catch(() => {
        if (host.isConnected) host.lastElementChild.textContent = language === 'ru' ?
          'Не удалось загрузить карточку фильма.' : 'Could not load the film.';
      });
    } else {
      document.title = (language === 'ru' ? 'Мировой каталог хоррора' : 'World horror catalogue') + ' | HORROR AESTHETIC';
      mountCatalogue(host, {language, state, update(filters) {
        for (const key of filterKeys) {
          if (filters[key]) listUrl.searchParams.set(key, filters[key]);
          else listUrl.searchParams.delete(key);
        }
        history.replaceState(null, '', listUrl);
      }});
    }
  }
  button.addEventListener('click', () => {
    const language = document.documentElement.lang === 'ru' ? 'en' : 'ru';
    try { localStorage.setItem('ha-lang', language); } catch {}
    document.documentElement.lang = language;
    start();
  });
  start();
}
