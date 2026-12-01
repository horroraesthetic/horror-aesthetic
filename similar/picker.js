import {
  element, filmName, filmPoster, findFilms, loadFilmIndex,
  recommendationCards, recommendFilms, reviewURL,
} from '../similar-films.js?v=3';
import { mountAiPicker } from './ai-picker.js?v=2';

const root = document.documentElement;
const search = document.getElementById('similar-search');
const choices = document.getElementById('similar-choices');
const results = document.getElementById('similar-results');
const status = document.getElementById('similar-status');
const retry = document.getElementById('similar-retry');
const languages = document.querySelectorAll('[data-language]');
const modes = document.getElementById('similar-modes');
const modeButtons = modes.querySelectorAll('[data-mode]');
const filmPanel = document.getElementById('similar-film-panel');
const aiPanel = document.getElementById('similar-ai-panel');
const syncAi = mountAiPicker(choose);
const examples = ['ringu', 'kairo', 'halloween', 'tetsuo', 'exhuma-2024'];
let index;
let visible = [];
let selectedId;
let loadFailed = false;
let language = 'ru';
try {
  if (localStorage.getItem('ha-lang') === 'en') language = 'en';
} catch (_) {}

const t = (ru, en) => language === 'ru' ? ru : en;
const currentId = () => new URL(location.href).searchParams.get('film');
const currentMode = () => new URL(location.href).searchParams.get('mode') === 'ai' ? 'ai' : 'film';

function setMode(mode) {
  const url = new URL(location.href);
  if (mode === 'ai') url.searchParams.set('mode', 'ai');
  else url.searchParams.delete('mode');
  history.replaceState(null, '', url);
  render();
}

function choose(id) {
  if (!index.has(id)) return;
  const url = new URL(location.href);
  if (currentId() !== id || currentMode() === 'ai') {
    url.searchParams.set('film', id);
    url.searchParams.delete('mode');
    history.pushState(null, '', url);
  }
  selectedId = id;
  search.value = '';
  render();
  document.getElementById('similar-heading')?.focus();
}

function renderChoices() {
  choices.replaceChildren();
  if (!index) {
    status.textContent = loadFailed ? t('Не удалось загрузить каталог.', 'Could not load the catalogue.') :
      t('Загружаем фильмы…', 'Loading films…');
    return;
  }
  const query = search.value.trim();
  visible = query ? findFilms(index, query) :
    selectedId ? [] : examples.map(id => index.get(id)).filter(Boolean);
  status.textContent = query ? (visible.length ?
    t('Выберите фильм из списка.', 'Choose a film from the list.') :
    t('Фильм не найден. Попробуйте другое название.', 'No films found. Try another title.')) :
    currentId() && !selectedId ?
      t('Такого фильма нет в архиве. Введите другое название.', 'That film is out of the archive. Try another title.') :
      selectedId ? '' : t('Можно начать с этих фильмов.', 'Start with one of these films.');
  for (const film of visible) {
    const item = element('li');
    const button = element('button', 'ha-similar-choice');
    button.type = 'button';
    const title = filmName(film, language);
    const alternate = language === 'ru' ? film.en : film.ru;
    button.append(element('strong', '', title), element('span', 'ha-similar-year', String(film.year)));
    if (query && alternate !== title) button.append(element('small', '', alternate));
    button.addEventListener('click', () => choose(film.id));
    item.append(button);
    choices.append(item);
  }
}

function renderResults() {
  const film = currentMode() === 'film' && index?.get(selectedId);
  results.hidden = !film;
  results.replaceChildren();
  if (!film) return;
  const info = element('div');
  const heading = element('h2', '', filmName(film, language));
  heading.id = 'similar-heading';
  heading.tabIndex = -1;
  const metadata = [film.year, film.director].filter(Boolean).join(' · ');
  const read = element('a', 'ha-similar-more', t('Читать рецензию', 'Read the review'));
  read.href = reviewURL(film.id);
  const mapURL = new URL('../connections/', import.meta.url);
  mapURL.searchParams.set('film', film.id);
  const map = element('a', 'ha-similar-more', t('Карта связей', 'Film connections'));
  map.href = mapURL;
  const links = element('div', 'ha-similar-review-links');
  links.append(read, map);
  info.append(heading, element('p', 'ha-similar-year', metadata), links);
  const selection = element('div', 'ha-similar-selection');
  selection.append(filmPoster(film), info);

  const matches = recommendFilms(index, film.id);
  results.append(selection, element('h3', '', t('Что посмотреть дальше', 'What to watch next')));
  if (matches.length) results.append(recommendationCards(matches, language, choose));
  else results.append(element('p', 'ha-similar-status', t(
    'Для этого фильма пока мало данных. Попробуйте выбрать другой.',
    'There is limited information for this film. Try selecting another one.',
  )));
}

function render() {
  root.lang = language;
  search.placeholder = t('Название или год выпуска', 'Film title or release year');
  choices.setAttribute('aria-label', t('Выбор фильма', 'Film choices'));
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === language)));
  const mode = currentMode();
  modes.hidden = false;
  modes.setAttribute('aria-label', t('Режим подбора', 'Recommendation mode'));
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  filmPanel.hidden = mode !== 'film';
  aiPanel.hidden = mode !== 'ai';
  renderChoices();
  renderResults();
  syncAi({ index, selectedId, language, loadFailed, active: mode === 'ai' });
}

function syncSelection() {
  const id = currentId();
  selectedId = index?.has(id) ? id : null;
  search.value = '';
  render();
}

async function load() {
  loadFailed = false;
  retry.hidden = true;
  render();
  try {
    index = await loadFilmIndex();
    search.disabled = false;
    syncSelection();
  } catch (_) {
    loadFailed = true;
    retry.hidden = false;
    render();
  }
}

search.addEventListener('input', renderChoices);
search.form.addEventListener('submit', event => {
  event.preventDefault();
  if (visible[0]) choose(visible[0].id);
});
languages.forEach(button => button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  render();
}));
modeButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
retry.addEventListener('click', load);
window.addEventListener('popstate', syncSelection);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
render();
load();
