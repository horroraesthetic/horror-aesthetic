import {loadCatalogue,matchTitles} from '../film-library.js?v=4';
import * as account from '../account/sync.js?v=1';
import {sessionKey} from '../account/sync-state.js?v=1';

const $=id=>document.getElementById(id);
const stage=$('stage'), message=$('message');
const text=(ru,en)=>document.documentElement.lang==='ru'?ru:en;
const draftKey='ha-vote-draft', lastKey='ha-vote-last';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function stored(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
function remember(key,value) {
  try { sessionStorage.setItem(key,JSON.stringify(value)); } catch {}
}
function node(tag,css='',label='') {
  const part=document.createElement(tag);
  part.className=css;
  part.textContent=label;
  return part;
}
function link(label,href,css='') {
  const a=node('a',css,label);
  a.href=href;
  return a;
}
function button(label,fn,css='') {
  const b=node('button',css,label);
  b.type='button';
  b.onclick=fn;
  return b;
}
function locale(lang) {
  document.documentElement.lang=lang;
  $('language').textContent=text('EN','RU');
  $('language').setAttribute('aria-label',text('English','Русский'));
}
let lang;
try { lang=localStorage.getItem('ha-lang'); } catch {}
locale(lang==='en'||lang==='ru'?lang:/^ru/i.test(navigator.language)?'ru':'en');
$('language').onclick=()=>{
  locale(text('en','ru'));
  try {localStorage.setItem('ha-lang',document.documentElement.lang);} catch {}
  render();
};

const saved=stored(draftKey);
let films, titles, art={}, picks=['ringu','shutter','juon'], size=3, local=null, ballot=null;
let online=saved?.online===true, nonce=null, client, poll, pending=false, failed=false;
let room=location.hash.slice(1), generation=0, started=false, checking=false;
const user=()=>account.recovering ? null : account.user?.id;
const name=f=>text(f.ru||f.en,f.en);
const meta=f=>[f.year,text(f.directorRu||f.director,f.director)].filter(Boolean).join(' · ');
function heading(kicker,title,subtitle) {
  $('kicker').textContent=kicker;
  $('title').textContent=title;
  $('lead').textContent=subtitle;
  document.title=title+' · HORROR AESTHETIC';
}
function cover(f) {
  const frame=node('span','poster');
  frame.append(node('span','type-art',name(f)));
  const file=art[f.id]||art[f.review];
  if (typeof file==='string') {
    const img=node('img');
    img.src='../img/posters/'+encodeURIComponent(file);
    img.alt='';
    img.onerror=()=>img.remove();
    frame.append(img);
  }
  return frame;
}
function filmLink(f) {
  return f.review ? '../reviews/'+encodeURIComponent(f.review)+'.html' : '../catalogue/?film='+encodeURIComponent(f.id);
}
function saveDraft() {
  remember(draftKey,{picks,size,online,local});
}
function change(ids) {
  picks=ids;
  nonce=null;
  saveDraft();
  render();
}
function tile(id,editing=false) {
  const f=films.get(id);
  const el=node('div','tile');
  const face=editing ? link('',filmLink(f),'face') : button('',()=>{
    ballot=id;
    for(const b of stage.querySelectorAll('.face')) b.setAttribute('aria-pressed',String(b===face));
    $('confirm').disabled=false;
  },'face');
  face.dataset.id=id;
  if (!editing) face.setAttribute('aria-pressed',String(ballot===id));
  face.append(cover(f),node('strong','',name(f)),node('small','',String(f.year||'')));
  el.append(face);
  if (editing) {
    const remove=button('×',()=>change(picks.filter(key=>key!==id)),'remove');
    remove.setAttribute('aria-label',text('Убрать ','Remove ')+name(f));
    el.append(remove);
  }
  return el;
}
function lineup(ids,editing) {
  const grid=node('div','lineup');
  grid.dataset.size=ids.length;
  grid.append(...ids.map(id=>tile(id,editing)));
  return grid;
}
function builder() {
  heading(text('Ночной сеанс','Movie night'),text('Что смотрим?','What’s on tonight?'),
    text('Выберите от 2 до 5 хорроров. Дальше решают голоса друзей.','Pick 2 to 5 horror films. Let your friends decide.'));
  const left=node('div','selection');
  const tools=node('div','tools');
  const shuffle=button(text('Перемешать','Shuffle'),()=>{
    const available=[...films.values()].filter(f=>art[f.id]||art[f.review]);
    const pool=available.filter(f=>!picks.includes(f.id));
    if (pool.length<3) return;
    const ids=[];
    while (ids.length<Math.max(3,picks.length) && pool.length) ids.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0].id);
    change(ids);
  },'shuffle');
  shuffle.hidden=!Object.keys(art).length;
  tools.append(node('h2','',text('На выбор','Shortlist')),node('span','counter',picks.length+' / 5'),shuffle);
  left.append(tools,lineup(picks,true));
  if (picks.length<5) {
    const input=node('input','query');
    input.type='search';
    input.maxLength=80;
    input.placeholder=text('Найти фильм или режиссёра','Search title or director');
    input.setAttribute('aria-label',input.placeholder);
    const list=node('div','matches');
    let timer,limit=6;
    const watch=button(text('Из «Хочу посмотреть»','From watchlist'),()=>{
      input.value='';
      show(true);
    },'watch');
    function show(fromList=false) {
      clearTimeout(timer);
      if (!input.isConnected) return;
      list.replaceChildren();
      const q=input.value.trim();
      if (!q && !fromList) return;
      const diary=window.HA_DIARY;
      const entries=diary?.all();
      const rows=(fromList ? titles.filter(([id])=>diary?.get(films.get(id).review||id,entries).wl) :
        matchTitles(titles,q)).filter(([id])=>!picks.includes(id));
      if (!rows.length) list.append(node('p','',fromList?text('В списке нет других фильмов.','No other films in your list.'):
        text('Других совпадений нет.','No other matches.')));
      for(const [id] of rows.slice(0,limit)) {
        const f=films.get(id);
        const add=button('',()=>change([...picks,id]),'add');
        const label=node('span');
        label.append(node('strong','',name(f)),node('small','',meta(f)));
        add.append(cover(f),label,node('b','','＋'));
        list.append(add);
      }
      if (rows.length>limit) list.append(button(text('Ещё','More'),()=>{limit+=8;show(fromList);}));
      list.append(button(text('Закрыть','Close'),()=>{input.value='';show();input.focus();}));
    }
    input.oninput=()=>{clearTimeout(timer);limit=6;timer=setTimeout(()=>show(),160);};
    input.onkeydown=e=>{
      if(e.key==='Escape'){input.value='';show();}
      if(e.key==='Enter' && input.value.trim()){show();list.querySelector('.add')?.focus();}
    };
    left.append(input,watch,list);
  } else left.append(node('p','hint',text('Уберите один фильм, чтобы добавить другой.','Remove a film to add another.')));
  const panel=node('aside','ticket');
  const toggle=node('div','toggle');
  for(const [value,title] of [[false,text('На месте','In person')],[true,text('По ссылке','Online')]]) {
    const tab=button(title,()=>{online=value;saveDraft();render();});
    tab.setAttribute('aria-pressed',String(online===value));
    toggle.append(tab);
  }
  panel.append(node('h2','',text('Как голосуем?','How will you vote?')),toggle);
  if (online) {
    panel.append(node('p','hint',text('Ссылка действует 24 часа. Голосовать может любой, кто получил ссылку и вошёл в аккаунт. Итоги подводит организатор.',
      'Anyone signed in with the link can vote for 24 hours. The host closes the poll.')));
  } else {
    const counter=node('div','players');
    function step(delta) { size+=delta; saveDraft(); render(); }
    const minus=button('−',()=>step(-1)),plus=button('+',()=>step(1));
    minus.setAttribute('aria-label',text('Уменьшить','Decrease'));
    plus.setAttribute('aria-label',text('Увеличить','Increase'));
    minus.disabled=size<=2;plus.disabled=size>=12;
    counter.append(node('span','',text('Зрителей','Viewers')),minus,node('b','',String(size)),plus);
    panel.append(counter,node('p','hint',text('Передавайте телефон по кругу. Результат откроется после последнего голоса.',
      'Pass the phone around. Results appear after the final vote.')));
  }
  const go=online && !user()?loginLink():button(online?text('Создать голосование','Create poll'):text('Начать голосование','Start voting'),()=>{
    if (online) {
      nonce ||= crypto.randomUUID();
      request('create',{choices:picks,request_id:nonce});
    } else {
      local={total:0,counts:{},winner:null};
      ballot=null;
      saveDraft();
      advance();
    }
  },'primary');
  if (picks.length<2) panel.append(node('p','',text('Нужно хотя бы два фильма.','Choose at least two films.')));
  else panel.append(go);
  const last=stored(lastKey);
  if (last && last.owner===user() && uuid.test(last.id) && Date.parse(last.expires)>Date.now()) {
    panel.append(link(text('Моё последнее голосование →','My last poll →'),'#'+last.id,'return'));
  }
  stage.append(left,panel);
}

function loginLink() {
  const login=link(text('Войти для голосования','Sign in to vote'),'../account/?return_vote=1'+(uuid.test(room)?'#'+room:''),'primary');
  login.onclick=()=>{ if (!room) saveDraft(); };
  return login;
}
function advance() {
  render();
  window.scrollTo({top:0,behavior:'instant'});
  stage.focus({preventScroll:true});
}
function leave() {
  if (room) location.hash='';
  else {local=null;ballot=null;saveDraft();advance();}
}
function castLocal() {
  local.counts[ballot]=(local.counts[ballot]||0)+1;
  local.total++;
  ballot=null;
  if (local.total===size) {
    const highest=Math.max(...Object.values(local.counts));
    const leaders=picks.filter(id=>local.counts[id]===highest);
    local.winner=leaders[Math.floor(Math.random()*leaders.length)];
  }
  saveDraft();
  advance();
}
function share() {
  const b=button(text('Пригласить друзей','Invite friends'),null,'invite');
  b.dataset.haShare='./#'+room;
  b.dataset.shareTitle=text('Что смотрим? Проголосуй за хоррор','Movie night · Vote for a horror film');
  return b;
}
function vote(state,ids) {
  heading(text('Тайное голосование','Secret ballot'),room?text('Выбор друзей','Friends’ choice'):
    text('Зритель ','Viewer ')+(state.total+1)+text(' из ',' of ')+size,
    text('Нажмите на постер и подтвердите выбор. При ничьей решит жребий.',
      'Tap a poster and confirm. Ties are settled by drawing lots.'));
  const panel=node('aside','ticket');
  if (room) {
    panel.append(share(),node('strong','',text('Голосов получено · ','Votes received · ')+state.total));
    if (state.mine) panel.append(node('span','hint',text('Ваш выбор — ','You picked ')+name(films.get(state.mine))));
  } else {
    const dots=node('div','dots');
    for(let i=0;i<size;i++) dots.append(node('i',i<state.total?'done':''));
    panel.append(dots,node('strong','',text('Ваш голос','Your vote')));
  }
  const confirm=button(room && state.mine ?text('Изменить голос','Change vote'):text('Подтвердить выбор','Confirm choice'),()=>{
    if (!ballot) return;
    if (room) request('cast',{pick:ballot});
    else castLocal();
  },'primary');
  confirm.id='confirm';
  confirm.disabled=!ballot;
  panel.append(confirm);
  if (room) {
    panel.append(node('span','hint',text('До ','Until ')+new Date(state.expires).toLocaleString(document.documentElement.lang,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})));
    if (state.host && state.total) {
      const finish=button(text('Подвести итоги','Finish poll'),()=>{
        finish.replaceWith(button(text('Завершить сейчас','Close now'),()=>request('finish'),'primary'),
          button(text('Отмена','Cancel'),render));
      });
      panel.append(finish);
    } else panel.append(node('span','hint',state.host?text('Дождитесь первого голоса.','Waiting for the first vote.'):
      text('Организатор подведёт итоги.','The host will close the poll.')));
  }
  panel.append(button(room?text('К выбору фильмов','Back to shortlist'):text('Сбросить голосование','Reset poll'),()=>{
    if (room || !local.total || window.confirm(text('Сбросить все голоса?','Reset all votes?'))) leave();
  },'subtle'));
  stage.append(lineup(ids,false),panel);
}
function result(state,ids) {
  const film=films.get(state.winner);
  const total=id=>Number(state.counts[id])||0;
  const tied=ids.filter(id=>total(id)===total(film.id)).length>1;
  heading(text('Итоги голосования','Results'),text('Сегодня смотрим','Tonight’s film'),tied?
    text('Ничья. Жребий выбрал фильм среди лидеров.','A draw. The winner was picked at random among the leaders.'):
    text('У этого фильма больше всего голосов.','The most popular choice wins.'));
  const hero=node('div','winner');
  const copy=node('div');
  copy.append(node('h2','',name(film)),node('p','hint',meta(film)),
    link(film.review?text('Читать рецензию','Read review'):text('О фильме','Film details'),filmLink(film),'primary'),
    link(text('Обсудить фильм →','Discuss film →'),'../profiles/?view=feed&film='+film.id,'return'));
  hero.append(cover(film),copy);
  const panel=node('aside','ticket');
  panel.append(node('h2','',text('Голосов · ','Votes · ')+state.total));
  for(const id of [...ids].sort((a,b)=>total(b)-total(a))) {
    const row=node('div',id===film.id?'bar best':'bar');
    row.append(node('strong','',name(films.get(id))),node('b','',String(total(id))));
    row.style.setProperty('--share',total(id)*100/state.total+'%');
    panel.append(row);
  }
  if (room) panel.append(share());
  panel.append(button(text('Новый сеанс','New round'),leave));
  stage.append(hero,panel);
}
function render() {
  if (!started) return;
  stage.replaceChildren();
  message.textContent='';
  if (!room) {
    if (!local) builder();
    else if (local.winner) result(local,picks);
    else vote(local,picks);
  } else if (poll) {
    if (poll.winner) result(poll,poll.films);
    else vote(poll,poll.films);
  } else {
    heading(text('Ночной сеанс','Movie night'),text('Выбор друзей','Friends’ choice'),
      text('Голосование по приглашению','Invitation-only poll'));
    const panel=node('aside','ticket');
    if (!uuid.test(room) || failed==='missing') {
      panel.append(node('p','',text('Ссылка устарела или голосование недоступно.','Link expired or poll unavailable.')));
    } else if (!user()) panel.append(loginLink());
    else if (failed) panel.append(button(text('Повторить','Try again'),()=>request('read')));
    else panel.append(node('p','',text('Открываем сеанс…','Opening poll…')));
    panel.append(button(text('К выбору фильмов','Back to shortlist'),leave));
    stage.append(panel);
  }
  stage.inert=pending;
}
async function request(op,extra={}) {
  if (!client || !user() || pending) return;
  // A background refresh must never swallow a tap or overwrite a later vote.
  const silent=op==='read' && poll;
  if (silent && checking) return;
  const revision=++generation,owner=user();
  checking=!!silent;
  pending=!silent;
  if (!silent) {
    stage.inert=true;
    message.textContent=text('Подождите…','One moment…');
  }
  try {
    const query=client.rpc('movie_vote',{op,room:room||null,...extra});
    if (typeof AbortSignal.timeout==='function') query.abortSignal(AbortSignal.timeout(12000));
    const {data,error}=await query;
    if (generation!==revision || owner!==user()) return;
    if (error) throw error;
    if (!data || !data.films.every(id=>films.has(id))) {
      poll=null;
      failed='missing';
      render();
      return;
    }
    failed=false;
    if (op==='create') {
      room=data.id;
      history.replaceState(null,'','#'+room);
      nonce=null;
      remember(lastKey,{owner,id:room,expires:data.expires});
    }
    if (silent && poll.total===data.total && poll.mine===data.mine && !data.winner) {
      message.textContent='';
      return;
    }
    poll=data;
    if (!silent || data.mine!==silent.mine) ballot=data.mine;
    if (op==='create' || data.winner) advance();
    else render();
    if (op==='cast' && !data.winner) message.textContent=text('Голос учтён.','Vote recorded.');
  } catch (e) {
    if (revision!==generation) return;
    failed=true;
    if (!poll && room) render();
    message.textContent=e.message==='poll_limit' ? text('Лимит — 20 сеансов за 24 часа.','Limit of 20 polls per 24 hours.') :
      text('Нет связи с сеансом. Попробуйте ещё раз.','Could not reach the poll. Try again.');
  } finally {
    if (revision===generation) { checking=false; pending=false; stage.inert=false; }
  }
}
function refresh() {
  if (uuid.test(room) && !document.hidden && !poll?.winner && failed!=='missing') request('read');
}
function route() {
  generation++;
  room=location.hash.slice(1);
  poll=null;pending=false;checking=false;failed=false;ballot=null;
  render();
  refresh();
}
async function init() {
  try {
    const [library,posters]=await Promise.all([
      loadCatalogue(),
      fetch('../data/posters.json').then(r=>r.json()).catch(()=>({}))
    ]);
    films=new Map(library.map(f=>[f.id,f]));
    titles=library.map(f=>[f.id,f.en,f.ru,f.year,[f.year,f.director,f.directorRu].join(' '),null,[f.original,...f.aliases]]);
    art=posters;
    if (Array.isArray(saved?.picks) && saved.picks.length<=5 && saved.picks.every(id=>films.has(id))) {
      picks=saved.picks;
      size=saved.size;
      local=saved.local;
    }
    try { if (localStorage.getItem(sessionKey)) client=await account.startAccount(); } catch {}
    started=true;
    route();
    window.addEventListener('hashchange',route);
    window.addEventListener('pageshow',e=>{ if(e.persisted) route(); });
    document.addEventListener('ha-account-session',async()=>{
      if (!client && user()) client=await account.startAccount().catch(()=>null);
      route();
    });
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('online',refresh);
    setInterval(refresh,14000);
  } catch {
    message.replaceChildren(button(text('Загрузить фильмы ещё раз','Reload films'),()=>location.reload()));
  }
}
init();
