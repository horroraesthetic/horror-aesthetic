import {filmReferences, referenceURL, festivalNames, programmeURL, letterboxdFilmURL, loadCatalogue, matchTitles, catalogueFilms, filmName} from '../film-library.js?v=9';
import {mountCatalogueAI} from './ai-picks.js?v=3';

const base = '/horror-aesthetic/';
const pageSize = 30;
const filterKeys = ['q', 'country', 'decade', 'year', 'genre', 'format', 'batch', 'festival', 'coverage', 'source', 'diary', 'sort'];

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

function credits(film, language) {
  return [film.year || (language === 'ru' ? 'Год уточняется' : 'Year unknown'), ...(film.countries || []).map(label => label[language === 'ru' ? 2 : 1]),
    language === 'ru' && film.directorRu ? film.directorRu : film.director].filter(Boolean).join(' · ');
}

function formatName(format, language) {
  if (format === 'feature') return language === 'ru' ? 'Полный метр' : 'Feature film';
  if (format === 'short') return language === 'ru' ? 'Короткометражка' : 'Short film';
  if (format === 'tv') return language === 'ru' ? 'Телефильм' : 'TV film';
  return '';
}

function festivalsOf(film) {
  const keys = (film.programmes || []).map(([id]) => id);
  if (film.screening) keys.unshift('screamfest');
  return keys;
}

export function catalogueFacets(film, language, hrefFor = params => base + 'catalogue/?' + params) {
  const ru = language === 'ru';
  const title = ru ? 'Открыть в каталоге' : 'Explore the catalogue';
  const items = [];
  for (const key of festivalsOf(film)) items.push(['festival', key, festivalNames[key]]);
  if (film.format) items.push(['format', film.format, formatName(film.format, language)]);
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
  if (film.screening) {
    const label = ru ? 'Страница фильма на Screamfest ↗' : 'Film at Screamfest ↗';
    links.append(link(label, 'https://screamfestla.com' + film.screening, 'wc-source'));
  }
  for (const entry of film.programmes || []) {
    const url = programmeURL(entry);
    if (!url) continue;
    const label = (ru ? 'Архив ' : 'Archive · ') + festivalNames[entry[0]] + ' ↗';
    links.append(link(label, url, 'wc-source'));
  }
  for (const entry of film.references || []) {
    const url = referenceURL(entry);
    if (url) links.append(link(filmReferences[entry[0]][0] + ' ↗', url, 'wc-source'));
  }
  section.append(links);
  return section;
}

function poster(film, posters) {
  if (!film.review || !Object.hasOwn(posters, film.review)) return null;
  const image = node('img', 'wc-poster');
  image.src = base + 'img/posters/' + encodeURIComponent(posters[film.review]);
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
  const anchor = history.state?.wcAnchor || (!fromApp && location.hash.match(/^#record-([a-z0-9_-]+)$/i)?.[1]);
  if (history.state?.wcAnchor) {
    const {wcAnchor, ...entry} = history.state;
    history.replaceState(entry, '');
  }
  const heading = node('header', 'wc-hero');
  heading.append(
    node('h1', '', t('Мировой каталог хоррора', 'World horror catalogue')),
    node('p', 'wc-totals', t('Загружаем каталог…', 'Loading the catalogue…'))
  );
  const fields = Object.create(null);
  const archive = link(t('Архив рецензий', 'Review archive'), fromApp ? '#films/reviews' : base + 'reviews/', 'wc-archive');
  heading.prepend(archive);
  const form = node('form', 'wc-controls');
  const switches = node('div', 'wc-switches');
  switches.setAttribute('role','group');
  switches.setAttribute('aria-label', t('Показывать', 'Show'));
  const help = node('p', 'wc-info', t('В этом списке у одного фильма может быть несколько карточек.',
    'This list includes alternate records for the same film.'));
  form.setAttribute('role', 'search');
  form.setAttribute('aria-label', t('Мировой каталог', 'World catalogue'));
  const search = node('input');
  search.type = 'search';
  search.name = 'q';
  if (fromApp) search.id = 'q';
  search.maxLength = 100;
  search.placeholder = t('Название, год…', 'Title, year…');
  search.value = (state.q || '').slice(0, search.maxLength);
  function field(key, label, input, className) {
    const wrapper = node('label', className);
    wrapper.append(node('span', '', label), input);
    (key === 'q' ? form : filters).append(wrapper);
    fields[key] = input;
  }
  field('q', t('Название, год или режиссёр', 'Title, year or director'), search, 'wc-search');
  help.hidden = true;
  switches.hidden = true;
  form.onsubmit = event => event.preventDefault();
  search.oninput = () => { state.q = search.value; };
  host.replaceChildren(heading, switches, help, form);
  let films;
  try {
    films = await loadCatalogue();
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
  const diary = window.HA_DIARY;
  const [diaryReady, posterMap] = await Promise.all([
    diary ? diary.ready().catch(() => false) : false, posters || getPosters()
  ]);
  if (!host.isConnected) return;
  switches.hidden = false;
  const countries = new Map();
  const genres = new Map();
  const decades = new Set();
  const years = new Set();
  const index = films.map(film => {
    for (const tuple of film.countries) countries.set(tuple[0], tuple[language === 'ru' ? 2 : 1]);
    for (const tuple of film.genres) genres.set(tuple[0], tuple[language === 'ru' ? 2 : 1]);
    if (film.year) {
      decades.add(Math.floor(film.year / 10) * 10);
      years.add(film.year);
    }
    const title = filmName(film, 'en');
    return [film.id, title, filmName(film, 'ru'), 'film',
      [film.year, film.director, film.directorRu].filter(Boolean).join(' '),
      0, [film.original, ...film.aliases].filter(Boolean)];
  });
  const byId = new Map(films.map(film => [film.id, film]));
  const uniqueCount = catalogueFilms(films).length;
  const plurals = new Intl.PluralRules('ru');
  const filmLabel = {one:'фильм', few:'фильма', many:'фильмов'};
  heading.lastElementChild.textContent = t(
    `${format.format(uniqueCount)} ${filmLabel[plurals.select(uniqueCount)]} · ${countries.size} стран и территорий`,
    `${format.format(uniqueCount)} films · ${countries.size} countries and territories`
  );
  let coverage = ['editorial','records','arrivals'].includes(state.coverage) ? state.coverage : '';
  for (const [mode, title, size] of [
    ['', t('Все фильмы','All films'), uniqueCount],
    ['editorial', t('С рецензией','Reviewed'), films.filter(film => film.review).length],
    ['arrivals', t('Недавно добавлены','Recently added'), films.filter(film => film.arrival).length],
    ['records', t('Все записи','All records'), films.length]
  ]) {
    const button = node('button', '', title);
    button.type = 'button';
    button.dataset.coverage = mode;
    button.append(node('strong', '', format.format(size)));
    button.onclick = () => { coverage = mode; refresh(); };
    switches.append(button);
  }
  const filters = node('div','wc-filters');
  filters.id = 'wc-filters';
  const toggle = node('button', 'wc-secondary wc-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', filters.id);
  const extras = filterKeys.filter(key => key !== 'q' && key !== 'coverage');
  function expand(value) {
    filters.hidden = !value;
    state.expanded = value;
    toggle.setAttribute('aria-expanded', String(value));
  }
  expand(state.expanded ?? extras.some(key => state[key]));
  toggle.onclick = () => expand(filters.hidden);
  function select(key, label, options) {
    const input = node('select');
    input.name = key;
    for (const [value, text] of options) input.add(new Option(text, value));
    input.value = options.some(([value]) => value === state[key]) ? state[key] : '';
    field(key, label, input);
  }
  const sortLabels = entries => [...entries].sort((a, b) => a[1].localeCompare(b[1], language));
  form.append(toggle, filters);
  select('country', t('Страна', 'Country'), [['', t('Все страны', 'All countries')], ...sortLabels(countries)]);
  select('decade', t('Десятилетие', 'Decade'), [['', t('Все десятилетия', 'All decades')],
    ...[...decades].sort((a, b) => b - a).map(year => [String(year), t(year + '-е', year + 's')])]);
  select('year', t('Год выпуска', 'Release year'), [['', t('Все годы', 'All years')], ['unknown', t('Год уточняется', 'Year unknown')],
    ...[...years].sort((a, b) => b - a).map(year => [String(year), String(year)])]);
  select('genre', t('Поджанр', 'Subgenre'), [['', t('Все поджанры', 'All subgenres')], ...sortLabels(genres)]);
  select('format', t('Формат', 'Format'), [['', t('Все форматы', 'All formats')],
    ['feature', t('Полнометражные', 'Feature films')],
    ['short', t('Короткометражки', 'Short films')], ['tv', t('Телефильмы', 'TV films')]]);
  select('festival', t('Фестиваль', 'Festival'), [['', t('Все фильмы', 'All films')],
    ['all', t('Все фестивали', 'All festivals')], ...Object.entries(festivalNames)]);
  select('batch', t('Поступления', 'Added'), [['', t('За всё время', 'Any time')],
    ['8', t('100 фильмов из 24 стран', '100 films from 24 countries')],
    ['7', t('Архивы хоррора', 'Horror archives')],
    ['6', t('Полный метр · 29 декабря', 'Feature film arrivals')],
    ['5', t('Мировые фестивали', 'World festivals')],
    ['4', t('Фестивали и архив', 'Festivals and archives')],
    ['3', t('Автопополнение', 'Automatic imports')], ['2', t('28 декабря 2026', '28 December 2026')], ['1', t('27 декабря 2026', '27 December 2026')]]);
  select('source', t('Кинобаза', 'Film database'), [['', t('Все карточки', 'All films')],
    ['letterboxd', t('Есть на Letterboxd', 'Listed on Letterboxd')],
    ...Object.entries(filmReferences).map(([id, [label]]) => [id, label])]);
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
  filters.append(reset);
  const active = node('div', 'wc-active');
  const ai = node('div');
  const resultsCount = node('p', 'wc-results-count');
  resultsCount.setAttribute('role', 'status');
  const results = node('div', 'wc-pages');
  // The result count is announced separately. Don't read out 30 titles each time.
  results.setAttribute('aria-live', 'off');
  const more = node('button', 'wc-secondary wc-more', t('Показать ещё', 'Show more'));
  more.type = 'button';
  const progress = node('span','wc-progress');
  const top = node('button','wc-secondary',t('К фильтрам ↑','Back to filters ↑'));
  top.type = 'button';
  top.onclick = () => { search.focus({preventScroll:true}); switches.scrollIntoView({block:'start'}); };
  const footer = node('div', 'wc-footer');
  footer.append(progress,top);
  host.append(active, ai, resultsCount, results, more, footer);
  const source = link('Wikidata · CC0', 'https://www.wikidata.org/wiki/Wikidata:Licensing', 'wc-source');
  const attribution = node('p', 'wc-attribution', t('Источник части сведений о фильмах — ', 'Some film metadata comes from '));
  attribution.append(source, ' · ', link('Open Media Database', 'https://www.omdb.org/en/us/content/Help:DataDownload', 'wc-source'),
    ' (', link('CC BY 2.0 DE', 'https://creativecommons.org/licenses/by/2.0/de/', 'wc-source'), ')');
  if (language === 'ru') attribution.append(' В каталоге встречаются редакционные переводы названий.');
  host.append(attribution);

  let matches = [];
  const invalidatePicks = mountCatalogueAI(ai, {language, fromApp,
    getFilms: () => catalogueFilms(matches.filter(film => film.year))});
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
    let page;
    for (const film of matches.slice(rendered, limit)) {
      if (!page || page.childElementCount === pageSize) {
        page = node('ul','wc-results');
        batch.append(page);
      }
      const item = node('li');
      const href = fromApp ? '#film/' + encodeURIComponent(film.review || film.id) :
        '?film=' + encodeURIComponent(film.id);
      const card = link('', href, 'wc-film');
      card.id = 'record-' + film.id;
      const image = poster(film, posterMap);
      if (image) card.append(image);
      const copy = node('span', 'wc-film-copy');
      const alternate = language === 'ru' ? filmName(film, 'en') : film.original;
      const title = filmName(film, language);
      copy.append(node('strong', '', title));
      if (alternate && alternate !== title) copy.append(node('span', 'wc-alt', alternate));
      copy.append(node('span', 'wc-credits', credits(film, language)));
      const tags = film.genres.map(label => label[language === 'ru' ? 2 : 1]);
      tags.unshift(...festivalsOf(film).map(key => festivalNames[key]));
      if (film.format) tags.unshift(formatName(film.format, language));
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
      page.append(item);
    }
    results.append(batch);
    rendered = limit;
    more.hidden = rendered >= matches.length;
    progress.textContent = t('Показано ', 'Showing ') + format.format(rendered) + t(' из ', ' of ') + format.format(matches.length);
    footer.hidden = rendered === 0;
    observeMore();
  }
  function refresh(restore = false) {
    clearTimeout(queryTimer);
    if (!host.isConnected) return;
    const criteria = Object.fromEntries(filterKeys.map(key => [key, key === 'coverage' ? coverage : fields[key].value.trim()]));
    const {q, country, decade, year, genre, source, diary: activity, sort} = criteria;
    for (const button of switches.children) button.setAttribute('aria-pressed',String(coverage === button.dataset.coverage));
    help.hidden = coverage !== 'records';
    const applied = extras.filter(key => criteria[key]).length;
    toggle.textContent = t('Фильтры','Filters') + (applied ? ' · ' + applied : '');
    const filterState = JSON.stringify(criteria);
    if (previousFilters !== filterState || activity) invalidatePicks();
    previousFilters = filterState;
    marks = diaryReady ? diary.all() : {};
    const candidates = films.filter(film =>
      (!country || film.countries.some(label => label[0] === country)) &&
      (!decade || Math.floor(film.year / 10) * 10 === Number(decade)) &&
      (!year || (year === 'unknown' ? !film.year : film.year === Number(year))) &&
      (!genre || film.genres.some(label => label[0] === genre)) &&
      (coverage !== 'arrivals' || film.arrival) &&
      (coverage !== 'editorial' || film.review) &&
      (!criteria.format || film.format === criteria.format) &&
      (!criteria.festival || (criteria.festival === 'all'
        ? film.screening || film.programmes?.length : festivalsOf(film).includes(criteria.festival))) &&
      (!criteria.batch || String(film.batch) === criteria.batch) &&
      (!source || (source === 'letterboxd' ? film.letterboxd : film.references?.some(([id]) => id === source))) &&
      (!activity || activityPredicates[activity](entryFor(film))));
    if (q) {
      const candidateIds = new Set(candidates.map(film => film.id));
      matches = matchTitles(index.filter(entry => candidateIds.has(entry[0])), q).map(entry => byId.get(entry[0]));
    } else matches = candidates;
    if (!coverage) matches = catalogueFilms(matches);
    if (sort === 'newest') matches.sort((a, b) => b.year - a.year);
    else if (sort === 'oldest') matches.sort((a, b) => (a.year || Infinity) - (b.year || Infinity));
    else if (sort === 'title') matches.sort((a, b) => filmName(a, language).localeCompare(filmName(b, language), language));
    else if (sort === 'myrating') matches.sort((a, b) => (entryFor(b).r || 0) - (entryFor(a).r || 0));
    else if (!q) matches.sort((a, b) => Number(Boolean(b.review)) - Number(Boolean(a.review)) || b.year - a.year);
    const count = format.format(matches.length);
    resultsCount.textContent = matches.length ? coverage === 'records' ? t(`Найдено записей: ${count}`, `${count} records found`) : t(`Найдено фильмов: ${count}`, `${count} films found`) :
      t('По этим условиям ничего не найдено.', 'No films match these filters.');
    results.replaceChildren();
    active.replaceChildren();
    for (const key of filterKeys) {
      if (!criteria[key] || key === 'sort' || key === 'coverage') continue;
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
    const indexToRestore = restore && anchor ? matches.findIndex(f => f.id === anchor) : -1;
    const target = Math.max(restore && state.limit ? state.limit : pageSize, Math.ceil((indexToRestore + 1) / pageSize) * pageSize);
    appendFilms(Math.min(target, matches.length));
    if (indexToRestore >= 0) {
      // The app first restores a pixel offset. Re-anchor to the film once
      // deferred pages around that offset have their actual layout heights.
      const card = document.getElementById('record-' + anchor);
      requestAnimationFrame(() => {
        if (!card?.isConnected) return;
        card.scrollIntoView({block:'center', behavior:'instant'});
        requestAnimationFrame(() => {
          if (card.isConnected) card.scrollIntoView({block:'center', behavior:'instant'});
        });
      });
    }
    Object.assign(state, criteria, {limit: Math.max(rendered, pageSize)});
    update(state);
  }
  search.oninput = () => {
    state.q = search.value;
    clearTimeout(queryTimer);
    queryTimer = setTimeout(refresh, 120);
  };
  form.addEventListener('change', event => {
    if (event.target === search) return;
    const {year, decade} = fields;
    if (year.value && decade.value && Math.floor(Number(year.value) / 10) * 10 !== Number(decade.value)) {
      if (event.target === year) decade.value = '';
      if (event.target === decade) year.value = '';
    }
    refresh();
  });
  form.onsubmit = event => { event.preventDefault(); refresh(); };
  reset.addEventListener('click', () => {
    for (const field of Object.values(fields)) field.value = '';
    coverage = '';
    refresh();
    search.focus();
  });
  // Keep the manual control for keyboards and WebViews without IntersectionObserver.
  let timer;
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    clearTimeout(timer);
    if (!host.isConnected || more.hidden) return observer.disconnect();
    if (entries[entries.length - 1].isIntersecting) timer = setTimeout(() => {
      if (host.isConnected && !document.hidden && document.activeElement !== more) advance(false);
    }, 220);
  }, {rootMargin:'0px 0px 360px'}) : null;
  function observeMore() {
    clearTimeout(timer);
    observer?.disconnect();
    if (!more.hidden) observer?.observe(more);
  }
  function advance(manual) {
    if (more.hidden) return;
    const firstNew = rendered;
    appendFilms(Math.min(rendered + pageSize, matches.length));
    state.limit = rendered;
    if (manual) document.getElementById('record-' + matches[firstNew].id)?.focus({preventScroll: true});
  }
  more.addEventListener('click', () => advance(true));
  results.addEventListener('click', event => {
    const card = event.target.closest('.wc-film');
    if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    history.replaceState({...history.state, wcAnchor:card.id.slice('record-'.length)}, '');
    if (!fromApp) {
      const url = new URL(card.href);
      for (const key of filterKeys) if (state[key]) url.searchParams.set(key, state[key]);
      if (state.limit > pageSize) url.searchParams.set('limit', String(state.limit));
      card.href = url.href;
    }
  });
  refresh(true);
}

async function mountFilm(host, id, language, listUrl) {
  const t = (ru, en) => language === 'ru' ? ru : en;
  const back = link(t('‹ Все фильмы', '‹ All films'), listUrl, 'wc-back');
  host.replaceChildren(back, node('p', 'wc-results-count', t('Загружаем карточку…', 'Loading the film…')));
  const [rows, posters] = await Promise.all([loadCatalogue(), getPosters()]);
  if (!host.isConnected || language !== document.documentElement.lang) return;
  const film = rows.find(row => row.id === id || row.review === id);
  if (!film) {
    host.lastElementChild.textContent = t('Фильм не найден.', 'Film not found.');
    return;
  }
  const card = node('article', 'wc-detail');
  const image = poster(film, posters);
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
  actions.append(link(t('Обсудить фильм','Discuss film'),
    base + 'profiles/?view=feed&film=' + encodeURIComponent(film.id), 'wc-secondary'));
  const external = letterboxdLink(film, language);
  if (external) actions.append(external);
  body.append(actions);
  if (film.review) {
    const guide = node('div');
    body.append(guide);
    import('../viewing-guide.js?v=2').then(module =>
      module.mountViewingGuide(guide, {id:film.review, language})).catch(() => {});
  }
  if (film.source && /^Q\d+$/.test(film.source)) {
    body.append(link(t('Данные о фильме на Wikidata', 'Film metadata on Wikidata'),
      'https://www.wikidata.org/wiki/' + film.source, 'wc-source'));
  }
  if (film.omdb) {
    body.append(link('Open Media Database', 'https://www.omdb.org/en/us/movie/' + film.omdb, 'wc-source'),
      ' · ', link('CC BY 2.0 DE', 'https://creativecommons.org/licenses/by/2.0/de/', 'wc-source'));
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
  state.limit = Math.min(300, Math.max(pageSize, Math.trunc(Number(params.get('limit'))) || pageSize));
  function start() {
    const language = document.documentElement.lang;
    button.textContent = language === 'ru' ? 'EN' : 'RU';
    button.setAttribute('aria-label', language === 'ru' ? 'Switch to English' : 'Переключить на русский');
    const host = node('div', 'world-catalogue');
    site.replaceChildren(host);
    const listUrl = new URL(location.href);
    listUrl.searchParams.delete('film');
    if (id) {
      if (params.has('limit')) listUrl.hash = 'record-' + id;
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
        listUrl.hash = '';
        listUrl.searchParams.delete('limit');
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
