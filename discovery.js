import {element, filmName, filmPoster, findFilms, loadFilmIndex, reviewURL} from './similar-films.js?v=3';
import {blindClues, blindPool, filmConnections} from './discovery-data.js?v=1';

const root = document.documentElement;
const status = document.getElementById('discovery-status');
const retry = document.getElementById('discovery-retry');
const languages = document.querySelectorAll('[data-language]');
const blind = document.body.dataset.discovery === 'blind';
let index;
let loading = true;
let language = 'ru';
try {
  if (localStorage.getItem('ha-lang') === 'en') language = 'en';
} catch (_) {}
const t = (ru, en) => language === 'ru' ? ru : en;
const fromPair = ([ru, en]) => t(ru, en);

function mapURL(id) {
  const url = new URL('connections/', import.meta.url);
  url.searchParams.set('film', id);
  return url;
}

function action(text, href) {
  const node = element('a', 'ha-similar-open-review', text);
  node.href = href;
  return node;
}

function featuredFilm(film, id, links) {
  const title = element('h2', '', filmName(film, language));
  title.id = id;
  title.tabIndex = -1;
  const buttons = element('div', 'ha-discovery-actions');
  buttons.append(action(t('Читать рецензию', 'Read the review'), reviewURL(film.id)), ...links);
  const info = element('div');
  info.append(title, element('p', 'ha-similar-year', [film.year, film.director].filter(Boolean).join(' · ')), buttons);
  const block = element('div', 'ha-similar-selection');
  block.append(filmPoster(film), info);
  return block;
}

function blindScreening() {
  const level = document.getElementById('blind-level');
  const deal = document.getElementById('blind-deal');
  const content = document.getElementById('blind-content');
  const ranges = [['any', 'Любой', 'Any'], ['0-1', '0–1 / 5', '0–1 / 5'], ['2-3', '2–3 / 5', '2–3 / 5'], ['4-5', '4–5 / 5', '4–5 / 5']];
  let range = 'any';
  let offers = [];
  let revealed;
  const seen = new Set();

  function draw() {
    if (!index) return;
    const available = blindPool(index, range);
    const fresh = available.filter(film => !seen.has(film.id));
    const count = Math.min(3, available.length);
    const groups = [fresh];
    if (fresh.length < count) {
      const recent = new Set(offers.map(film => film.id));
      const used = available.filter(film => seen.has(film.id));
      groups.push(used.filter(film => !recent.has(film.id)), used.filter(film => recent.has(film.id)));
      seen.clear();
    }
    offers = [];
    for (const pool of groups) {
      while (offers.length < count && pool.length) {
        const [film] = pool.splice(Math.floor(Math.random() * pool.length), 1);
        offers.push(film);
        seen.add(film.id);
      }
    }
    revealed = null;
    paint();
  }

  function paint() {
    level.replaceChildren(...ranges.map(([key, ru, en]) => {
      const option = element('option', '', t(ru, en));
      option.value = key;
      return option;
    }));
    level.value = range;
    level.disabled = deal.disabled = !index;
    content.replaceChildren();
    if (!index) return;
    status.textContent = offers.length ? '' : t('Нет сеансов с таким уровнем жести.', 'No screenings match this gore level.');
    if (revealed) {
      const block = featuredFilm(revealed, 'blind-title', [action(t('Карта связей', 'Film connections'), mapURL(revealed.id))]);
      block.classList.add('ha-blind-reveal');
      block.lastElementChild.append(element('p', 'ha-similar-year', t('Жесть ', 'Gore ') + revealed.reviewGore + '/5'));
      content.append(block);
      return;
    }
    const list = element('ul', 'ha-blind-offers');
    for (const [position, film] of offers.entries()) {
      const item = element('li', 'ha-blind-card');
      const clue = element('p', 'ha-blind-clue', fromPair(blindClues[film.id]));
      clue.id = 'blind-clue-' + position;
      const gore = element('span', 'ha-blind-gore', t('Жесть ', 'Gore ') + film.reviewGore + '/5');
      const reveal = element('button', 'ha-similar-action', t('Открыть фильм', 'Reveal film'));
      reveal.type = 'button';
      reveal.setAttribute('aria-describedby', clue.id);
      reveal.addEventListener('click', () => {
        revealed = film;
        paint();
        document.getElementById('blind-title').focus();
      });
      item.append(gore, clue, reveal);
      list.append(item);
    }
    content.append(list);
  }

  level.addEventListener('change', () => {
    range = level.value;
    seen.clear();
    draw();
  });
  deal.addEventListener('click', draw);
  return {start: draw, paint};
}

function connectionMap() {
  const search = document.getElementById('connection-search');
  const choices = document.getElementById('connection-choices');
  const map = document.getElementById('connection-map');
  const sections = [
    ['versions', ['Версии и ремейки', 'Versions and remakes']],
    ['directors', ['Тот же режиссёр', 'Same director']],
    ['motifs', ['Общие мотивы', 'Shared motifs']],
  ];
  let selected = 'ringu';
  let suggestions = [];

  function select(id, link) {
    if (!index?.has(id)) return;
    if (id !== selected) history.pushState(null, '', link);
    selected = id;
    search.value = '';
    paint();
    document.getElementById('connection-title').focus();
  }

  function node(film, className) {
    const item = element('a', className);
    item.href = mapURL(film.id);
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      select(film.id, item.href);
    });
    return item;
  }

  function paintChoices() {
    suggestions = search.value.trim() ? findFilms(index, search.value, 6) : [];
    choices.replaceChildren(...suggestions.map(film => {
      const item = element('li');
      const link = node(film, 'ha-similar-choice ha-connection-choice');
      link.append(element('strong', '', filmName(film, language)), element('span', 'ha-similar-year', String(film.year)));
      item.append(link);
      return item;
    }));
    status.textContent = search.value.trim() && !suggestions.length ? t('Фильм не найден.', 'No films found.') : '';
  }

  function list(matches) {
    const items = element('ul', 'ha-connection-nodes');
    for (const {film, notes} of matches) {
      const item = element('li');
      const link = node(film, 'ha-connection-node');
      const info = element('div');
      info.append(element('strong', '', filmName(film, language) + ' (' + film.year + ')'),
        element('span', 'ha-connection-note', notes.map(fromPair).join(' · ')));
      link.append(filmPoster(film), info);
      item.append(link);
      items.append(item);
    }
    return items;
  }

  function paint() {
    search.placeholder = t('Название или год выпуска', 'Film title or release year');
    search.disabled = !index;
    if (!index) return;
    paintChoices();
    const source = index.get(selected);
    if (!source) return;
    const more = new URL('similar/', import.meta.url);
    more.searchParams.set('film', source.id);
    map.replaceChildren(featuredFilm(source, 'connection-title', [action(t('Подобрать похожие', 'Find similar films'), more)]));
    map.hidden = false;
    const links = filmConnections(index, source);
    const groups = sections.filter(([key]) => links[key].length);
    if (!groups.length) {
      map.append(element('p', 'ha-similar-status', t('В архиве пока нет связей для этого фильма.', 'No connections are recorded for this film yet.')));
      return;
    }
    const graph = element('div', 'ha-connection-graph');
    graph.style.setProperty('--branch-count', String(groups.length));
    for (const [key, name] of groups) {
      const group = element('section', 'ha-connection-branch');
      group.dataset.kind = key;
      const matches = links[key].slice(0, 12);
      group.append(element('h3', '', fromPair(name)), list(matches.slice(0, 3)));
      if (matches.length > 3) {
        const more = element('details');
        more.append(element('summary', '', t('Ещё ', 'Show ') + (matches.length - 3)), list(matches.slice(3)));
        group.append(more);
      }
      graph.append(group);
    }
    map.append(graph);
  }

  function start() {
    const requested = new URLSearchParams(location.search).get('film');
    selected = index.has(requested) ? requested : index.has('ringu') ? 'ringu' : index.keys().next().value;
    search.value = '';
    paint();
    if (requested && requested !== selected) {
      status.textContent = t('Этого фильма нет в архиве. Открыли карту для «', 'Film unavailable. Showing “') +
        filmName(index.get(selected), language) + t('».', '”.');
    }
  }

  search.addEventListener('input', paintChoices);
  search.form.addEventListener('submit', event => {
    event.preventDefault();
    if (suggestions[0]) select(suggestions[0].id, mapURL(suggestions[0].id));
  });
  window.addEventListener('popstate', () => { if (index) start(); });
  return {start, paint};
}

const page = blind ? blindScreening() : connectionMap();
function render() {
  root.lang = language;
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === language)));
  if (!index) status.textContent = loading ? t('Загружаем фильмы…', 'Loading films…') : t('Не удалось загрузить каталог.', 'Could not load the catalogue.');
  page.paint();
}

async function load() {
  loading = true;
  retry.hidden = true;
  render();
  try {
    const films = await loadFilmIndex();
    if (!films.size) throw new Error('Empty catalogue');
    index = films;
    page.start();
  } catch (_) {
    loading = false;
    retry.hidden = false;
    render();
  }
}

languages.forEach(button => button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  render();
}));
retry.addEventListener('click', load);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('sw.js', import.meta.url)).catch(() => {});
}
load();
