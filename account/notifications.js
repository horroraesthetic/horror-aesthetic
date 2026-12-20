import {element} from '../similar-films.js?v=4';
import {profileHandle} from './profile-labels.js?v=1';

const pageSize = 24;
const types = {
  message: {icon:'message', label:['Новое сообщение', 'New message']},
  friend_request: {icon:'friend', label:['Заявка в друзья', 'Friend request']},
  friend_accepted: {icon:'check', label:['Заявка принята', 'Friend request accepted']},
  follow: {icon:'friend', label:['Новый подписчик', 'New follower']},
  like: {icon:'heart', label:['Лайк профиля', 'Profile like']},
  reply: {icon:'message', label:['Ответ на запись', 'New reply']},
  post_like: {icon:'heart', label:['Лайк записи', 'Post like']},
  news: {icon:'news'},
};

function icon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const use = document.createElementNS(namespace, 'use');
  svg.classList.add('acc-icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#acc-icon-' + name);
  svg.append(use);
  return svg;
}

export async function getNews() {
  const url = new URL('../data/updates.json', import.meta.url);
  const response = await fetch(url, {cache:'no-cache'});
  if (!response.ok) throw new Error('News unavailable');
  const data = await response.json();
  const rows = [];
  for (const article of data.news || []) {
    const date = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(article.d);
    const title = article.en_t || article.ru_t;
    if (!date || !title) continue;
    const event_at = date[3] + '-' + date[2] + '-' + date[1] + 'T00:00:00Z';
    if (!Number.isFinite(Date.parse(event_at))) continue;
    rows.push({kind:'news', event_at, article, key:article.d + '\n' + title});
  }
  rows.sort((a,b) => b.event_at.localeCompare(a.event_at));
  const results = await Promise.all(rows.slice(0,pageSize).map(async row => {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(row.key)));
    const id = Array.from(hash.slice(0,12), byte => byte.toString(16).padStart(2,'0')).join('');
    return {...row, event_key:'news:' + id};
  }));
  return [...new Map(results.map(row => [row.event_key, row])).values()];
}

export function createNotifications({requested, translate:t, accountURL, ownerID}) {
  const byId = id => document.getElementById('acc-' + id);
  const host = byId('notifications');
  const bell = byId('nav-notifications');
  const badge = byId('bell-count');
  const popup = byId('notice-pop');
  const popupText = byId('notice-pop-text');
  const popupLink = byId('notice-open');
  popupLink.href = accountURL('notifications', '1');
  const filters = [...host.querySelectorAll('[data-notice-filter]')];
  const list = byId('notice-list');
  const status = byId('notice-status');
  const markAll = byId('notice-seen');
  const more = byId('notice-more');
  let current;
  let news = [];
  let newsFetch;
  let newsError = false;
  let newsLoadedAt = 0;
  let dismissPopup;

  const live = state => current === state && state.owner === ownerID();
  const rpc = async (state, name, input) => {
    const {data, error} = await state.client.rpc(name, input);
    if (error) throw error;
    return data;
  };

  function destination(row) {
    const handle = profileHandle(row.handle);
    if (row.kind === 'news') return new URL('../#news', import.meta.url);
    if (row.kind === 'reply' || row.kind === 'post_like') {
      const feed = new URL('../profiles/?view=feed', import.meta.url);
      const post = row.event_key.split(':')[1];
      if (/^[1-9][0-9]{0,17}$/.test(post)) feed.searchParams.set('post',post);
      if (accountURL().searchParams.get('from') === 'app') feed.searchParams.set('from','app');
      return feed;
    }
    if (row.kind === 'message') {
      const url = accountURL('messages', '1');
      if (row.conversation) url.searchParams.set('peer', row.conversation);
      return url;
    }
    if (row.kind === 'friend_request' || row.kind === 'friend_accepted' || (row.kind === 'follow' && !handle)) {
      const url = accountURL('connections', '1');
      url.searchParams.set('tab', {friend_request:'incoming',friend_accepted:'friends',follow:'followers'}[row.kind]);
      return url;
    }
    return handle ? accountURL('u', handle) : accountURL();
  }

  function notice(state, row, format) {
    const item = element('li', 'acc-notice');
    item.dataset.kind = row.kind;
    item.dataset.unread = String(row.unread);
    item.dataset.key = row.event_key;
    const link = element('a', 'acc-notice-body');
    link.href = destination(row);
    const type = types[row.kind];
    const symbol = element('span', 'acc-notice-icon');
    symbol.append(icon(type.icon));
    const copy = element('span', 'acc-notice-copy');
    const article = row.article;
    const title = article ? t(article.ru_t || article.en_t, article.en_t || article.ru_t) : t(...type.label);
    const detail = article ? t(article.ru_p || article.en_p, article.en_p || article.ru_p) :
      row.display_name || (row.handle && '@' + row.handle) || t('Участник', 'Member');
    const time = element('time', '', (article ? format.date : format.dateTime).format(new Date(row.event_at)));
    time.dateTime = row.event_at;
    copy.append(element('strong', '', title));
    if (detail) copy.append(element('span', 'acc-notice-detail', detail));
    copy.append(time);
    link.append(symbol, copy);
    item.append(link);
    if (row.unread) {
      const check = element('button', 'ha-similar-action acc-notice-dismiss');
      check.type = 'button';
      check.setAttribute('aria-label', t('Отметить прочитанным', 'Mark as read') + ' · ' + title);
      check.append(icon('check'));
      check.addEventListener('click', () => mark(state, row));
      item.append(check);
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || state.saving) return;
        event.preventDefault();
        const target = link.href;
        let opened = false;
        const move = () => {
          if (opened || !live(state)) return;
          opened = true;
          location.assign(target);
        };
        // Start navigation even if the mobile connection delays the read receipt.
        const deadline = setTimeout(move, 750);
        mark(state, row, false).finally(() => { clearTimeout(deadline); move(); });
      });
    }
    return item;
  }

  function unreadNews(state) { return news.filter(row => !state.seen.has(row.event_key)); }

  function render(state) {
    bell.hidden = !state?.checkedAt;
    const unread = state?.checkedAt ? state.unread + unreadNews(state).length : 0;
    const label = t('Уведомления', 'Notifications');
    badge.hidden = !unread;
    badge.textContent = unread > 99 ? '99+' : String(unread);
    bell.setAttribute('aria-label', unread ? label + ' · ' + t('Непрочитанных ', 'Unread ') + unread : label);
    if (!requested || !state) return;
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.noticeFilter === state.filter));
    const rows = state.filter === 'news' ? [] : [...state.items];
    const newsRows = state.filter !== 'unread' ? news : state.checkedAt ? unreadNews(state) : [];
    const seen = state.seen;
    rows.push(...newsRows.map(row => ({...row, unread:!!state.checkedAt && !seen.has(row.event_key)})));
    rows.sort((a,b) => Date.parse(b.event_at) - Date.parse(a.event_at));
    const fingerprint = JSON.stringify([document.documentElement.lang, rows]);
    if (state.rendered !== fingerprint) {
      const active = document.activeElement?.closest?.('.acc-notice');
      const activeKey = active?.dataset.key;
      const wasLink = document.activeElement?.tagName === 'A';
      const locale = document.documentElement.lang;
      const format = {
        dateTime:new Intl.DateTimeFormat(locale, {dateStyle:'medium',timeStyle:'short'}),
        date:new Intl.DateTimeFormat(locale, {dateStyle:'medium',timeZone:'UTC'}),
      };
      const nodes = rows.map(row => notice(state, row, format));
      list.replaceChildren(...nodes);
      state.rendered = fingerprint;
      if (activeKey) {
        const next = nodes.find(node => node.dataset.key === activeKey);
        const focus = next?.querySelector(wasLink ? 'a' : 'button') || next?.querySelector('a') ||
          filters.find(button => button.dataset.noticeFilter === state.filter);
        focus?.focus({preventScroll:true});
      }
    }
    markAll.disabled = !state.checkedAt || state.saving || !(state.filter === 'news' ? unreadNews(state).length : unread);
    for (const button of list.querySelectorAll('button')) button.disabled = !state.checkedAt || state.saving;
    more.hidden = (state.filter === 'news' || !state.more) && !state.error && !newsError;
    more.disabled = state.loading || state.saving;
    more.textContent = state.error || newsError ? t('Обновить', 'Refresh') : t('Показать ещё', 'Show more');
    if (state.saveError) status.textContent = t('Не удалось сохранить. Попробуй ещё раз.', 'Could not save. Try again.');
    else if (state.unavailable) status.textContent = t('Центр уведомлений подключается.', 'Notifications are being enabled.');
    else if (state.error) status.textContent = t('Не удалось загрузить уведомления.', 'Could not load notifications.');
    else if (newsError) status.textContent = t('Не удалось загрузить новости.', 'Could not load news.');
    else if (!rows.length) status.textContent = state.loading || !state.checkedAt || (state.filter === 'news' && newsFetch) ?
      t('Загружаем…', 'Loading…') : state.filter === 'unread' ?
        t('Все уведомления прочитаны.', 'You are all caught up.') :
        t('Здесь пока пусто.', 'Nothing here yet.');
    else status.textContent = '';
  }

  function announce() {
    if (requested) return;
    clearTimeout(dismissPopup);
    const label = t('Новые уведомления', 'New notifications');
    popup.hidden = false;
    popupText.textContent = label;
    popupLink.setAttribute('aria-label', label);
    dismissPopup = setTimeout(() => { popup.hidden = true; popupText.textContent = ''; }, 6500);
  }

  function refreshNews(force = false) {
    if (newsFetch || (!force && Date.now() - newsLoadedAt < 120000)) return;
    newsFetch = getNews().then(rows => {
      if (current?.checkedAt && newsLoadedAt && rows.some(row =>
        !current.seen.has(row.event_key) && !news.some(article => article.event_key === row.event_key))) announce();
      news = rows;
      newsLoadedAt = Date.now();
      newsError = false;
    }).catch(() => { newsError = true; }).finally(() => {
      newsFetch = null;
      if (current) render(current);
    });
  }

  async function load(state, mode = 'first') {
    if (!state || !live(state) || document.hidden || state.saving || (state.loading && mode !== 'reset')) return;
    const revision = ++state.revision;
    const last = mode === 'more' ? state.items.at(-1) : null;
    const onlyUnread = state.filter === 'unread';
    state.loading = true;
    state.lastAttempt = Date.now();
    state.error = false;
    render(state);
    try {
      const result = await rpc(state, 'list_profile_notifications', {
        only_unread:onlyUnread, before_at:last?.event_at || null, before_key:last?.event_key || null,
      });
      if (!live(state) || state.revision !== revision) return;
      const page = result.items.slice(0,pageSize).filter(row => Object.hasOwn(types, row.kind));
      if (mode === 'poll' && state.checkedAt &&
        page.some(row => row.unread && Date.parse(row.event_at) > Date.parse(state.checkedAt))) announce();
      if (mode === 'more') {
        const known = new Set(state.items.map(row => row.event_key));
        state.items = state.items.concat(page.filter(row => !known.has(row.event_key)));
        state.pages++;
      } else if (mode !== 'poll' || state.pages === 1 || JSON.stringify(page) !== JSON.stringify(state.items.slice(0,pageSize))) {
        state.items = page;
        state.pages = 1;
      }
      if (mode !== 'poll' || state.pages === 1) state.more = result.items.length > pageSize;
      state.unread = result.unread;
      state.seen = new Set(result.news_seen);
      state.checkedAt = result.checked_at;
      state.unavailable = false;
    } catch (error) {
      if (live(state) && state.revision === revision) {
        state.error = true;
        state.unavailable = error?.code === 'PGRST202';
      }
    } finally {
      if (live(state) && state.revision === revision) {
        state.loading = false;
        render(state);
      }
    }
  }

  async function mark(state, row, reload = true) {
    if (!live(state) || state.saving || !state.checkedAt) return;
    state.saving = true;
    state.saveError = false;
    state.revision++;
    state.loading = false;
    render(state);
    const newsKeys = row ? row.kind === 'news' ? [row.event_key] : [] : unreadNews(state).map(item => item.event_key);
    try {
      await rpc(state, 'mark_profile_notifications_seen', {
        seen_at:row && row.kind !== 'news' ? row.event_at : state.checkedAt,
        seen_event:row && row.kind !== 'news' ? row.event_key : null,
        seen_news:newsKeys, mark_all:!row && state.filter !== 'news',
      });
    } catch (_) {
      if (live(state)) state.saveError = true;
    } finally {
      if (live(state)) {
        state.saving = false;
        if (reload && !state.saveError) load(state, 'reset');
        else render(state);
      }
    }
  }

  for (const button of filters) button.addEventListener('click', () => {
    const state = current;
    if (!state || state.saving || state.filter === button.dataset.noticeFilter) return;
    state.filter = button.dataset.noticeFilter;
    state.items = [];
    state.more = false;
    state.saveError = false;
    load(state, 'reset');
  });
  markAll.addEventListener('click', () => { if (current) mark(current, null); });
  more.addEventListener('click', () => {
    if (!current) return;
    if (newsError) refreshNews(true);
    load(current, current.error || newsError ? 'reset' : 'more');
  });
  const poll = () => {
    if (!current || document.hidden) return;
    refreshNews();
    if (current.unavailable && Date.now() - current.lastAttempt < 60000) return;
    load(current, 'poll');
  };
  document.addEventListener('visibilitychange', poll);
  window.addEventListener('online', poll);
  setInterval(poll, 18000);

  return {
    show(client) {
      const owner = ownerID();
      if (current?.owner === owner) return;
      current = owner ? {client, owner, filter:'all', items:[], unread:0, seen:new Set(), revision:0, pages:1} : null;
      clearTimeout(dismissPopup);
      popup.hidden = true;
      popupText.textContent = '';
      host.hidden = !requested || !current;
      list.replaceChildren();
      status.textContent = '';
      render(current);
      if (current) poll();
    },
    localize() { render(current); },
  };
}
