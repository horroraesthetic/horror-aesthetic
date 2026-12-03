import {normalize} from '../film-library.js?v=3';

let catalogue;
function loadCatalogue() {
  catalogue ||= fetch(new URL('../data/world-horror-filters.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Film filters unavailable');
      return response.json();
    })
    .catch(() => {
      catalogue = undefined;
      return null;
    });
  return catalogue;
}

export async function mountWorldFilters(grid, {app = false} = {}) {
  const films = await loadCatalogue();
  if (!films || !grid.isConnected || grid.classList.contains('ha-world-filter-grid')) return;
  const rows = [...grid.children].map(element => {
    const film = films[element.dataset.worldFilm];
    return {
      element,
      searchText: normalize(film ? film.slice(0, 3).join(' ') : element.textContent),
      countries: film?.[3] || [],
    };
  });
  const countries = new Map(rows.flatMap(row => row.countries));
  const root = document.documentElement;
  const language = () => (root.dataset.l || root.lang) === 'ru' ? 'ru' : 'en';
  const storageKey = 'ha-world-filter-' + (app ? 'app' : 'site');
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch {}

  const form = document.createElement('form');
  form.className = 'ha-world-filters';
  form.innerHTML = '<div class="ha-world-fields">' +
    '<label><span></span><input type="search" maxlength="80"></label>' +
    '<label><span></span><select></select></label>' +
    '<button type="button"></button></div><p role="status"></p>';
  const [query, country, reset] = form.querySelectorAll('input,select,button');
  const [queryLabel, countryLabel] = form.querySelectorAll('label span');
  const status = form.querySelector('[role=status]');
  const staticCount = grid.previousElementSibling;
  if (staticCount?.hasAttribute('data-world-count')) staticCount.hidden = true;
  grid.before(form);
  grid.classList.add('ha-world-filter-grid');

  query.value = typeof saved?.query === 'string' ? saved.query.slice(0, 80) : '';
  function localize(selected) {
    const lang = language();
    queryLabel.textContent = lang === 'ru' ? 'Найти фильм в подборке' : 'Find a film in this collection';
    query.placeholder = lang === 'ru' ? 'Название или год' : 'Title or year';
    countryLabel.textContent = lang === 'ru' ? 'Страна производства' : 'Country of production';
    reset.textContent = lang === 'ru' ? 'Сбросить' : 'Clear';
    const labels = Array.from(countries, ([en, ru]) => [lang === 'ru' ? ru : en, en]);
    labels.sort(([a], [b]) => a.localeCompare(b, lang));
    country.replaceChildren(new Option(lang === 'ru' ? 'Все страны' : 'All countries', ''),
      ...labels.map(([label, key]) => new Option(label, key)));
    country.value = countries.has(selected) ? selected : '';
    country.disabled = !countries.size;
  }
  function apply() {
    const parts = normalize(query.value).split(' ').filter(Boolean);
    let visible = 0;
    for (const row of rows) {
      const byTitle = parts.every(part => row.searchText.includes(part));
      const byCountry = !country.value || row.countries.some(([en]) => en === country.value);
      row.element.hidden = !(byTitle && byCountry);
      if (!row.element.hidden) visible++;
    }
    status.textContent = language() === 'ru' ? 'Найдено ' + visible + ' из ' + rows.length :
      visible + ' of ' + rows.length + ' films';
    reset.disabled = !query.value && !country.value;
    try { sessionStorage.setItem(storageKey, JSON.stringify({query: query.value, country: country.value})); } catch {}
  }
  localize(saved?.country);
  apply();
  form.addEventListener('submit', event => { event.preventDefault(); apply(); });
  query.addEventListener('input', apply);
  country.addEventListener('change', apply);
  reset.addEventListener('click', () => {
    query.value = '';
    country.value = '';
    apply();
    query.focus();
  });
  if (!app) {
    new MutationObserver(() => {
      localize(country.value);
      apply();
    }).observe(root, {attributes: true, attributeFilter: ['data-l', 'lang']});
  }
}

const websiteGrid = document.querySelector('.ha-world-posters');
if (websiteGrid) mountWorldFilters(websiteGrid);
