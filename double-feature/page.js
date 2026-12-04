import {element, filmName, filmPoster, loadFilmIndex, reviewURL} from '../similar-films.js?v=4';
import {createList, listLink, readLists} from '../film-list-store.js?v=2';
import {loadGuides, motifLabels} from '../viewing-data.js?v=2';
import {pairs, themes} from './pairs.js?v=1';

const root = document.documentElement;
const byId = id => document.getElementById(id);
const filters = byId('df-filters');
const theme = byId('df-theme');
const gore = byId('df-gore');
const unseen = byId('df-unseen');
const next = byId('df-next');
const retry = byId('df-retry');
const status = byId('df-status');
const result = byId('df-result');
const programme = byId('df-programme');
const languages = document.querySelectorAll('[data-language]');
const diary = window.HA_DIARY;
const ranges = {
  any: [['Любой', 'Any'], 0, 5],
  low: [['0–1 / 5', '0–1 / 5'], 0, 1],
  medium: [['До 3 / 5', 'Up to 3 / 5'], 0, 3],
  extreme: [['4–5 / 5', '4–5 / 5'], 4, 5],
};

let language = 'ru';
let available;
let dailyPair;
let programmePair;
const params = new URL(location.href).searchParams;
const programmeId = params.get('programme');
let selectedId = params.get('pair');
try { if (localStorage.getItem('ha-lang') === 'en') language = 'en'; } catch (_) {}

const t = (ru, en) => language === 'ru' ? ru : en;
const pairURL = id => {
  const url = new URL('./', import.meta.url);
  if (id) url.searchParams.set('pair', id);
  if (params.get('from') === 'app') url.searchParams.set('from', 'app');
  return url;
};

function programmeURL(pair) {
  const url = pairURL();
  url.searchParams.set('programme', pair.id);
  return url;
}

function programmeFromEntry(entry, index, guides) {
  if (!Array.isArray(entry?.films) || entry.films.length !== 2 ||
    entry.films[0] === entry.films[1] || !Object.hasOwn(motifLabels, entry.motif)) return null;
  const records = entry.films.map(id => index.get(id));
  const notes = entry.films.map(id => guides[id]);
  if (records.some(film => !film?.poster) || notes.some(guide => !guide?.motifs.includes(entry.motif))) return null;
  return {
    id: [...entry.films, entry.motif].join('~'), films: entry.films, records,
    title: motifLabels[entry.motif], guides: notes,
    minutes: notes[0].minutes + notes[1].minutes,
    note: [0, 1].map(languageIndex => notes.map(guide => guide.notes[languageIndex]).join(' ')),
  };
}

async function loadProgramme(index) {
  const [guides, calendar] = await Promise.all([
    loadGuides(),
    fetch(new URL('../data/daily-programme.json', import.meta.url)).then(response =>
      response.ok ? response.json() : null).catch(() => null),
  ]);
  if (calendar?.version === 1 && Array.isArray(calendar.entries) && calendar.entries.length) {
    const utcDay = Math.floor(Date.now() / 86400000);
    dailyPair = programmeFromEntry(calendar.entries[utcDay % calendar.entries.length], index, guides);
  }
  if (programmeId === 'today') programmePair = dailyPair;
  else if (programmeId) {
    const [first, second, motif, extra] = programmeId.split('~');
    if (extra === undefined) programmePair = programmeFromEntry({films:[first, second], motif}, index, guides);
  }
}

function renderProgramme() {
  programme.hidden = !dailyPair && !programmePair;
  if (programme.hidden) return;
  const pair = programmePair || dailyPair;
  const caption = element('h2', '', programmePair && programmePair.id !== dailyPair?.id
    ? t('Двойной сеанс', 'Double feature')
    : t('Сеанс дня', 'Today’s double feature'));
  caption.id = 'df-programme-title';
  const titles = pair.records.map(film => filmName(film, language)).join(' + ');
  const detail = element('p', '', titles + ' · ' + pair.minutes + t(' мин', ' min'));
  const action = element('a', 'ha-similar-action', programmePair
    ? t('Все двойные сеансы', 'Browse double features')
    : t('Открыть сеанс', 'Open screening'));
  action.href = programmePair ? pairURL() : programmeURL(pair);
  programme.replaceChildren(caption, detail, action);
}

function options(select, choices) {
  const old = select.value;
  select.replaceChildren(...choices.map(([value, labels]) => {
    const option = element('option', '', t(...labels));
    option.value = value;
    return option;
  }));
  select.value = old || 'any';
}

function renderLanguage() {
  root.lang = language;
  for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  options(theme, [['any', ['Любая', 'Any']], ...Object.entries(themes)]);
  options(gore, Object.entries(ranges).map(([id, [label]]) => [id, label]));
}

function matchingPairs() {
  const [, min, max] = ranges[gore.value];
  return available.filter(pair => {
    if (theme.value !== 'any' && theme.value !== pair.theme) return false;
    if (unseen.checked && pair.films.some(id => diary?.get(id)?.w)) return false;
    return gore.value === 'any' || (pair.level >= min && pair.level <= max);
  });
}

function card(film, position, guide) {
  const item = element('li', 'df-film');
  const info = element('div');
  const label = position === 0 ? t('Первый фильм', 'First film') : t('Второй фильм', 'Second film');
  const director = language === 'ru' ? film.directorRu : film.director;
  const details = [film.year, director, guide && guide.minutes + t(' мин', ' min')].filter(Boolean).join(' · ');
  const level = Number.isInteger(film.reviewGore) ? t('Жесть ', 'Gore ') + film.reviewGore + '/5' : '';
  const review = element('a', 'ha-similar-open-review', t('Рецензия', 'Review'));
  review.href = reviewURL(film.id);
  info.append(element('p', 'df-order', label), element('h3', '', filmName(film, language)),
    element('p', 'df-meta', details), element('p', 'df-meta', level));
  if (guide) info.append(element('p', 'df-film-note', t(...guide.notes)));
  info.append(review);
  item.append(filmPoster(film), info);
  return item;
}

function control(text, action) {
  const button = element('button', 'ha-similar-action', text);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function renderPair(pair) {
  const heading = element('h2', '', t(...pair.title));
  heading.id = 'df-title';
  const films = element('ol', 'df-films');
  films.append(...pair.records.map((film, position) => card(film, position, pair.guides?.[position])));
  const notes = [];
  if (!pair.guides) {
    const note = element('div', 'df-note');
    note.append(element('h3', '', t('Почему в таком порядке', 'Why this order')), element('p', '', t(...pair.note)));
    notes.push(note);
  }

  const actions = element('div', 'df-actions');
  const message = element('p', 'df-status');
  message.setAttribute('role', 'status');
  const linkField = element('input', 'df-share-field');
  linkField.hidden = true;
  linkField.readOnly = true;
  linkField.value = (pair.guides ? programmeURL(pair) : pairURL(pair.id)).href;
  linkField.setAttribute('aria-label', t('Ссылка на сеанс', 'Screening link'));
  const save = control(t('Сохранить в мои списки', 'Save to my lists'), () => {
    try {
      const existing = readLists().find(list => pair.title.includes(list.name) &&
        list.films.length === pair.films.length && list.films.every((id, i) => id === pair.films[i]));
      const list = existing || createList({name:t(...pair.title), description:t(...pair.note), films:pair.films});
      save.disabled = true;
      location.assign(listLink({id:list.id}));
    } catch (_) {
      message.textContent = t('Не удалось сохранить сеанс.', 'Could not save this screening.');
    }
  });
  const copy = control(t('Скопировать ссылку', 'Copy link'), async () => {
    try {
      await navigator.clipboard.writeText(linkField.value);
      message.textContent = t('Ссылка скопирована.', 'Link copied.');
    } catch (_) {
      linkField.hidden = false;
      linkField.select();
      message.textContent = t('Ссылка выделена для копирования.', 'Link selected for copying.');
    }
  });
  actions.append(save, copy, linkField);
  result.replaceChildren(heading, films, ...notes, actions, message);
}

function showPair(advance = false) {
  if (!available) return;
  renderProgramme();
  if (programmePair) {
    filters.hidden = true;
    status.hidden = true;
    result.hidden = false;
    renderPair(programmePair);
    return;
  }
  const matches = matchingPairs();
  const current = matches.findIndex(pair => pair.id === selectedId);
  const position = current < 0 ? 0 : (current + Number(advance)) % matches.length;
  const pair = matches[position];
  selectedId = pair?.id;
  const url = pairURL(selectedId);
  if (url.href !== location.href) history.replaceState(null, '', url);
  next.disabled = matches.length < 2;
  status.classList.toggle('df-sr', !!pair);
  status.textContent = pair ? t(...pair.title) : t('Нет пар с такими настройками.', 'No pairs match these filters.');
  result.hidden = !pair;
  if (pair) renderPair(pair);
}

for (const button of languages) {
  button.addEventListener('click', () => {
    language = button.dataset.language;
    try { localStorage.setItem('ha-lang', language); } catch (_) {}
    renderLanguage();
    showPair();
  });
}

filters.addEventListener('change', () => showPair());
next.addEventListener('click', () => showPair(true));
document.addEventListener('ha-diary', () => {
  if (unseen.checked) showPair();
});
window.addEventListener('pageshow', event => { if (event.persisted) showPair(); });

async function load() {
  retry.hidden = true;
  status.textContent = t('Загружаем сеансы…', 'Loading screenings…');
  try {
    const [index] = await Promise.all([loadFilmIndex(), diary?.ready()]);
    available = pairs.filter(pair => pair.films.every(id => index.has(id))).map(pair => {
      const records = pair.films.map(id => index.get(id));
      const levels = records.map(film => film.reviewGore);
      const level = levels.every(Number.isInteger) ? Math.max(...levels) : NaN;
      return {...pair, records, level};
    });
    await loadProgramme(index).catch(() => {});
    filters.disabled = false;
    showPair();
  } catch (_) {
    status.textContent = t('Не удалось загрузить сеансы.', 'Could not load screenings.');
    retry.hidden = false;
  }
}
retry.addEventListener('click', load);
renderLanguage();
load();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
