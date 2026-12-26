import {mountProfileSearch} from './search.js?v=2';
import {mountFeed} from './feed.js?v=2';

const root = document.documentElement;
const buttons = document.querySelectorAll('[data-language]');
const params = new URL(location.href).searchParams;
const fromApp = params.get('from') === 'app' || navigator.userAgent.includes('HorrorAestheticApp');
const clubs = params.get('view') === 'clubs';
const feed = params.get('view') === 'feed';
document.body.classList.toggle('pd-feed-view',feed||clubs);
document.body.classList.toggle('pd-chat',clubs&&params.has('club'));
let language = 'ru';
try { if (localStorage.getItem('ha-lang') === 'en') language = 'en'; } catch (_) {}
const translate = (ru, en) => language === 'ru' ? ru : en;
const host = document.getElementById('pd-host');
document.getElementById(clubs ? 'pd-clubs' : feed ? 'pd-feed' : 'pd-people').setAttribute('aria-current','page');
if (fromApp) {
  for (const link of document.querySelectorAll('.pd-page main a[id], #pd-my-profile')) {
    const url = new URL(link.href);
    url.searchParams.set('from', 'app');
    link.href = url;
  }
}
const directory = clubs ? (await import('./clubs.js?v=1')).mountClubs(host,{translate,params,fromApp}) : feed ? mountFeed(host, {translate, params, fromApp}) : mountProfileSearch(host, {
  translate, initialQuery:params.get('q'), fromApp,
  queryChanged(query) {
    const url = new URL(location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  },
});

function localize() {
  root.lang = language;
  document.title = (clubs ? translate('Киноклубы','Film clubs') : feed ? translate('Лента зрителей','Community feed') : translate('Профили','Profiles')) + ' · HORROR AESTHETIC';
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
