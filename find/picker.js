import {element, loadFilmIndex, reviewURL} from '../similar-films.js?v=4';
import {createFinder, mountFilmFinder} from '../film-finder.js?v=1';
import {mountProfileSearch} from '../profiles/search.js?v=1';
import {profileQuery} from '../profiles/search-api.js?v=1';

const root = document.documentElement;
const host = document.getElementById('hf-host');
const profilesHost = document.getElementById('pd-in-finder');
const modes = document.querySelectorAll('[data-search-mode]');
const languages = document.querySelectorAll('[data-language]');
const params = new URL(location.href).searchParams;
const initialQuery = profileQuery(params.get('q'));
let mode = params.get('mode') === 'profiles' || initialQuery.startsWith('@') ? 'profiles' : 'films';
let directoryQuery = mode === 'profiles' ? initialQuery : '';
const state = {query: mode === 'films' ? initialQuery : '', genre: '', gore: ''};
const fromApp = params.get('from') === 'app' || navigator.userAgent.includes('HorrorAestheticApp');
let language = 'ru';
let find;
let directory;
let loadingFilms = false;
try {
  if (localStorage.getItem('ha-lang') === 'en') language = 'en';
} catch (_) {}
const translate = (ru, en) => language === 'ru' ? ru : en;

function updateURL() {
  const url = new URL(location.href);
  if (mode === 'profiles') url.searchParams.set('mode', 'profiles');
  else url.searchParams.delete('mode');
  const query = mode === 'profiles' ? directoryQuery : profileQuery(state.query);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  history.replaceState(null, '', url);
}

function render() {
  root.lang = language;
  for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  document.getElementById('hf-search-modes').setAttribute('aria-label', translate('Тип поиска', 'Search type'));
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.searchMode === mode));
  host.hidden = mode !== 'films';
  profilesHost.hidden = mode !== 'profiles';
  if (mode === 'profiles') {
    if (directory) directory.localize();
    else directory = mountProfileSearch(profilesHost, {
      translate, initialQuery:directoryQuery, fromApp,
      queryChanged(query) { directoryQuery = query; updateURL(); },
    });
    return;
  }
  if (!find) { loadFilms(); return; }
  mountFilmFinder(host, {
    find, language, state, linkFor: film => reviewURL(film.id),
    secondary(film) {
      const link = element('a', 'hf-secondary', translate('Карта связей', 'Film connections'));
      const url = new URL('../connections/', import.meta.url);
      url.searchParams.set('film', film.id);
      link.href = url;
      return link;
    },
  });
}

async function loadFilms() {
  if (loadingFilms) return;
  loadingFilms = true;
  try {
    find = createFinder(await loadFilmIndex());
    if (mode === 'films') render();
  } catch (_) {
    const retry = element('button', 'hf-more', translate('Повторить', 'Try again'));
    retry.type = 'button';
    retry.addEventListener('click', loadFilms);
    host.replaceChildren(element('p', 'hf-count', translate('Не удалось загрузить каталог.', 'Could not load the catalogue.')), retry);
  } finally { loadingFilms = false; }
}

function switchMode(next, query) {
  if (mode === next) return;
  mode = next;
  if (next === 'profiles') directoryQuery = query ?? (directory ? directoryQuery : profileQuery(state.query));
  updateURL();
  render();
  if (query !== undefined) {
    directory.setQuery(query);
    directory.focus();
  }
}
for (const button of modes) button.addEventListener('click', () => switchMode(button.dataset.searchMode));
host.addEventListener('input', event => {
  if (event.target.type !== 'search') return;
  const query = profileQuery(event.target.value);
  if (query.startsWith('@')) {
    state.query = '';
    switchMode('profiles', query);
  }
  else updateURL();
});
for (const button of languages) button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  render();
});
render();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
