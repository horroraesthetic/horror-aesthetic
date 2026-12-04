import {element, filmPoster, loadFilmIndex, reviewURL} from '../similar-films.js?v=4';
import {catalogueLink} from '../film-library.js?v=2';

const diary = window.HA_DIARY;
const root = document.documentElement;
const byId = id => document.getElementById(id);
const grid = byId('sr-grid');
const editor = byId('sr-editor');
const form = byId('sr-form');
const filter = byId('sr-filter');
const order = byId('sr-sort');
const params = new URLSearchParams(location.search);
const view = params.get('view');
const listFilter = view === 'watchlist' ? 'planned' : view === 'liked' ? 'liked' : '';
const languages = document.querySelectorAll('[data-language]');
const fields = form.elements;
const status = byId('sr-status');
const error = byId('sr-editor-error');
let language = 'en';
let index = new Map();
let editing;

try { if (localStorage.getItem('ha-lang') === 'ru') language = 'ru'; } catch (_) {}
const t = (ru, en) => language === 'ru' ? ru : en;
const format = (date, options) => new Intl.DateTimeFormat(language, {...options,timeZone:'UTC'}).format(date);
const dateObject = date => new Date(date + 'T12:00:00Z');
const dateLabel = date => format(dateObject(date), {year:'numeric', month:'short', day:'numeric'});
const statusText = value => ({seen:t('Просмотрено', 'Watched'), want:t('Хочу посмотреть', 'Watchlist')})[value] ||
  t('Без отметки', 'Unmarked');

function rowFor(id, entry = diary.get(id)) {
  const film = index.get(id);
  const known = diary.film(id);
  const name = film?.[language] || known?.[language] || entry.title || id;
  const href = film || known?.review ? reviewURL(film?.id || known.review) : known && catalogueLink(known.id);
  const dates = diary.viewingDates(entry);
  return {id, entry, film, name, href, dates, year:film?.year || known?.year || entry.year, last:dates.at(-1)};
}

function editorFor(row, log) {
  editing = row.id;
  const entry = diary.get(row.id);
  byId('sr-editor-title').textContent = row.name;
  byId('sr-dates').textContent = row.dates.length ?
    t('Даты просмотров', 'Viewing dates') + ' · ' + row.dates.slice().reverse().map(dateLabel).join(' · ') : '';
  fields.state.value = log ? 'seen' : diary.status(entry);
  fields.date.max = diary.today();
  fields.date.value = log ? diary.today() : '';
  fields.date.disabled = fields.state.value !== 'seen';
  fields.rating.value = entry.r || 0;
  fields.note.value = entry.note || '';
  byId('sr-remove').hidden = !Object.keys(entry).length;
  error.textContent = '';
  editor.showModal();
  (log ? fields.date : fields.state).focus();
}

function button(text, action, kind) {
  const node = element('button', 'ha-similar-action', text);
  node.type = 'button';
  node.dataset.control = kind;
  node.addEventListener('click', action);
  return node;
}

function renderRow(row) {
  const {entry, film, name, href, id, year} = row;
  const card = element('article', 'sr-card');
  card.dataset.id = id;
  const heading = element('h3');
  const label = element(href ? 'a' : 'span', '', name);
  if (href) label.href = href;
  heading.append(label);
  const director = language === 'ru' ? film?.directorRu : film?.director;
  const rating = entry.r ? new Intl.NumberFormat(language).format(entry.r / 2) + '/5' : '';
  const count = entry.w ? t('Просмотров ', 'Viewings ') + Math.max(row.dates.length, 1) : '';
  const date = entry.w && row.last ? dateLabel(row.last) : statusText(diary.status(entry));
  const body = element('div');
  body.append(heading, element('p', 'sr-meta', [year, director, date, rating, count].filter(Boolean).join(' · ')));
  if (entry.note) body.append(element('p', 'sr-note', entry.note));
  const previous = Array.isArray(entry.priorRatings) ? entry.priorRatings.filter(Number.isInteger) : [];
  if (previous.length) body.append(element('p', 'sr-meta',
    t('Прежние оценки', 'Previous ratings') + ' · ' + previous.map(value => value / 2 + '/5').join(', ')));
  const controls = element('div', 'sr-card-actions');
  controls.append(button(entry.w ? t('Пересмотр', 'Rewatch') : t('Записать просмотр', 'Log viewing'),
    () => editorFor(row, true), 'log'));
  controls.append(button(t('Изменить', 'Edit'), () => editorFor(row, false), 'edit'));
  card.append(filmPoster(film || {}), body, controls);
  return card;
}

function renderStats(rows) {
  const watched = rows.filter(row => row.entry.w);
  const rated = watched.filter(row => row.entry.r > 0);
  const average = rated.length && rated.reduce((sum, row) => sum + row.entry.r, 0) / rated.length / 2;
  byId('sr-seen').textContent = watched.length;
  byId('sr-viewings').textContent = watched.reduce((sum, row) => sum + Math.max(1, row.dates.length), 0);
  byId('sr-planned').textContent = rows.filter(row => diary.status(row.entry) === 'want').length;
  byId('sr-average').textContent = rated.length ?
    new Intl.NumberFormat(language, {minimumFractionDigits:1, maximumFractionDigits:1}).format(average) + ' / 5' : '—';

  const tally = new Map();
  for (const date of watched.flatMap(row => row.dates)) {
    const month = date.slice(0, 7);
    tally.set(month, (tally.get(month) || 0) + 1);
  }
  const now = new Date();
  const recent = Array.from({length:6}, (_, i) => {
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth() - 5 + i, 1));
    return {date, count:tally.get(date.toISOString().slice(0, 7)) || 0};
  });
  const max = Math.max(...recent.map(month => month.count));
  byId('sr-chart').hidden = !max;
  byId('sr-months').replaceChildren(...recent.map(({date, count}) => {
    const item = element('li');
    const bar = element('span', 'sr-meter');
    bar.setAttribute('aria-hidden', 'true');
    const fill = element('span');
    fill.style.setProperty('--sr-level', (max ? count / max * 100 : 0) + '%');
    bar.append(fill);
    item.append(element('strong', '', String(count)), bar, element('span', '', format(date, {month:'short'})));
    return item;
  }));
}

function render() {
  const saved = Object.entries(diary.all()).map(([id, entry]) => rowFor(id, entry));
  const visible = saved.filter(({entry}) => ({
    seen:entry.w, planned:diary.status(entry) === 'want', liked:entry.l, all:true,
  })[filter.value]);
  const sort = order.value;
  const sorters = {
    title:(a, b) => a.name.localeCompare(b.name, language),
    year:(a, b) => (b.year || 0) - (a.year || 0),
    rating:(a, b) => (b.entry.r || 0) - (a.entry.r || 0),
    recent:listFilter ? (a, b) => (b.entry.t || 0) - (a.entry.t || 0) :
      (a, b) => (b.last || '').localeCompare(a.last || '') || (b.entry.t || 0) - (a.entry.t || 0),
  };
  visible.sort((a, b) => sorters[sort](a, b) || sorters.title(a, b));
  if (!listFilter) renderStats(saved);
  grid.replaceChildren();
  if (!visible.length) {
    const empty = listFilter === 'planned' ? t('Сохрани фильм кнопкой «Хочу посмотреть» в его карточке.', 'Save a film using the Watchlist button on its page.') :
      listFilter === 'liked' ? t('Отметь фильм кнопкой «Нравится» в его карточке.', 'Like a film on its page to see it here.') :
        t('Здесь пока нет записей. Открой фильм в каталоге, чтобы начать дневник.', 'This view has no entries yet. Open a film from the catalogue to start your diary.');
    grid.append(element('p', 'sr-empty', empty));
    return;
  }
  const grouped = filter.value === 'seen' && sort === 'recent';
  let previous;
  let section = grid;
  for (const row of visible) {
    const month = row.last?.slice(0, 7) || '';
    if (grouped && month !== previous) {
      section = element('section');
      const heading = element('h2', 'sr-month-title', month ?
        format(dateObject(month + '-01'), {year:'numeric', month:'long'}) : t('Без даты', 'Undated'));
      section.append(heading);
      grid.append(section);
      previous = month;
    }
    section.append(renderRow(row));
  }
}

function localize() {
  root.lang = language;
  if (listFilter) {
    const title = listFilter === 'planned' ? statusText('want') : t('Нравится', 'Liked');
    byId('sr-title').textContent = title;
    document.title = title + ' | HORROR AESTHETIC';
  }
  for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  const setOptions = (select, labels) => [...select.options].forEach((option, i) => { option.textContent = labels[i]; });
  setOptions(filter, [statusText('seen'), statusText('want'), t('Понравилось', 'Liked'), t('Все записи', 'All entries')]);
  setOptions(order, [listFilter ? t('Сначала последние', 'Most recent first') : t('По дате просмотра', 'By viewing date'), t('По названию', 'By title'),
    t('По году выхода', 'By release year'), t('По оценке', 'By rating')]);
  setOptions(fields.state, ['seen', 'want', ''].map(statusText));
  fields.rating.replaceChildren(...Array.from({length:11}, (_, value) => {
    const option = element('option', '', value ? new Intl.NumberFormat(language).format(value / 2) + ' / 5' : t('Без оценки', 'Unrated'));
    option.value = value;
    return option;
  }));
}

for (const button of languages) button.addEventListener('click', () => {
  language = button.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  localize();
  render();
});
filter.addEventListener('change', render);
order.addEventListener('change', render);
fields.state.addEventListener('change', () => { fields.date.disabled = fields.state.value !== 'seen'; });
byId('sr-cancel').addEventListener('click', () => editor.close());
byId('sr-remove').addEventListener('click', () => {
  if (!confirm(t('Удалить эту запись из дневника?', 'Delete this diary entry?'))) return;
  if (diary.set(editing, {w:0, wl:0, l:0, r:0, note:'', viewings:[], priorRatings:[]}) === false) {
    error.textContent = t('Не удалось удалить запись.', 'Could not delete the entry.');
    return;
  }
  editor.close();
  (listFilter ? order : filter).focus();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const entry = diary.get(editing);
  const state = fields.state.value;
  const date = fields.date.disabled ? '' : fields.date.value;
  const rating = Number(fields.rating.value);
  const note = fields.note.value;
  const saved = date ? diary.recordViewing(editing, date, rating, note) : diary.set(editing, {
    w:state === 'seen' ? entry.w || diary.today() : 0, wl:state === 'want' ? 1 : 0, r:rating, note,
  });
  if (saved === false) {
    error.textContent = t('Не удалось сохранить запись.', 'Could not save this entry.');
    return;
  }
  if (!listFilter && state === 'seen') filter.value = 'seen';
  if (!listFilter && state === 'want') filter.value = 'planned';
  render();
  editor.close();
  const stored = [...grid.querySelectorAll('.sr-card')].find(card => card.dataset.id === editing);
  (stored?.querySelector('[data-control="edit"]') || (listFilter ? order : filter)).focus();
  status.textContent = t('Запись сохранена.', 'Entry saved.');
});

byId('sr-export').addEventListener('click', () => {
  const items = Object.entries(diary.all()).map(([id, entry]) => {
    const known = diary.film(id);
    return {
      id, title:known?.en || entry.title || id, year:known?.year || entry.year,
      status:entry.w ? 'seen' : entry.wl ? 'planned' : '', watched:entry.w || '',
      rating:(entry.r || 0) / 2, liked:!!entry.l, note:entry.note || '', priorRatings:entry.priorRatings || [],
      viewings:diary.viewingDates(entry),
    };
  });
  const blob = new Blob([JSON.stringify({format:'ha-screening-room', version:3, items}, null, 2)], {type:'application/json'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'horror-aesthetic-screening-room.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
byId('sr-import').addEventListener('click', () => byId('sr-file').click());
byId('sr-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const items = Array.isArray(data) ? data : data?.items;
    if (!Array.isArray(items) || items.some(item => typeof item?.title !== 'string' || !item.title.trim()) ||
        !diary.importScreenings(items)) throw new Error('Invalid backup');
    status.textContent = t('Записи импортированы.', 'Entries imported.');
  } catch (_) {
    status.textContent = t('Не удалось импортировать файл дневника.', 'Could not import the diary file.');
  } finally { event.target.value = ''; }
});

if (listFilter) {
  document.body.classList.add('sr-list-view');
  filter.value = listFilter;
  filter.hidden = document.querySelector('label[for="sr-filter"]').hidden = true;
  byId('sr-stats').hidden = byId('sr-chart').hidden = document.querySelector('.sr-backup').hidden = true;
}
localize();
const [films] = await Promise.all([loadFilmIndex().catch(() => new Map()), diary.ready()]);
index = films;
byId('sr-filters').disabled = false;
document.addEventListener('ha-diary', render);
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
render();
byId('sr-export').disabled = false;
byId('sr-import').disabled = false;
const requested = params.get('film');
if (requested && (index.has(requested) || diary.film(requested))) {
  editorFor(rowFor(requested), true);
  const url = new URL(location.href);
  url.searchParams.delete('film');
  history.replaceState(null, '', url);
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
