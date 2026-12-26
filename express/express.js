import {nights} from './program.js?v=1';
import {filmKeys} from '../home-picks.js?v=1';

const $ = id => document.getElementById(id);
const diary = window.HA_DIARY;
const params = new URLSearchParams(location.search);
const app = params.get('from') === 'app' || navigator.userAgent.includes('HorrorAestheticApp');
const root = document.documentElement;
const text = (ru, en) => root.lang === 'ru' ? ru : en;
const pad = n => String(n).padStart(2, '0');
const size = nights.length;
const films = new Map();
const stops = [];
let locale;
try { locale = localStorage.getItem('ha-lang'); } catch {}
root.lang = ['ru','en'].includes(locale) ? locale : /^ru/i.test(navigator.language) ? 'ru' : 'en';

function element(tag, label, css = '') {
  const part = document.createElement(tag);
  part.textContent = label;
  part.className = css;
  return part;
}
function link(path) {
  const url = new URL('../' + path, location.href);
  if (app) url.searchParams.set('from', 'app');
  return url.href;
}

// Count local calendar days, including across New Year's midnight and DST.
function calendar() {
  const now = new Date();
  const year = now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
  const delta = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year-1,11,25)) / 86400000;
  return {year, index: (delta % size + size) % size, active: delta >= 0 && delta < size};
}
let day = calendar();
const requested = Number(params.get('night')) - 1;
let pinned = Number.isInteger(requested) && requested >= 0 && requested < size;
let current = pinned ? requested : day.index;
function date(i, month = 'long') {
  return new Date(day.year-1,11,25+i).toLocaleDateString(text('ru-RU','en-GB'), {day:'numeric', month});
}

const memory = new Map();
const key = () => diary.storageKey('ha-midnight-tickets-v1-' + day.year);
function stamps() {
  const saved = new Set(memory.get(key()));
  try {
    const list = JSON.parse(localStorage.getItem(key()));
    if (Array.isArray(list)) for (const i of list) {
      if (Number.isInteger(i) && nights[i]) saved.add(i);
    }
  } catch {}
  return saved;
}
function punch() {
  const list = stamps();
  list.add(current);
  $('issue').textContent = '';
  try {
    localStorage.setItem(key(), JSON.stringify([...list]));
  } catch {
    memory.set(key(), list);
    $('issue').textContent = text('Билеты сохранятся только до закрытия страницы.', 'Tickets last until you leave this page.');
  }
  refreshBook();
}
function refreshBook() {
  const saved = stamps();
  stops.forEach((button, i) => {
    button.classList.toggle('punched', saved.has(i));
    button.setAttribute('aria-label', date(i) + ' · ' + text(...nights[i].title) +
      (saved.has(i) ? text(' · Билет получен', ' · Ticket collected') : ''));
  });
  const done = saved.size === size;
  $('progress').textContent = text('Билеты','Tickets') + '  ' + pad(saved.size) + ' / ' + size;
  $('hint').textContent = done
    ? text('Все билеты собраны. Открылся эпилог.', 'Every ticket is stamped. The epilogue is yours.')
    : text('В каждом подарке спрятана часть рассказа. Соберите все 14 билетов, чтобы узнать, чем закончилась поездка.',
      'Each gift reveals a fragment of the story. Collect all 14 tickets to unlock the ending.');
  $('read').textContent = done ? text('Читать с финалом','Read with ending') : text('Читать историю','Read story');
  $('open').querySelector('span').textContent = saved.has(current)
    ? text('Мой билет','My ticket') : text('Открыть подарок','Open gift');
  $('device').textContent = text('Билеты хранятся на этом устройстве','Tickets are stored on this device');
}

function watchlist() {
  const entries = diary.all();
  for (const button of document.querySelectorAll('[data-save]')) {
    const entry = diary.get(button.dataset.save, entries);
    const watched = Boolean(entry.w);
    button.disabled = watched;
    button.setAttribute('aria-pressed', String(!watched && Boolean(entry.wl)));
    button.textContent = watched ? text('✓ Просмотрено','✓ Watched') :
      entry.wl ? text('✓ В списке','✓ On watchlist') : text('＋ Хочу посмотреть','＋ Watchlist');
    button.setAttribute('aria-label', button.textContent + ' · ' + button.dataset.title);
  }
}

function film(id) {
  const {ru, en, year, poster} = films.get(id);
  const name = text(ru || en, en);
  const card = element('article', '', 'film');
  const review = element('a', '', 'review');
  review.href = app ? '../app/#review/' + id : '../reviews/' + id + '.html';
  const image = new Image();
  image.src = '../img/posters/' + poster;
  image.alt = '';
  image.width = 134;
  image.height = 201;
  const details = element('div', '');
  details.append(element('small', year), element('h3', name), element('span', text('Рецензия →','Review →')));
  review.append(image, details);
  const save = element('button', '');
  save.dataset.save = id;
  save.dataset.title = name;
  save.onclick = () => {
    const entry = diary.get(id);
    if (entry.w) return watchlist();
    const status = $('gift').open ? $('issue') : $('message');
    status.textContent = diary.set(id, {wl:entry.wl ? 0 : 1}) ? '' :
      text('Не удалось сохранить фильм. Проверьте доступ к хранилищу.', 'Could not save this film. Check storage access.');
  };
  const chat = element('a', text('Обсудить','Discuss'), 'chat');
  chat.setAttribute('aria-label', chat.textContent + ' · ' + name);
  chat.href = link('profiles/?view=feed&film=' + (filmKeys.get(id) || id));
  card.append(review, save, chat);
  return card;
}

function center() {
  const rail = $('stops');
  const button = stops[current];
  rail.scrollLeft = button.offsetLeft + (button.offsetWidth - rail.clientWidth) / 2;
}

function show() {
  const item = nights[current];
  stops.forEach((button, i) => {
    if (i === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  $('prev').disabled = current === 0;
  $('next').disabled = current === size - 1;
  $('number').textContent = text('Сеанс № ', 'Screening № ') + pad(current+1) + '  ·  ' + date(current);
  $('theme').textContent = text(...item.title);
  $('note').textContent = text(...item.note);
  $('invite').dataset.haShare = './?night=' + (current+1);
  $('invite').dataset.shareTitle = $('title').textContent + ' · ' + text(...item.title);
  $('films').replaceChildren(...item.films.slice(0,2).map(film));
  refreshBook();
  watchlist();
  center();
}

function select(i, pin = true) {
  if (!nights[i]) return;
  pinned = pin;
  current = i;
  const url = new URL(location.href);
  if (pin) url.searchParams.set('night', i+1);
  else url.searchParams.delete('night');
  history.replaceState(history.state, '', url);
  show();
}

function readStory() {
  const saved = stamps();
  const missing = nights.findIndex((_, i) => !saved.has(i));
  $('chapter').textContent = $('progress').textContent;
  $('bookTitle').textContent = $('storyName').textContent;
  $('pages').replaceChildren();
  nights.forEach((item, i) => {
    if (saved.has(i)) {
      $('pages').append(element('small', date(i)), element('p', text(...item.line)));
    }
  });
  if (missing === -1) {
    $('pages').append(element('small', text('Эпилог','Epilogue')), element('p', text(
      'Дома я нашёл в кармане билет. На обороте моим почерком было выведено «Сегодня касса открывается в одиннадцать». В окошко уже стучали. Я оторвал два билета.',
      'Back home I found a ticket in my pocket. On the back, in my handwriting, were the words “Box office opens at eleven tonight.” Someone was already knocking on the glass. I tore off two tickets.')));
  } else {
    $('pages').append(element('p', $('hint').textContent));
  }
  $('collect').textContent = missing === -1 ? text('К сеансам','Back to screenings') : text('За билетом · ','Get ticket · ') + date(missing);
  $('collect').onclick = () => {
    $('story').close();
    if (missing >= 0) select(missing);
    $('open').focus();
    $('program').scrollIntoView({block:'center'});
  };
  $('story').showModal();
  $('story').scrollTop = 0;
}

$('open').onclick = () => {
  punch();
  $('ticket').textContent = text('Секретный сеанс','Secret screening');
  $('stamp').textContent = '№ ' + pad(current+1);
  $('line').textContent = text(...nights[current].line);
  $('surprise').replaceChildren(film(nights[current].films[2]));
  watchlist();
  $('continue').textContent = stamps().size === size ? $('read').textContent : text('Читать историю','Read story');
  $('gift').showModal();
  $('gift').scrollTop = 0;
};
$('continue').onclick = () => { $('gift').close(); readStory(); };
$('read').onclick = readStory;
$('today').onclick = () => select(day.index, false);
$('prev').onclick = () => select(current-1);
$('next').onclick = () => select(current+1);

function translate() {
  $('language').textContent = text('EN','RU');
  $('language').setAttribute('aria-label', text('English','Русский'));
  $('dates').textContent = text('25 декабря — 7 января','25 December — 7 January');
  $('title').textContent = text('Полуночный экспресс','Midnight Express');
  document.title = $('title').textContent + ' · HORROR AESTHETIC';
  $('lead').textContent = text('14 ночей. 42 хоррора. Один поезд.','14 nights. 42 horror films. One train.');
  $('schedule').textContent = text('Выберите вечер','Choose a night');
  $('today').textContent = day.active ? text('Сегодня','Today') : text('Выбор дня','Daily pick');
  $('prev').setAttribute('aria-label', text('Предыдущий сеанс','Previous screening'));
  $('next').setAttribute('aria-label', text('Следующий сеанс','Next screening'));
  $('invite').textContent = text('Позвать друга','Invite a friend');
  $('storyName').textContent = text('Пассажирка с красным зонтом','The woman with the red umbrella');
  for (const b of document.querySelectorAll('.close')) b.setAttribute('aria-label', text('Закрыть','Close'));
  $('winter').href = app ? '../app/#collection/winter-midnight' : '../collections/winter-midnight.html';
  $('winter').textContent = text('Все зимние хорроры →','All winter horror films →');
  $('vote').href = link('vote/');
  $('vote').textContent = text('Голосование с друзьями →','Vote with friends →');
  $('club').href = link('profiles/?view=clubs&club=midnight');
  $('club').textContent = text('Клуб «После полуночи» →','After Midnight club →');
  if (!$('route').hidden) {
    stops.forEach((button,i) => {
      button.replaceChildren(element('strong', date(i,'short').split(' ')[0]), element('small',
        i < 7 ? text('дек','Dec') : text('янв','Jan')));
    });
    show();
  }
}
$('language').onclick = () => {
  root.lang = text('en','ru');
  try { localStorage.setItem('ha-lang', root.lang); } catch {}
  translate();
};
function midnight() {
  const next = calendar();
  if (day.index === next.index && day.year === next.year && day.active === next.active) return;
  if (document.querySelector('.express dialog[open]')) return;
  day = next;
  if (!pinned) current = day.index;
  translate();
}

async function load() {
  $('message').textContent = text('Готовим сеанс…','Preparing the screening…');
  try {
    const [rows, posters] = await Promise.all(['daily','posters'].map(async name => {
      const result = await fetch('../data/' + name + '.json');
      if (!result.ok) throw new Error(name);
      return result.json();
    }));
    const ids = new Set(nights.flatMap(item => item.films));
    for (const [id, en, ru, year] of rows) {
      if (ids.has(id) && posters[id]) films.set(id, {en, ru, year, poster: posters[id]});
    }
    if (films.size !== ids.size) throw new Error('Incomplete programme');
  } catch {
    const retry = element('button', text('Повторить','Try again'));
    retry.onclick = load;
    $('message').replaceChildren(text('Не удалось загрузить сеансы. ','Could not load screenings. '), retry);
    return;
  }
  $('message').textContent = '';
  nights.forEach((_, i) => {
    const stop = element('button', '');
    stop.onclick = () => select(i);
    $('stops').append(stop);
    stops.push(stop);
  });
  $('route').hidden = false;
  translate();
  new ResizeObserver(center).observe($('stops'));
  document.addEventListener('ha-diary', () => { watchlist(); refreshBook(); });
  window.addEventListener('storage', refreshBook);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) midnight(); });
  setInterval(midnight, 60000);
}
translate();
load();
