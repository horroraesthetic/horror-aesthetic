import {filmAliases, matchTitles, normalize} from './film-library.js?v=2';
import {element, filmName, filmPoster} from './similar-films.js?v=4';

const genres = [
  ['jhorror', 'Японский хоррор', 'J-Horror', ['J-Horror']],
  ['techno', 'Техно-хоррор', 'Techno-horror', ['Techno-horror', 'Screens and tapes']],
  ['ghosts', 'Призраки', 'Ghosts', ['Ghosts', 'Haunted houses']],
  ['folk', 'Фолк-хоррор', 'Folk horror', ['Folk horror']],
  ['body', 'Боди-хоррор', 'Body horror', ['Body horror']],
  ['slasher', 'Слэшер', 'Slasher', ['Slasher']],
  ['found', 'Найденная плёнка', 'Found footage', ['Found footage']],
  ['giallo', 'Джалло', 'Giallo', ['Giallo']],
  ['occult', 'Оккультизм', 'Occult', ['Occult', 'Ritual horror', 'Possession']],
  ['gothic', 'Готический хоррор', 'Gothic horror', ['Gothic horror']],
];
const goreLevels = [['', 'Любой', 'Any'], ['0', '0 / 5', '0 / 5'], ['0-1', '0–1 / 5', '0–1 / 5'],
  ['2-3', '2–3 / 5', '2–3 / 5'], ['4-5', '4–5 / 5', '4–5 / 5']];

export function createFinder(index) {
  const directorNames = new Map();
  for (const film of index.values()) {
    const key = normalize(film.director);
    if (!key || !film.directorRu) continue;
    if (!directorNames.has(key)) directorNames.set(key, new Set());
    directorNames.get(key).add(film.directorRu);
  }
  const entries = [...index.values()].sort((a, b) => b.rating - a.rating || a.year - b.year).map(film => {
    const numericYear = ' ' + film.year;
    const titles = [film.en, film.ru, ...filmAliases(film.id)];
    const directors = [film.director, ...(directorNames.get(normalize(film.director)) || [])];
    return [film.id, film.en + numericYear, film.ru + numericYear, 'review',
      directors.filter(Boolean).join(' '), film.reviewGore,
      [...titles, ...titles.map(title => title + numericYear)]];
  });
  const topics = new Map([...index.values()].map(film => [
    film.id, new Set([...film.features, ...film.collections].map(rule => rule[1])),
  ]));
  return ({query = '', genre = '', gore = ''} = {}) => {
    const labels = genres.find(([value]) => value === genre)?.[3];
    const [min, max = min] = gore.split('-').map(Number);
    const pool = entries.filter(row =>
      (!labels || labels.some(label => topics.get(row[0]).has(label))) &&
      (!gore || Number.isInteger(row[5]) && row[5] >= min && row[5] <= max));
    const matches = query.trim() ? matchTitles(pool, query) : pool;
    return matches.map(row => index.get(row[0]));
  };
}

export function mountFilmFinder(host, {find, language, state, linkFor, secondary}) {
  const ru = language === 'ru';
  const t = (a, b) => ru ? a : b;
  const form = element('form', 'hf-controls');
  form.setAttribute('role', 'search');
  const term = element('input');
  term.type = 'search';
  term.id = 'hf-query';
  term.enterKeyHint = 'search';
  term.autocomplete = 'off';
  term.placeholder = t('Название, год или режиссёр', 'Title, year or director');
  term.value = state.query;
  const queryLabel = element('label', 'hf-label', t('Найти фильм', 'Find a film'));
  queryLabel.htmlFor = term.id;
  const facets = element('div', 'hf-facets');
  function facet(key, title, options) {
    const label = element('label', 'hf-label', title);
    const select = element('select');
    for (const [value, nameRu, nameEn] of options) {
      const option = element('option', '', t(nameRu, nameEn));
      option.value = value;
      select.append(option);
    }
    select.value = state[key];
    select.addEventListener('change', () => { state[key] = select.value; resetList(); });
    label.append(select);
    facets.append(label);
    return select;
  }
  const genre = facet('genre', t('Поджанр', 'Subgenre'), [['', 'Все', 'All'], ...genres]);
  const gore = facet('gore', t('Уровень жести', 'Gore level'), goreLevels);
  const reset = element('button', 'hf-reset', t('Сбросить', 'Reset'));
  reset.type = 'button';
  const random = element('a', 'hf-random', t('Случайный из найденных', 'Pick one at random'));
  const actions = element('div', 'hf-actions');
  actions.append(random, reset);
  form.append(queryLabel, term, facets, actions);

  const status = element('p', 'hf-count');
  status.setAttribute('role', 'status');
  const list = element('ul', 'hf-results');
  const more = element('button', 'hf-more', t('Показать ещё', 'Show more'));
  more.type = 'button';
  let matches = [];
  let shown = 0;
  function appendCards() {
    const fragment = document.createDocumentFragment();
    for (const film of matches.slice(shown, shown + 18)) {
      const item = element('li', 'hf-result');
      const link = element('a', 'hf-film');
      link.href = linkFor(film);
      const body = element('div', 'hf-meta');
      const director = ru ? film.directorRu : film.director;
      const line = [film.year, director].filter(Boolean).join(' · ');
      body.append(element('strong', '', filmName(film, language)), element('span', 'hf-details', line));
      const signals = film.features.slice(0, 1).map(pair => t(pair[0], pair[1]));
      if (Number.isInteger(film.reviewGore)) signals.push(t('Жесть ', 'Gore ') + film.reviewGore + '/5');
      if (signals.length) body.append(element('span', 'hf-signals', signals.join(' · ')));
      link.append(filmPoster(film), body);
      item.append(link);
      const action = secondary?.(film);
      if (action) item.append(action);
      fragment.append(item);
    }
    list.append(fragment);
    shown += 18;
    more.hidden = shown >= matches.length;
  }
  function resetList() {
    matches = find(state);
    shown = 0;
    list.replaceChildren();
    status.textContent = matches.length ? t('Найдено ', 'Results ') + matches.length :
      t('Ничего не найдено. Попробуйте другое название или снимите фильтр.', 'Nothing found. Try another title or clear a filter.');
    reset.hidden = !state.query && !state.genre && !state.gore;
    random.hidden = matches.length < 2;
    if (!random.hidden) random.href = linkFor(matches[Math.floor(Math.random() * matches.length)]);
    appendCards();
  }
  term.addEventListener('input', () => { state.query = term.value; resetList(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (matches[0] && state.query.trim()) location.assign(linkFor(matches[0]));
  });
  reset.addEventListener('click', () => {
    term.value = genre.value = gore.value = state.query = state.genre = state.gore = '';
    resetList();
    term.focus();
  });
  more.addEventListener('click', appendCards);
  host.replaceChildren(form, status, list, more);
  resetList();
  return term;
}
