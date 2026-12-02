import {element} from '../similar-films.js?v=4';
import {initials, profileHandle} from './profile-labels.js?v=1';
import {showImage} from './profile-art.js?v=1';

const pages = ['friends', 'incoming', 'outgoing', 'following', 'followers'];
const pageSize = 20;
const actionLabels = {
  follow:['Подписаться', 'Follow'],
  unfollow:['Отписаться', 'Unfollow'],
  like:['♡ Лайк', '♡ Like'],
  unlike:['♥ Лайк', '♥ Like'],
  request:['Добавить в друзья', 'Add friend'],
  cancel:['Отменить заявку', 'Cancel request'],
  accept:['Принять', 'Accept'],
  decline:['Отклонить', 'Decline'],
  remove:['Удалить из друзей', 'Remove friend'],
};

async function call(client, name, args) {
  const {data, error} = await client.rpc(name, args);
  if (error) throw error;
  return data;
}

function control(t, action, callback) {
  const button = element('button', 'ha-similar-action', t(...actionLabels[action]));
  button.type = 'button';
  button.dataset.socialAction = action;
  button.addEventListener('click', () => callback(action));
  return button;
}

const change = (client, handle, peer, action) =>
  call(client, 'update_profile_social', {profile_handle:handle, social_peer:peer, action});

const problem = (t, error) => error?.code === '54000' ?
  t('Отмени одну из ожидающих заявок, чтобы отправить новую.', 'Cancel a pending request before sending a new one.') :
  error?.code === '42501' ?
    t('Это действие сейчас недоступно.', 'This action is currently unavailable.') :
    t('Не удалось сохранить изменение. Попробуй ещё раз.', 'Could not save your change. Try again.');

export function createSocialProfile({host, translate:t, accountURL, ownerID}) {
  const actions = host.querySelector('.acc-social-actions');
  const status = host.querySelector('.acc-social-status');
  const counters = host.querySelectorAll('[data-social-count]');
  let current;

  const live = state => current === state && state.viewer === ownerID();

  function render(state) {
    const data = state.data;
    host.hidden = !data;
    if (!data) return;
    const number = new Intl.NumberFormat(document.documentElement.lang);
    for (const cell of counters) cell.textContent = number.format(data[cell.dataset.socialCount] || 0);
    const buttons = [];
    const update = action => mutate(state, action);
    if (data.owner) {
      const connections = element('a', 'ha-similar-open-review', t('Мои связи', 'My connections'));
      const href = accountURL('connections', '1');
      if (data.incoming > 0) {
        href.searchParams.set('tab', 'incoming');
        connections.append(element('span', 'acc-unread', number.format(data.incoming)));
        connections.setAttribute('aria-label', t('Мои связи · Входящих заявок ', 'My connections · Incoming requests ') + data.incoming);
      }
      connections.href = href;
      buttons.push(connections);
    } else if (!state.viewer) {
      const login = element('a', 'ha-similar-open-review', t('Войти для общения', 'Sign in to interact'));
      login.href = accountURL('return_profile', state.handle);
      buttons.push(login);
    } else {
      if (data.can_interact || data.following) {
        const follow = control(t, data.following ? 'unfollow' : 'follow', update);
        follow.dataset.actionSlot = 'follow';
        if (!data.following) follow.classList.add('acc-primary');
        buttons.push(follow);
      }
      if (data.can_interact || data.liked) {
        const like = control(t, data.liked ? 'unlike' : 'like', update);
        like.dataset.actionSlot = 'like';
        like.setAttribute('aria-pressed', String(data.liked));
        like.setAttribute('aria-label', t('Лайк', 'Like'));
        buttons.push(like);
      }
      if (data.friend_status === 'friends') {
        buttons.push(element('span', 'acc-friend-status', t('✓ В друзьях', '✓ Friends')));
      } else if (data.friend_status === 'incoming') {
        if (data.can_interact && data.can_request) buttons.push(control(t, 'accept', update));
        buttons.push(control(t, 'decline', update));
      } else if (data.friend_status === 'outgoing') {
        buttons.push(element('span', 'acc-friend-status', t('Заявка отправлена', 'Request sent')));
        buttons.push(control(t, 'cancel', update));
      } else if (data.can_interact && data.can_request) {
        buttons.push(control(t, 'request', update));
      } else if (data.can_interact) {
        const edit = element('a', 'ha-similar-open-review', t('Сделать профиль публичным для заявок', 'Publish your profile to add friends'));
        edit.href = accountURL('edit', '1');
        buttons.push(edit);
      }
    }
    for (const button of buttons) if (button.tagName === 'BUTTON') button.disabled = !!state.pending;
    actions.replaceChildren(...buttons);
    status.textContent = state.error ? problem(t, state.error) : '';
  }

  async function mutate(state, action) {
    if (!live(state) || state.pending) return;
    state.pending = true;
    state.revision++;
    state.error = null;
    for (const button of actions.querySelectorAll('button')) button.disabled = true;
    try {
      const next = await change(state.client, state.handle, null, action);
      if (live(state)) state.data = next;
    } catch (error) {
      if (live(state)) state.error = error;
    } finally {
      if (live(state)) {
        state.pending = false;
        render(state);
        const focus = actions.querySelector(`[data-social-action="${action}"], [data-action-slot="${action.replace(/^un/, '')}"]`) ||
          actions.querySelector('button');
        focus?.focus({preventScroll:true});
      }
    }
  }

  async function read(state, record = false) {
    if (!state || !live(state) || state.loading || state.pending) return;
    state.loading = true;
    const revision = state.revision;
    try {
      if (record && state.viewer && state.handle) {
        await call(state.client, 'record_profile_view', {profile_handle:state.handle}).catch(() => {});
      }
      const data = await call(state.client, 'read_profile_social', {profile_handle:state.handle});
      if (live(state) && revision === state.revision) {
        state.data = data;
        render(state);
      }
    } catch (_) {
      if (live(state) && !state.data) host.hidden = true;
    } finally { state.loading = false; }
  }

  return {
    show(client, handle) {
      const viewer = ownerID();
      if (current && current.handle === handle && current.viewer === viewer) { render(current); return; }
      host.hidden = true;
      status.textContent = '';
      current = {client, handle, viewer, revision:0};
      read(current, !!handle);
    },
    hide() {
      current = null;
      host.hidden = true;
      actions.replaceChildren();
      status.textContent = '';
    },
    refresh() { read(current); },
    localize() { if (current) render(current); },
  };
}

export function createConnections({host, translate:t, accountURL, ownerID, initialTab}) {
  const tabs = host.querySelectorAll('[data-connection-tab]');
  const rows = host.querySelector('.acc-connections-list');
  const status = host.querySelector('.acc-connections-status');
  const more = host.querySelector('.acc-connections-more');
  let session;

  const live = state => session === state && state.owner === ownerID();
  const statusText = {
    friends:['Пока нет друзей.', 'No friends yet.'],
    incoming:['Нет входящих заявок.', 'No incoming requests.'],
    outgoing:['Нет исходящих заявок.', 'No outgoing requests.'],
    following:['Пока нет подписок.', 'You are not following anyone yet.'],
    followers:['Пока нет подписчиков.', 'No followers yet.'],
  };
  const pageActions = {
    friends:['remove'], incoming:['accept', 'decline'], outgoing:['cancel'],
    following:['unfollow'], followers:[],
  };

  function card(state, connection) {
    const row = element('li', 'acc-connection-card');
    const name = connection.display_name || t('Закрытый профиль', 'Private profile');
    const handle = profileHandle(connection.handle);
    const identity = element(handle ? 'a' : 'div', 'acc-connection-identity');
    if (handle) identity.href = connection.is_creator === true ? accountURL('creator', '1') : accountURL('u', handle);
    const avatar = element('span', 'acc-initials', initials(connection.display_name));
    avatar.setAttribute('aria-hidden', 'true');
    if (handle && connection.avatar) {
      const image = element('img');
      image.alt = '';
      avatar.append(image);
      showImage(state.client, image, connection.avatar);
    }
    const label = element('span', 'acc-connection-name');
    label.append(element('strong', '', name));
    if (handle) label.append(element('span', 'acc-handle', '@' + handle));
    identity.append(avatar, label);
    row.append(identity);
    const actions = element('div', 'acc-connection-actions');
    for (const action of pageActions[state.tab]) {
      if (action === 'accept' && !handle) continue;
      const button = control(t, action, next => mutate(state, connection.peer, next));
      if (action === 'accept') button.classList.add('acc-primary');
      button.disabled = !!state.mutating;
      button.setAttribute('aria-label', t(...actionLabels[action]) + ' · ' + name);
      actions.append(button);
    }
    if (actions.childElementCount) row.append(actions);
    return row;
  }

  function renderStatus(state) {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.connectionTab === state.tab));
    rows.setAttribute('aria-busy', String(state.loading));
    more.hidden = !state.more && !state.retry;
    more.disabled = !!state.loading || !!state.mutating;
    more.textContent = state.retry ? t('Повторить', 'Try again') : t('Показать ещё', 'Show more');
    if (state.error) status.textContent = problem(t, state.error);
    else if (state.retry) status.textContent = t('Не удалось загрузить список.', 'Could not load connections.');
    else if (state.loading && !state.rows.length) status.textContent = t('Загружаем…', 'Loading…');
    else if (!state.rows.length) status.textContent = t(...statusText[state.tab]);
    else status.textContent = '';
  }

  function render(state) {
    for (const image of rows.querySelectorAll('img')) showImage(state.client, image, '');
    rows.replaceChildren(...state.rows.map(connection => card(state, connection)));
    renderStatus(state);
  }

  async function load(state, append = false) {
    const revision = ++state.revision;
    const sameView = () => live(state) && revision === state.revision;
    state.loading = true;
    state.retry = false;
    renderStatus(state);
    try {
      const offset = append ? state.offset : 0;
      const next = await call(state.client, 'list_profile_connections', {connection_kind:state.tab, page_offset:offset});
      if (!sameView()) return;
      const items = next.slice(0, pageSize);
      if (append) {
        const known = new Set(state.rows.map(row => row.peer));
        state.rows.push(...items.filter(row => !known.has(row.peer)));
      } else state.rows = items;
      state.offset = offset + pageSize;
      state.more = next.length > pageSize && state.offset <= 10000;
      render(state);
    } catch (_) {
      if (sameView()) { state.retry = true; state.retryAppend = append; }
    } finally {
      if (sameView()) {
        state.loading = false;
        renderStatus(state);
      }
    }
  }

  async function mutate(state, peer, action) {
    if (!live(state) || state.mutating) return;
    state.mutating = true;
    state.error = null;
    for (const button of rows.querySelectorAll('button')) button.disabled = true;
    try {
      await change(state.client, null, peer, action);
      if (live(state)) await load(state);
    } catch (error) {
      if (live(state)) state.error = error;
    } finally {
      if (live(state)) {
        state.mutating = false;
        for (const button of rows.querySelectorAll('button')) button.disabled = false;
        renderStatus(state);
      }
    }
  }

  for (const control of tabs) control.addEventListener('click', () => {
    const state = session;
    if (!state || state.tab === control.dataset.connectionTab) return;
    state.tab = control.dataset.connectionTab;
    state.rows = [];
    state.more = false;
    state.error = null;
    render(state);
    load(state);
  });
  more.addEventListener('click', () => {
    if (session && !session.loading) load(session, session.retry ? session.retryAppend : true);
  });

  return {
    show(client, owner) {
      if (session?.owner === owner) return;
      session = owner ? {client, owner, tab:pages.includes(initialTab) ? initialTab : 'friends', rows:[], revision:0} : null;
      host.hidden = !session;
      for (const image of rows.querySelectorAll('img')) showImage(client, image, '');
      rows.replaceChildren();
      if (session) load(session);
    },
    localize() { if (session) render(session); },
  };
}
