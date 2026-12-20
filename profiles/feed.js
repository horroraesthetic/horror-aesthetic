import {element as el} from '../similar-films.js?v=4';
import * as account from '../account/sync.js?v=1';
import {initials, profileHandle} from '../account/profile-labels.js?v=1';
import {showImage} from '../account/profile-art.js?v=1';

export function mountFeed(host, {translate:t, params, fromApp}) {
  host.classList.add('club');
  const thread = /^[1-9][0-9]{0,17}$/.test(params.get('post')) ? params.get('post') : null;
  const author = profileHandle(params.get('author'));
  const scope = thread ? 'all' : author ? 'author' :
    ['following','mine'].includes(params.get('scope')) ? params.get('scope') : 'all';
  const url = (fields, path = './') => {
    const link = new URL(path, import.meta.url);
    for (const [k,v] of Object.entries(fields)) if (v) link.searchParams.set(k,v);
    if (fromApp) link.searchParams.set('from','app');
    return link.href;
  };
  const anchor = (label, href, css='') => {
    const node = el('a',css,label);
    node.href = href;
    return node;
  };
  const feedLink = (fields = {}) => url({view:'feed',...fields});
  const profileLink = fields => url(fields,'../account/');
  const button = (label, action, css='') => {
    const node = el('button',css,label);
    node.type = 'button';
    node.addEventListener('click',action);
    return node;
  };
  const filters = el('nav','club-tabs');
  const heading = el('h2','pd-results-title');
  const intro = el('div','club-context');
  const list = el('div','club-list');
  const status = el('p','pd-status');
  status.setAttribute('role','status');
  const more = button('',() => load(true),'club-more');
  const composer = el('form','club-compose');
  const body = el('textarea');
  const spoiler = el('input');
  spoiler.type = 'checkbox';
  body.required = true;
  body.maxLength = 1200;
  body.rows = 3;
  const tag = el('label');
  const label = el('span');
  const count = el('span','club-length','0 / 1200');
  const send = el('button','club-send');
  send.type = 'submit';
  const footer = el('div','club-tools');
  tag.append(spoiler,label);
  footer.append(tag,count,send);
  composer.append(body,footer);
  const primary = el('div','club-origin');
  const actionStatus = el('p','club-feedback');
  actionStatus.setAttribute('role','status');
  host.replaceChildren(heading,filters,intro,primary,composer,actionStatus,status,list,more);

  let client, owner, session=0, nonce, pending=false, loading=false, failed=false;
  let items=[], canPost=false, hasMore=false, missing=false, initialized=false;
  let activeRequest=0, lastActive=0;
  const valid = () => owner && account.user?.id === owner && !account.recovering;
  const opened = new Set();
  const updateForm = () => {
    count.textContent = body.value.length + ' / 1200';
    send.disabled = !body.value.trim() || pending || !canPost;
  };
  body.oninput = () => { nonce = null; updateForm(); };
  spoiler.onchange = () => { nonce = null; };

  function card(row) {
    const node = el('article','club-post');
    node.dataset.entry = row.id;
    const authorName = row.display_name || t('Зритель','Viewer');
    const handle = profileHandle(row.handle);
    const identity = anchor('',profileLink(row.mine ? {} : {u:handle}),'pd-identity');
    const avatar = el('span','pd-avatar',initials(authorName));
    avatar.setAttribute('aria-hidden','true');
    if (row.avatar) {
      const photo = el('img');
      photo.alt = '';
      avatar.append(photo);
      showImage(client,photo,row.avatar);
    }
    const names = el('span','pd-identity-copy');
    const name = el('strong','',authorName);
    if (row.is_creator) {
      const badge=el('span','ha-verified-badge');
      badge.setAttribute('role','img');
      badge.setAttribute('aria-label',t('Создатель сайта','Site creator'));
      name.append(badge);
    }
    names.append(name);
    if (handle) names.append(el('span','pd-handle','@'+handle));
    identity.append(avatar,names);
    const meta = el('header','club-meta');
    const time = el('time','',new Intl.DateTimeFormat(document.documentElement.lang,
      {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(row.created_at)));
    time.dateTime = row.created_at;
    meta.append(identity,time);
    node.append(meta);
    const copy = el('p','club-body',row.body);
    if (row.spoiler) {
      const details=el('details','club-spoiler');
      details.open=opened.has(row.id);
      details.ontoggle=()=>{ if (details.open) opened.add(row.id); else opened.delete(row.id); };
      details.append(el('summary','',t('Спойлер','Spoiler')),copy);
      node.append(details);
    } else node.append(copy);
    const tools = el('div','club-tools');
    if (!row.parent) {
      const heart = button('♥ '+row.likes,() => mutate(row.liked ? 'unlike' : 'like',row),'club-heart');
      heart.disabled = row.mine || !canPost || pending;
      heart.setAttribute('aria-pressed',String(row.liked));
      heart.setAttribute('aria-label',t('Нравится','Like')+' · '+row.likes);
      tools.append(heart);
      if (!thread) tools.append(anchor(t('Ответы','Replies')+' · '+row.replies,feedLink({post:row.id})));
      else tools.append(el('span','',t('Ответы','Replies')+' · '+row.replies));
    } else if (!thread) {
      tools.append(anchor(t('К обсуждению','View thread'),feedLink({post:row.parent})));
    }
    if (row.can_delete) {
      const del = button(t('Удалить','Delete'),()=>{
        const prompt = row.parent ? t('Удалить ответ?','Delete reply?') :
          t('Удалить запись вместе со всеми ответами?','Delete post and all replies?');
        if (window.confirm(prompt)) mutate('delete',row);
      }, 'club-delete');
      del.disabled = pending;
      tools.append(del);
    }
    if (tools.childElementCount) node.append(tools);
    return node;
  }

  function paint() {
    heading.textContent = thread ? t('Обсуждение','Discussion') :
      author ? t('Записи @','Posts by @')+author : t('Лента зрителей','Community feed');
    filters.replaceChildren();
    for (const [key,title] of [['all',t('Все','All')],['following',t('Подписки','Following')],['mine',t('Мои записи','My posts')]]) {
      const tab = anchor(title,feedLink({scope:key==='all' ? null : key}));
      if (!thread && scope===key) tab.setAttribute('aria-current','page');
      filters.append(tab);
    }
    if (owner) {
      const reload = button(t('Обновить','Refresh'),()=>load(false));
      reload.disabled = loading || pending;
      filters.append(reload);
    }
    intro.replaceChildren();
    const guest = initialized && !owner && !failed;
    if (guest) {
      intro.append(el('p','',t('Войди, чтобы читать ленту, публиковать записи и отвечать другим зрителям.',
        'Sign in to read the feed, post and reply to other viewers.')),
        anchor(t('Войти или зарегистрироваться','Sign in or register'),profileLink({return_feed:'1',post:thread,author,
          scope:['mine','following'].includes(scope) ? scope : null}),'club-call'));
    } else if (owner && !canPost && !loading && !failed && !missing) {
      intro.append(el('p','',t('Чтобы писать и ставить лайки, открой свой профиль и включи показ в каталоге.',
        'Publish and list your profile to post and like.')),anchor(t('Настроить профиль','Edit profile'),profileLink({edit:'1'})));
    }
    composer.hidden = !canPost || missing || (!thread && !['all','mine'].includes(scope));
    body.placeholder = thread ? t('Написать ответ…','Write a reply…') :
      t('Какой хоррор до сих пор не выходит из головы?','Which horror film is still on your mind?');
    body.setAttribute('aria-label',thread ? t('Ответ','Reply') : t('Новая запись','New post'));
    label.textContent = t('Спойлер','Spoiler');
    send.textContent = thread ? t('Ответить','Reply') : t('Опубликовать','Post');
    updateForm();
    for (const img of host.querySelectorAll('.club-post img')) showImage(client,img,'');
    list.replaceChildren();
    primary.replaceChildren();
    for (const row of items) (thread && !row.parent ? primary : list).append(card(row));
    let msg = '';
    if (failed) msg = t('Не удалось загрузить ленту. Проверь соединение.','Unable to load the feed. Check your connection.');
    else if (!initialized || loading) msg = t('Загружаем…','Loading…');
    else if (missing) msg = t('Обсуждение недоступно.','Discussion unavailable.');
    else if (owner && thread) msg = t('Ответы · сначала новые','Replies · newest first');
    else if (owner && !items.length) msg = scope === 'following' ?
      t('Здесь появятся записи тех, на кого ты подпишешься.','Posts from people you follow will appear here.') :
      scope === 'all' ? t('Здесь пока тихо. С какого фильма начнём?','It’s quiet here. What should we watch first?') :
        t('Здесь пока нет записей.','No posts yet.');
    status.textContent = msg;
    more.hidden = !failed && !hasMore;
    more.disabled = loading || pending;
    more.textContent = failed ? t('Повторить','Retry') : t('Показать ещё','Show more');
  }

  async function load(append=false) {
    if (!client) return connect();
    if (!valid() || pending) return;
    const revision = ++activeRequest;
    loading = true;
    failed = false;
    lastActive = Date.now();
    paint();
    try {
      const {data,error} = await client.rpc('community_feed',{
        scope,thread_id:thread,before_id:append ? items.at(-1)?.id : null,by_handle:author||null,
      });
      if (revision !== activeRequest || !valid()) return;
      if (error || (data && !Array.isArray(data.items))) throw error || new Error();
      missing = !data;
      canPost = !!data?.can_post;
      hasMore = !!data?.more;
      const next = data?.items || [];
      items = append && data ? items.concat(next) : next;
    } catch {
      if (revision===activeRequest) failed=true;
    } finally {
      if (revision===activeRequest) { loading=false; paint(); }
    }
  }

  async function mutate(operation,row) {
    if (pending || !valid() || loading) return;
    const revision=session;
    const posting = operation==='post' || operation==='reply';
    pending=true;
    actionStatus.textContent='';
    body.readOnly = spoiler.disabled = true;
    updateForm();
    try {
      const input = {operation,target_id:row?.id || thread};
      if (posting) Object.assign(input,{content:body.value.trim(),has_spoiler:spoiler.checked,
        request_nonce:nonce ||= crypto.randomUUID()});
      const {error} = await client.rpc('community_action',input);
      if (revision!==session || !valid()) return;
      if (error) throw error;
      if (posting) {
        body.value = '';
        spoiler.checked = false;
        nonce = null;
      } else if (operation==='delete') {
        items = items.filter(item=>item!==row);
        if (thread && row.id===thread) {
          location.replace(feedLink());
          return;
        }
      } else {
        row.liked = operation==='like';
        row.likes = Math.max(0,row.likes + (row.liked ? 1 : -1));
        return;
      }
      pending=false;
      await load();
    } catch (error) {
      if (revision===session) actionStatus.textContent=error?.code==='P0429' ?
        t('Слишком часто. Подожди минуту.','Too fast. Wait a minute.') :
        t('Не удалось сохранить. Обнови ленту и повтори.','Could not save. Refresh and retry.');
    } finally {
      if (revision===session) {
        pending=false;
        body.readOnly = spoiler.disabled = false;
        paint();
      }
    }
  }
  composer.onsubmit = event=>{
    event.preventDefault();
    if (body.value.trim()) mutate(thread ? 'reply' : 'post');
  };
  function reset(){
    session++;
    activeRequest++;
    owner = account.recovering ? null : account.user?.id;
    pending=failed=loading=hasMore=canPost=missing=false;
    items=[];
    opened.clear();
    nonce = null;
    body.readOnly = spoiler.checked = spoiler.disabled = false;
    body.value = actionStatus.textContent = '';
    if (owner) load();
    else paint();
  }
  async function connect(){
    try {
      client=await account.startAccount();
      if (!client) throw new Error();
      document.addEventListener('ha-account-session',reset);
      initialized=true;
      reset();
    } catch { failed=true; paint(); }
  }
  function resume() {
    if (!document.hidden && !pending && !loading && Date.now()-lastActive>15000 && valid()) load();
  }
  window.addEventListener('online',resume);
  window.addEventListener('pageshow',resume);
  document.addEventListener('visibilitychange',resume);
  connect();
  return {localize:paint};
}
