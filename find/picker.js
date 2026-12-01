import {element, loadFilmIndex, reviewURL} from '../similar-films.js?v=4';
import {createFinder, mountFilmFinder} from '../film-finder.js?v=1';

const root = document.documentElement;
const host = document.getElementById('hf-host');
const buttons = document.querySelectorAll('[data-language]');
const state = {query: '', genre: '', gore: ''};
let language = 'ru';
let find;
try {
  if (localStorage.getItem('ha-lang') === 'en') language = 'en';
} catch (_) {}

function render() {
  root.lang = language;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  if (!find) return;
  mountFilmFinder(host, {
    find, language, state, linkFor: film => reviewURL(film.id),
    secondary(film) {
      const link = element('a', 'hf-secondary', language === 'ru' ? 'Карта связей' : 'Film connections');
      const url = new URL('../connections/', import.meta.url);
      url.searchParams.set('film', film.id);
      link.href = url;
      return link;
    },
  });
}

for (const button of buttons) button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  render();
});
render();
async function load() {
  try {
    const index = await loadFilmIndex();
    find = createFinder(index);
    render();
  } catch (_) {
    const ru = language === 'ru';
    const retry = element('button', 'hf-more', ru ? 'Повторить' : 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', load);
    host.replaceChildren(element('p', 'hf-count', ru ? 'Не удалось загрузить каталог.' : 'Could not load the catalogue.'), retry);
  }
}
load();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
