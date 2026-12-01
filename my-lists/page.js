import {element, loadFilmIndex} from '../similar-films.js?v=4';
import {mountLists} from '../film-lists.js?v=2';

const root = document.documentElement;
const host = document.getElementById('film-lists');
const languages = document.querySelectorAll('[data-language]');
let language = 'ru';
let index;
let view;
try {
  if (localStorage.getItem('ha-lang') === 'en') language = 'en';
} catch (_) {}

function render() {
  root.lang = language;
  for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  if (index) mountLists(host, {index, diary:window.HA_DIARY, language, view});
}

function sync() {
  const url = new URL(location.href);
  view = {id:url.searchParams.get('list'), film:url.searchParams.get('film'),
    shared:url.hash.startsWith('#list=') ? url.hash.slice(6) : ''};
  render();
}

for (const button of languages) button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  render();
});
window.addEventListener('hashchange', sync);
window.addEventListener('popstate', sync);
window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
document.addEventListener('ha-account-data', event => {
  if (event.detail.scope || (event.detail.lists && !document.activeElement?.matches('#film-lists :is(input,textarea)'))) render();
});

async function load() {
  try {
    const [films] = await Promise.all([loadFilmIndex(), window.HA_DIARY?.ready()]);
    index = films;
    sync();
  } catch (_) {
    const ru = language === 'ru';
    const retry = element('button', 'fl-action', ru ? 'Повторить' : 'Try again');
    retry.addEventListener('click', load);
    host.replaceChildren(element('p', 'fl-status', ru ? 'Не удалось загрузить каталог.' : 'Could not load catalogue.'), retry);
  }
}
sync();
load();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
