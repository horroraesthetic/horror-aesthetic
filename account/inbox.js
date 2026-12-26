import {audioMessage,voiceRecorder} from './voice.js?v=1';
import {initials, profileHandle} from './profile-labels.js?v=1';
import {showImage} from './profile-art.js?v=1';

const threadPage = 30;
const messagePage = 40;

export function createInbox({ownerID, translate:t, profileURL, recipient, conversation, showUnread}) {
  const byId = id => document.getElementById('acc-' + id);
  const host = byId('inbox');
  const list = byId('thread-list');
  const query = byId('thread-query');
  const normalize = value => String(value || '').trim().toLowerCase().replace(/ё/g,'е');
  query.addEventListener('input',()=>{ if (session) renderThreads(session); });
  const pane = byId('conversation');
  const dialogue = byId('dialogue');
  const history = byId('message-list');
  const form = byId('compose');
  const input = byId('message');
  const status = byId('inbox-status');
  const chatStatus = byId('conversation-status');
  const block = byId('block');
  const menu = byId('chat-actions');
  const finder = byId('find-profile');
  const findButton = finder.querySelector('button[type="submit"]');
  const filterButtons = byId('inbox-filters').querySelectorAll('button');
  const peerImage = byId('peer-image');
  const older = byId('more-messages');
  const submit = form.querySelector('button[type="submit"]');
  let session;

  const live = state => session === state && state.owner === ownerID();
  const rpc = async (state, name, args) => {
    const {data, error} = await state.client.rpc(name, args);
    if (error) throw error;
    return data;
  };
  const recorder=voiceRecorder({form,t,async send(draft){
    const state=session,chat=state?.chat;
    if(!chat||!live(state)||form.hidden)throw Error();
    const result=await rpc(state,'social_media',{op:'voice',args:{...draft,
      handle:chat.peer?null:chat.handle,peer:chat.peer||null}});
    if(!live(state)||state.chat!==chat)return;
    await loadThreads(state);
    if(!live(state)||state.chat!==chat)return;
    if(chat.peer)await read(state,chat,{bottom:true});
    else{
      const thread=state.threads.find(row=>row.peer===result.peer);
      const unsent=input.value;
      open(state,thread||{...chat,peer:result.peer},false);
      input.value=unsent;
    }
  }});
  const failed = () => t('Не удалось обновить сообщения. Попробуй ещё раз.', 'Could not refresh messages. Try again.');
  const peerName = thread => thread?.display_name || t('Участник', 'Participant');
  const atBottom = () => dialogue.scrollHeight - dialogue.scrollTop - dialogue.clientHeight < 60;
  function formatDate(date, options) {
    return new Intl.DateTimeFormat(document.documentElement.lang, options).format(date);
  }
  const timeLabel = date => formatDate(date, {hour:'numeric', minute:'2-digit'});
  const dayLabel = date => date.toDateString() === new Date().toDateString() ?
    t('Сегодня', 'Today') : formatDate(date, {day:'numeric', month:'long', year:'numeric'});

  function renderThreads(state) {
    byId('thread-search').hidden = !state.threads.length;
    query.placeholder = t('Имя или @ник','Name or @handle');
    const term = normalize(query.value);
    const visible = state.threads.filter(thread => {
      if (state.filter === 'unread' && !thread.unread) return false;
      if (term.startsWith('@')) return !!thread.handle && normalize(thread.handle).includes(term.slice(1));
      return normalize(thread.display_name).includes(term) || normalize(thread.handle).includes(term);
    });
    byId('thread-no-match').hidden = !term || visible.length > 0 || !state.threads.length;
    const hasUnread = state.threads.some(thread => thread.unread > 0);
    showUnread(hasUnread);
    for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.threadFilter === state.filter));
    list.replaceChildren(...visible.map(thread => {
      const row = document.createElement('li');
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'acc-thread';
      if (state.chat?.peer === thread.peer) control.setAttribute('aria-current', 'true');
      if (thread.unread > 0) control.classList.add('has-unread');
      const avatar = document.createElement('span');
      avatar.className = 'acc-initials';
      avatar.textContent = initials(thread.display_name);
      avatar.setAttribute('aria-hidden', 'true');
      const copy = document.createElement('span');
      copy.className = 'acc-thread-copy';
      const name = document.createElement('strong');
      name.textContent = peerName(thread);
      const preview = document.createElement('span');
      preview.className = 'acc-thread-preview';
      preview.textContent = thread.last_body==='🎙 Voice'?t('🎙 Голосовое сообщение','🎙 Voice message'):thread.last_body;
      if(thread.handle&&!thread.blocked)name.dataset.presence=thread.handle;
      const meta = document.createElement('span');
      meta.className = 'acc-thread-meta';
      const date = document.createElement('time');
      date.dateTime = thread.last_at;
      const last = new Date(thread.last_at);
      date.textContent = last.toDateString() === new Date().toDateString() ?
        timeLabel(last) : formatDate(last, {month:'short', day:'numeric'});
      copy.append(name, preview);
      meta.append(date);
      if (thread.unread > 0) {
        const badge = document.createElement('span');
        badge.className = 'acc-unread';
        badge.textContent = String(thread.unread);
        badge.setAttribute('aria-label', t('Непрочитанных: ', 'Unread: ') + thread.unread);
        meta.append(badge);
      }
      control.append(avatar, copy, meta);
      control.addEventListener('click', () => open(state, thread));
      row.append(control);
      return row;
    }));
    byId('thread-empty').hidden = state.threads.length > 0 || !state.loaded || state.filter !== 'all';
    byId('unread-empty').hidden = !!term || state.filter !== 'unread' || visible.length > 0;
    byId('more-threads').hidden = !state.moreThreads;
  }

  function renderChat(state) {
    const chat = state.chat;
    pane.hidden = !chat;
    byId('chat-empty').hidden = !!chat;
    byId('inbox-layout').classList.toggle('has-conversation', !!chat);
    if (!chat) return;
    const thread = state.threads.find(item => item.peer === chat.peer) || chat;
    const name = byId('peer');
    name.dataset.presence=thread.blocked?'':thread.handle||'';
    name.classList.remove('hs-here');
    document.dispatchEvent(new Event('ha-check-presence'));
    if (thread.handle) {
      const link = document.createElement('a');
      link.href = profileURL(thread.handle);
      link.textContent = peerName(thread);
      name.replaceChildren(link);
    } else name.textContent = peerName(thread);
    byId('peer-initials').textContent = initials(thread.display_name);
    const handle = byId('peer-handle');
    handle.hidden = !thread.handle;
    handle.textContent = thread.handle ? `@${thread.handle}` : '';
    menu.hidden = !chat.peer;
    block.textContent = thread.blocked ? t('Разблокировать', 'Unblock') : t('Заблокировать', 'Block');
    byId('compose-hint').hidden = !!chat.peer || state.publicProfile;
    byId('blocked-hint').hidden = !thread.blocked;
    form.hidden = !!thread.blocked || (!chat.peer && !state.publicProfile);
    if(form.hidden)recorder.clear();
    dialogue.hidden = !chat.peer;
    older.hidden = !chat.more;
    dialogue.setAttribute('aria-label', t('История переписки', 'Message history'));
  }

  function renderMessages(chat, scroll) {
    const wasNearBottom = atBottom();
    const oldHeight = dialogue.scrollHeight;
    const shown = [];
    let lastDay;
    for (const message of chat.messages) {
      const date = new Date(message.sent_at);
      if (date.toDateString() !== lastDay) {
        lastDay = date.toDateString();
        const day = document.createElement('li');
        day.className = 'acc-message-day';
        day.textContent = dayLabel(date);
        shown.push(day);
      }
      const row = document.createElement('li');
      row.className = message.mine ? 'acc-message is-mine' : 'acc-message';
      const text = document.createElement('p');
      text.textContent = message.body;
      const time = document.createElement('time');
      time.dateTime = message.sent_at;
      time.textContent = timeLabel(date);
      if (message.mine && message.read) time.textContent += t(' · прочитано', ' · read');
      if(message.body==='🎙 Voice'){
        const state=session;
        const existing=history.querySelector('[data-voice="'+Number(message.id)+'"]');
        const player=existing||audioMessage(message,t,id=>rpc(state,'social_media',{op:'get',args:{kind:'voice',id}}));
        player.dataset.voice=message.id;
        row.append(player,time);
      }else row.append(text,time);
      shown.push(row);
    }
    history.replaceChildren(...shown);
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
    recorder.clear();
    if (state.chat) state.drafts.set(state.chat.key, input.value);
  }

  async function loadPeerImage(state, chat) {
    showImage(state.client, peerImage, chat.avatar);
    if (!chat.handle || chat.avatar !== undefined) return;
    const data = await rpc(state, 'read_public_profile', {profile_handle:chat.handle});
    if (live(state) && state.chat === chat) showImage(state.client, peerImage, data?.art?.avatar);
  }

  function open(state, thread, focus = true) {
    if (!live(state)) return;
    state.lookup++;
    stash(state);
    menu.open = false;
    state.chat = {...thread, key:thread.peer || thread.handle, messages:[], lastRead:0, more:false};
    input.value = state.drafts.get(state.chat.key) || '';
    submit.disabled = false;
    block.disabled = false;
    older.disabled = false;
    chatStatus.textContent = '';
    history.replaceChildren();
    renderThreads(state);
    renderChat(state);
    loadPeerImage(state, state.chat).catch(() => {});
    read(state, state.chat, {bottom:true}).catch(() => { if (live(state)) chatStatus.textContent = failed(); });
    if (focus) {
      byId('peer').focus({preventScroll:true});
      if (window.matchMedia('(max-width: 720px)').matches) pane.scrollIntoView({block:'start'});
    }
  }

  async function composeTo(state, handle, focus = false) {
    if (!handle) return;
    const lookup = ++state.lookup;
    const existing = state.threads.find(thread => thread.handle === handle);
    if (existing) { open(state, existing, focus); return; }
    const [target, self] = await Promise.all([
      rpc(state, 'read_public_profile', {profile_handle:handle}),
      state.client.from('account_profiles').select('is_public').eq('user_id', state.owner).maybeSingle(),
    ]);
    if (!live(state) || lookup !== state.lookup) return;
    if (self.error) throw self.error;
    state.publicProfile = !!self.data?.is_public;
    if (target?.allow_messages) open(state, {handle:target.handle, display_name:target.display_name, avatar:target.art?.avatar || null}, focus);
    else status.textContent = t('Новый диалог с этим профилем недоступен.', 'You cannot start a conversation with this profile.');
  }

  for (const button of filterButtons) button.addEventListener('click', () => {
    if (!session) return;
    session.filter = button.dataset.threadFilter;
    renderThreads(session);
  });
  finder.addEventListener('submit', async event => {
    event.preventDefault();
    const state = session;
    if (!state || findButton.disabled) return;
    const handle = profileHandle(finder.elements.to.value);
    status.textContent = '';
    if (!handle) {
      status.textContent = t('Введи @имя профиля.', 'Enter a profile @handle.');
      return;
    }
    findButton.disabled = true;
    try { await composeTo(state, handle, true); }
    catch (_) { handleError(state, status, failed()); }
    finally { if (live(state)) findButton.disabled = false; }
  });
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.isComposing || submit.disabled) return;
    event.preventDefault();
    form.requestSubmit();
  });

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
    menu.open = false;
    menu.querySelector('summary').focus();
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
    session.lookup++;
    stash(session);
    session.chat = null;
    showImage(session.client, peerImage, '');
    input.value = '';
    history.replaceChildren();
    renderThreads(session);
    renderChat(session);
    const returnControl = list.querySelector('button') || finder.elements.to;
    returnControl.focus({preventScroll:true});
    byId('threads').scrollIntoView({block:'start'});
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
  // Keep the open conversation fresh without polling the entire inbox at chat speed.
  setInterval(() => {
    const state = session;
    if (state?.chat?.peer && !document.hidden && navigator.onLine !== false && live(state)) {
      read(state, state.chat).catch(() => {});
    }
  }, 4000);
  setInterval(() => {
    if (session && !document.hidden && navigator.onLine !== false) loadThreads(session).catch(() => {});
  }, 12000);

  return {
    async show(client, owner) {
      recorder.clear();
      if (session?.owner === owner) return;
      session = owner ? {client, owner, filter:'all', lookup:0, threads:[], drafts:new Map(), pending:new Map()} : null;
      showUnread(false);
      finder.reset();
      query.value = '';
      input.placeholder = t('Написать сообщение…', 'Write a message…');
      findButton.disabled = false;
      host.hidden = !session;
      showImage(client, peerImage, '');
      list.replaceChildren();
      history.replaceChildren();
      input.value = status.textContent = chatStatus.textContent = '';
      pane.hidden = true;
      byId('chat-empty').hidden = false;
      byId('inbox-layout').classList.remove('has-conversation');
      const state = session;
      if (!state) return;
      try {
        await loadThreads(state);
        if (!live(state) || state.lookup !== 0) return;
        if (!conversation) {
          await composeTo(state, recipient);
          return;
        }
        const thread = state.threads.find(row => row.peer === conversation);
        if (thread) {
          open(state, thread, false);
          return;
        }
        const messages = await rpc(state, 'read_profile_thread', {conversation_peer:conversation, before_id:null});
        if (live(state) && state.lookup === 0 && messages.length) open(state, {peer:conversation}, false);
      } catch (_) { handleError(state, status, failed()); }
    },
    localize() {
      recorder.localize();
      if (!session) return;
      input.placeholder = t('Написать сообщение…', 'Write a message…');
      renderThreads(session);
      renderChat(session);
      if (session.chat) renderMessages(session.chat);
    },
  };
}
