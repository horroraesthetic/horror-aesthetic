import {mountProfileSearch} from './search.js?v=1';

const root = document.documentElement;
const buttons = document.querySelectorAll('[data-language]');
const params = new URL(location.href).searchParams;
const fromApp = params.get('from') === 'app' || navigator.userAgent.includes('HorrorAestheticApp');
let language = 'ru';
try { if (localStorage.getItem('ha-lang') === 'en') language = 'en'; } catch (_) {}
const translate = (ru, en) => language === 'ru' ? ru : en;

const directory = mountProfileSearch(document.getElementById('pd-host'), {
  translate, initialQuery:params.get('q'), fromApp,
  queryChanged(query) {
    const url = new URL(location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  },
});
if (fromApp) {
  for (const id of ['pd-my-profile', 'pd-messages', 'pd-connections', 'pd-add-profile']) {
    const link = document.getElementById(id);
    const url = new URL(link.href);
    url.searchParams.set('from', 'app');
    link.href = url;
  }
}

function localize() {
  root.lang = language;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  directory.localize();
}
for (const button of buttons) button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  localize();
});
localize();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
