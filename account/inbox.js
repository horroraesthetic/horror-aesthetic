const threadPage = 30;
const messagePage = 40;

export function createInbox({ownerID, translate:t, profileURL, recipient}) {
  const byId = id => document.getElementById('acc-' + id);
  const host = byId('inbox');
  const list = byId('thread-list');
  const pane = byId('conversation');
  const dialogue = byId('dialogue');
  const history = byId('message-list');
  const form = byId('compose');
  const input = byId('message');
  const status = byId('inbox-status');
  const chatStatus = byId('conversation-status');
  const block = byId('block');
  const older = byId('more-messages');
  const submit = form.querySelector('button[type="submit"]');
  let session;

  const live = state => session === state && state.owner === ownerID();
  const rpc = async (state, name, args) => {
    const {data, error} = await state.client.rpc(name, args);
    if (error) throw error;
    return data;
  };
  const failed = () => t('Не удалось обновить сообщения. Попробуй ещё раз.', 'Could not refresh messages. Try again.');
  const peerName = thread => thread?.display_name || t('Участник', 'Participant');
  const atBottom = () => dialogue.scrollHeight - dialogue.scrollTop - dialogue.clientHeight < 60;
  const formatDate = date => new Intl.DateTimeFormat(document.documentElement.lang, {
    month:'short', day:'numeric', hour:'numeric', minute:'2-digit',
  }).format(new Date(date));

  function renderThreads(state) {
    list.replaceChildren(...state.threads.map(thread => {
      const row = document.createElement('li');
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'acc-thread';
      if (state.chat?.peer === thread.peer) control.setAttribute('aria-current', 'true');
      const name = document.createElement('strong');
      name.textContent = peerName(thread);
      const preview = document.createElement('span');
      preview.className = 'acc-thread-preview';
      preview.textContent = thread.last_body;
      const date = document.createElement('time');
      date.dateTime = thread.last_at;
      date.textContent = formatDate(thread.last_at);
      control.append(name);
      if (thread.unread > 0) {
        const badge = document.createElement('span');
        badge.className = 'acc-unread';
        badge.textContent = String(thread.unread);
        badge.setAttribute('aria-label', t('Непрочитанных: ', 'Unread: ') + thread.unread);
        control.append(badge);
      }
      control.append(preview, date);
      control.addEventListener('click', () => open(state, thread));
      row.append(control);
      return row;
    }));
    byId('thread-empty').hidden = state.threads.length > 0 || !state.loaded;
    byId('more-threads').hidden = !state.moreThreads;
  }

  function renderChat(state) {
    const chat = state.chat;
    pane.hidden = !chat;
    byId('inbox-layout').classList.toggle('has-conversation', !!chat);
    if (!chat) return;
    const thread = state.threads.find(item => item.peer === chat.peer) || chat;
    const name = byId('peer');
    if (thread.handle) {
      const link = document.createElement('a');
      link.href = profileURL(thread.handle);
      link.textContent = peerName(thread);
      name.replaceChildren(link);
    } else name.textContent = peerName(thread);
    block.hidden = !chat.peer;
    block.textContent = thread.blocked ? t('Разблокировать', 'Unblock') : t('Заблокировать', 'Block');
    byId('compose-hint').hidden = !!chat.peer || state.publicProfile;
    byId('blocked-hint').hidden = !thread.blocked;
    form.hidden = !!thread.blocked || (!chat.peer && !state.publicProfile);
    dialogue.hidden = !chat.peer;
    older.hidden = !chat.more;
    dialogue.setAttribute('aria-label', t('История переписки', 'Message history'));
  }

  function renderMessages(chat, scroll) {
    const wasNearBottom = atBottom();
    const oldHeight = dialogue.scrollHeight;
    history.replaceChildren(...chat.messages.map(message => {
      const row = document.createElement('li');
      row.className = message.mine ? 'acc-message is-mine' : 'acc-message';
      const text = document.createElement('p');
      text.textContent = message.body;
      const time = document.createElement('time');
      time.dateTime = message.sent_at;
      time.textContent = formatDate(message.sent_at);
      if (message.mine && message.read) time.textContent += t(' · прочитано', ' · read');
      row.append(text, time);
      return row;
    }));
    if (scroll === 'earlier') dialogue.scrollTop += dialogue.scrollHeight - oldHeight;
    else if (scroll === 'bottom' || wasNearBottom) dialogue.scrollTop = dialogue.scrollHeight;
  }

  async function loadThreads(state, more = false) {
    if (state.loadingThreads) return state.loadingThreads;
    const offset = more ? state.threads.length : 0;
    const task = rpc(state, 'list_profile_threads', {page_offset:offset});
    state.loadingThreads = task;
    byId('more-threads').disabled = true;
    try {
      const results = await task;
      if (!live(state)) return;
      const previous = JSON.stringify(state.threads);
      const hadMore = state.moreThreads;
      const rows = results.slice(0, threadPage);
      if (more) {
        const known = new Set(state.threads.map(item => item.peer));
        state.threads.push(...rows.filter(item => !known.has(item.peer)));
        state.moreThreads = results.length > threadPage;
      } else {
        const first = new Set(rows.map(item => item.peer));
        state.threads = rows.concat(state.threads.slice(threadPage).filter(item => !first.has(item.peer)));
        state.moreThreads = state.threads.length > threadPage || results.length > threadPage;
      }
      if (!state.loaded || state.moreThreads !== hadMore || JSON.stringify(state.threads) !== previous) {
        state.loaded = true;
        renderThreads(state);
        renderChat(state);
      }
    } finally {
      state.loadingThreads = null;
      if (live(state)) byId('more-threads').disabled = false;
    }
  }

  async function markAsRead(state, chat) {
    if (!live(state) || state.chat !== chat || !chat?.peer || document.hidden || !atBottom() || chat.marking) return;
    const incoming = chat.messages.findLast(message => !message.mine && !message.read);
    if (!incoming || incoming.id <= chat.lastRead) return;
    chat.marking = true;
    try {
      await rpc(state, 'mark_profile_thread_read', {conversation_peer:chat.peer, through_id:incoming.id});
      chat.lastRead = incoming.id;
      if (live(state)) await loadThreads(state);
    } finally { chat.marking = false; }
  }

  async function read(state, chat, {earlier = false, bottom = false} = {}) {
    if (!chat?.peer || chat.loading) return;
    chat.loading = older.disabled = true;
    try {
      const before = earlier ? chat.messages[0]?.id : null;
      const rows = await rpc(state, 'read_profile_thread', {conversation_peer:chat.peer, before_id:before});
      if (!live(state) || state.chat !== chat) return;
      const batch = rows.slice(0, messagePage).reverse();
      const lastKnownID = chat.messages.at(-1)?.id;
      if (earlier) {
        chat.messages = batch.concat(chat.messages);
        chat.more = rows.length > messagePage;
      } else {
        const firstID = batch[0]?.id;
        const overlaps = firstID !== undefined && lastKnownID >= firstID;
        const olderMessages = overlaps ? chat.messages.filter(message => message.id < firstID) : [];
        const changed = JSON.stringify(chat.messages) !== JSON.stringify(olderMessages.concat(batch));
        chat.messages = olderMessages.concat(batch);
        if (!olderMessages.length) chat.more = rows.length > messagePage;
        if (!changed && !bottom) {
          await markAsRead(state, chat);
          return;
        }
      }
      renderChat(state);
      renderMessages(chat, earlier ? 'earlier' : bottom ? 'bottom' : '');
      if (!earlier) await markAsRead(state, chat);
    } finally {
      chat.loading = false;
      if (live(state) && state.chat === chat) older.disabled = false;
    }
  }

  function stash(state) {
    if (state.chat) state.drafts.set(state.chat.key, input.value);
  }

  function open(state, thread, focus = true) {
    if (!live(state)) return;
    stash(state);
    state.chat = {...thread, key:thread.peer || thread.handle, messages:[], lastRead:0, more:false};
    input.value = state.drafts.get(state.chat.key) || '';
    submit.disabled = false;
    block.disabled = false;
    older.disabled = false;
    chatStatus.textContent = '';
    history.replaceChildren();
    renderThreads(state);
    renderChat(state);
    read(state, state.chat, {bottom:true}).catch(() => { if (live(state)) chatStatus.textContent = failed(); });
    if (focus) {
      byId('peer').tabIndex = -1;
      byId('peer').focus({preventScroll:true});
    }
  }

  async function composeTo(state) {
    if (!recipient) return;
    const [target, self] = await Promise.all([
      rpc(state, 'read_public_profile', {profile_handle:recipient}),
      state.client.from('account_profiles').select('is_public').eq('user_id', state.owner).maybeSingle(),
    ]);
    if (!live(state)) return;
    if (self.error) throw self.error;
    state.publicProfile = !!self.data?.is_public;
    const existing = state.threads.find(thread => thread.handle === recipient);
    if (existing) open(state, existing, false);
    else if (target?.allow_messages) open(state, {handle:target.handle, display_name:target.display_name}, false);
    else status.textContent = t('Новый диалог с этим профилем недоступен.', 'You cannot start a conversation with this profile.');
  }

  async function refresh(state) {
    if (!state || !live(state) || document.hidden) return;
    await loadThreads(state);
    await read(state, state.chat);
  }

  function handleError(state, node, text) {
    if (state && live(state)) node.textContent = text;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const state = session;
    const chat = state?.chat;
    const body = input.value.trim();
    if (!chat || !body || !live(state) || submit.disabled) return;
    const previous = state.pending.get(chat.key);
    const nonce = previous?.body === body ? previous.nonce : crypto.randomUUID();
    state.pending.set(chat.key, {body, nonce});
    submit.disabled = true;
    chatStatus.textContent = '';
    try {
      const result = await rpc(state, 'send_profile_message', {
        recipient_handle:chat.peer ? null : chat.handle,
        conversation_peer:chat.peer || null, message_body:body, request_nonce:nonce,
      });
      if (!live(state)) return;
      state.pending.delete(chat.key);
      if (state.chat === chat && input.value.trim() === body) input.value = '';
      if (state.drafts.get(chat.key)?.trim() === body) state.drafts.delete(chat.key);
      await loadThreads(state);
      if (state.chat !== chat || !live(state)) return;
      if (chat.peer) await read(state, chat, {bottom:true});
      else {
        const thread = state.threads.find(row => row.peer === result.peer);
        open(state, thread || {...chat, peer:result.peer}, false);
      }
    } catch (error) {
      if (!live(state) || state.chat !== chat) return;
      chatStatus.textContent = error.code === '54000' ?
        t('Слишком много сообщений. Попробуй через минуту.', 'Too many messages. Try again in a minute.') :
        error.code === '42501' ?
          t('Собеседник сейчас не принимает сообщения.', 'This person is not accepting messages right now.') :
          t('Не удалось отправить. Попробуй ещё раз.', 'Could not send. Please try again.');
    } finally {
      if (live(state) && state.chat === chat) submit.disabled = false;
    }
  });

  block.addEventListener('click', async () => {
    const state = session;
    const chat = state?.chat;
    if (!chat?.peer || !live(state)) return;
    const thread = state.threads.find(row => row.peer === chat.peer) || chat;
    block.disabled = true;
    chatStatus.textContent = '';
    try {
      await rpc(state, 'set_profile_message_block', {conversation_peer:chat.peer, block_peer:!thread.blocked});
      thread.blocked = !thread.blocked;
      if (live(state)) renderChat(state);
      await loadThreads(state);
    } catch (_) { handleError(state, chatStatus, failed()); }
    finally { if (live(state)) block.disabled = false; }
  });

  byId('inbox-back').addEventListener('click', () => {
    if (!session) return;
    stash(session);
    session.chat = null;
    input.value = '';
    history.replaceChildren();
    renderThreads(session);
    renderChat(session);
    list.querySelector('button')?.focus({preventScroll:true});
  });
  byId('inbox-refresh').addEventListener('click', async () => {
    const state = session;
    status.textContent = '';
    try { await refresh(state); }
    catch (_) { handleError(state, status, failed()); }
  });
  byId('more-threads').addEventListener('click', () => {
    const state = session;
    if (state) loadThreads(state, true).catch(() => handleError(state, status, failed()));
  });
  older.addEventListener('click', () => {
    const state = session;
    if (state) read(state, state.chat, {earlier:true}).catch(() => handleError(state, chatStatus, failed()));
  });
  dialogue.addEventListener('scroll', () => {
    const state = session;
    if (state) markAsRead(state, state.chat).catch(() => {});
  });
  const poll = () => { if (session) refresh(session).catch(() => {}); };
  document.addEventListener('visibilitychange', poll);
  window.addEventListener('online', poll);
  setInterval(poll, 12000);

  return {
    async show(client, owner) {
      if (session?.owner === owner) return;
      session = owner ? {client, owner, threads:[], drafts:new Map(), pending:new Map()} : null;
      host.hidden = !session;
      list.replaceChildren();
      history.replaceChildren();
      input.value = status.textContent = chatStatus.textContent = '';
      pane.hidden = true;
      byId('inbox-layout').classList.remove('has-conversation');
      const state = session;
      if (!state) return;
      try {
        await loadThreads(state);
        await composeTo(state);
      } catch (_) { handleError(state, status, failed()); }
    },
    localize() {
      if (!session) return;
      renderThreads(session);
      renderChat(session);
      if (session.chat) renderMessages(session.chat);
    },
  };
}
