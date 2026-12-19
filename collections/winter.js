import {normalize} from '../film-library.js?v=4';

const batch = 24;
const root = document.documentElement;
const language = () => (root.dataset.l || root.lang).startsWith('ru') ? 'ru' : 'en';
const text = (ru, en) => language() === 'ru' ? ru : en;
function node(tag, className, value) {
  const item = document.createElement(tag);
  item.className = className;
  if (value) item.textContent = value;
  return item;
}

// Use existing app cards for films with artwork. Keep the rest compact and
// searchable, without substituting a generic image for a film's poster.
export function renderAppWinter(host, collection, {diary, card, posterPath, byId, lang}) {
  const grid = node('div', 'winter-grid');
  const entries = diary.all();
  const films = new Map();
  for (const id of collection.films) {
    const film = diary.film(id);
    if (!film) throw new Error('Film missing from catalogue: ' + id);
    films.set(id, film);
    if (posterPath(id) && byId[id]) {
      grid.insertAdjacentHTML('beforeend', card(byId[id], entries));
      grid.lastElementChild.classList.add('winter-poster');
      continue;
    }
    const link = node('a', 'pc winter-entry');
    link.href = '#film/' + id;
    link.dataset.worldFilm = id;
    const copy = node('span','winter-copy');
    const country = film.countries.map(c => c[lang === 'ru' ? 2 : 1]).join(', ');
    copy.append(node('b', '', film[lang]),
      node('small','', [film.year, country, film.director].filter(Boolean).join(' · ')));
    link.append(copy);
    grid.append(link);
  }
  host.replaceChildren(grid);
  mount(grid, collection.chapters, collection.latestReviews, films);
}

function mount(grid, chapters, latestReviews, films) {
  const latest = new Set(latestReviews);
  const app = Boolean(films);
  const storage = 'ha-winter-filters-' + (app ? 'app' : 'web');
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(storage)); } catch {}
  const starts = new Map(chapters.map(c => [c.first,c.id]));
  const countries = new Map();
  const slots = new Map();
  let section;
  const rows = [...grid.children].map(element => {
    const id = element.dataset.worldFilm;
    section = starts.get(id) || section;
    const film = films?.get(id);
    const origins = film ? film.countries.map(c => c.slice(1)) : JSON.parse(element.dataset.regions);
    for (const [en,ru] of origins) countries.set(en,ru);
    const recent = latest.has(id);
    const title = film ? [film.en,film.ru,film.original,film.directorRu].join(' ') :
      [...element.querySelectorAll('b span')].map(n => n.textContent).concat(element.dataset.aliases).join(' ');
    const credits = film ? [film.year,film.director] : [element.querySelector('small').textContent];
    const search = normalize([title, ...credits, ...origins.flat()].join(' '));
    const poster = element.classList.contains('winter-poster');
    const key = section + poster;
    const slot = slots.get(key) || 0;
    slots.set(key,slot+1);
    return {element, section, origins, recent, search, poster, slot};
  });
  // Mix the eight chapters from the first screen, keeping full posters together.
  rows.sort((a,b) => b.poster - a.poster || a.slot - b.slot);
  grid.replaceChildren(...rows.map(row => row.element));
  const form = node('form','winter-tools');
  form.innerHTML = '<div class="winter-fields">' +
    '<input type="search" maxlength="90" autocomplete="off">' +
    '<select name="chapter"></select><select name="country"></select></div>' +
    '<div class="winter-actions"><button type="button" class="winter-reviewed"></button>' +
    '<button type="button" class="winter-random"></button></div>' +
    '<div class="winter-info"><span role="status"></span><button type="reset"></button></div>';
  const [query,chapter,country,reviewed,pick,reset] = form.querySelectorAll('input,select,button');
  const status = form.querySelector('[role=status]');
  const more = node('button','winter-more');
  more.type = 'button';
  if (!latest.size) reviewed.hidden = true;
  grid.before(form);
  grid.after(more);
  if (!app) form.previousElementSibling.hidden = true;
  query.value = typeof saved?.q === 'string' ? saved.q.slice(0,90) : '';
  let onlyLatest = saved?.latest === true;
  let limit = Number.isInteger(saved?.limit) ? Math.min(rows.length, Math.max(batch,saved.limit)) : batch;
  let matches = [];

  function labels(topic, region) {
    const lang = language();
    query.placeholder = text('Название, год или режиссёр','Title, year or director');
    query.setAttribute('aria-label', text('Поиск в зимней подборке','Search winter films'));
    chapter.setAttribute('aria-label',text('Зимняя тема','Winter theme'));
    country.setAttribute('aria-label',text('Страна производства','Country of production'));
    chapter.replaceChildren(new Option(text('Все темы','All themes'),''),
      ...chapters.map(c => new Option(c[lang],c.id)));
    chapter.value = chapters.some(c => c.id === topic) ? topic : '';
    const options = Array.from(countries, ([en,ru]) => new Option(text(ru,en),en));
    country.replaceChildren(new Option(text('Все страны','All countries'),''),
      ...options.sort((a,b) => a.text.localeCompare(b.text,lang)));
    country.value = countries.has(region) ? region : '';
    reviewed.textContent = text('Новые рецензии','New reviews');
    pick.textContent = text('Случайный фильм','Random film');
    reset.textContent = text('Сбросить','Reset');
  }
  function apply() {
    const words = normalize(query.value).split(' ').filter(Boolean);
    matches = rows.filter(row =>
      (!chapter.value || row.section === chapter.value) &&
      (!country.value || row.origins.some(([en]) => en === country.value)) &&
      (!onlyLatest || row.recent) && words.every(word => row.search.includes(word)));
    const visible = new Set(matches.slice(0,limit));
    grid.classList.toggle('winter-single', !!matches[0]?.poster && !matches[1]?.poster);
    for (const row of rows) row.element.hidden = !visible.has(row);
    reviewed.setAttribute('aria-pressed',String(onlyLatest));
    reset.disabled = !query.value && !chapter.value && !country.value && !onlyLatest;
    pick.disabled = !matches.length;
    status.textContent = matches.length
      ? text('Найдено ' + matches.length + ' из ' + rows.length, matches.length + ' of ' + rows.length + ' films')
      : text('Ничего не найдено','No films found');
    more.hidden = limit >= matches.length;
    more.textContent = text('Показать ещё','Show more') + ' · ' + visible.size + ' / ' + matches.length;
    try {
      sessionStorage.setItem(storage, JSON.stringify({q:query.value,topic:chapter.value,
        region:country.value,latest:onlyLatest,limit}));
    } catch {}
  }
  function filter() { limit = batch; apply(); }
  query.oninput = chapter.onchange = country.onchange = filter;
  reviewed.onclick = () => { onlyLatest = !onlyLatest; filter(); };
  form.onsubmit = event => event.preventDefault();
  form.onreset = event => {
    event.preventDefault();
    query.value = chapter.value = country.value = '';
    onlyLatest = false;
    filter();
  };
  more.onclick = () => {
    const next = matches[limit];
    limit += batch;
    apply();
    if (next) (app ? next.element : next.element.querySelector('a')).focus({preventScroll:true});
  };
  pick.onclick = () => {
    const choice = matches[Math.floor(Math.random()*matches.length)];
    if (choice) (app ? choice.element : choice.element.querySelector('a')).click();
  };
  labels(saved?.topic,saved?.region);
  apply();
  if (!app) new MutationObserver(() => {
    labels(chapter.value,country.value);
    apply();
  }).observe(root,{attributes:true,attributeFilter:['data-l','lang']});
}

const website = document.querySelector('.winter-grid[data-chapters]');
if (website) mount(website, JSON.parse(website.dataset.chapters), JSON.parse(website.dataset.latest || '[]'));
