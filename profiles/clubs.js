import {element as el} from '../similar-films.js?v=4';
import * as account from '../account/sync.js?v=1';
import {sessionKey} from '../account/sync-state.js?v=1';
import {initials} from '../account/profile-labels.js?v=1';
import {showImage} from '../account/profile-art.js?v=1';
import {filmTools} from './films.js?v=1';

const themes=[
  ['kaidan','well-girl','J-хоррор','J-Horror','Какой японский призрак до сих пор не даёт вам спать?','Which Japanese ghost still keeps you awake?'],
  ['tapes','tv-vcr','Найденные плёнки','Found footage','Какую запись вы приняли за настоящую?','Which recording did you think was real?'],
  ['slasher','red-chair','Слэшеры','Slashers','Кто из героев заслуживал дожить до титров?','Who deserved to survive until the credits?'],
  ['folklore','torii-ghost','Фолк-хоррор','Folk horror','Какая местная легенда достойна экранизации?','Which local legend deserves a film?'],
  ['mind','darkroom-mirror','Игры разума','Mind games','Какую концовку вы всё ещё пытаетесь разгадать?','Which ending are you still trying to unravel?'],
  ['midnight','train-rain','После полуночи','After midnight','Что смотрим сегодня ночью?','What are we watching tonight?'],
];
const defaults=themes.map(([id],cover)=>({id,cover,official:true}));
const validId=/^(?:[a-z]{4,12}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/;
const hasSession=()=>{try{return !!localStorage.getItem(sessionKey);}catch{return false;}};
const viewer=()=>!account.recovering && account.user?.id;
const image=cover=>'../img/mag/'+themes[cover][1]+'.webp';
const action=(label,fn,css='')=>{
  const button=el('button',css,label);
  button.type='button';
  button.onclick=fn;
  return button;
};

export function mountClubs(host,{translate:t,params,fromApp}) {
  host.className='circles';
  const id=params.get('club')||'';
  const url=(path,fields={})=>{
    const u=new URL(path,import.meta.url);
    for(const [key,value] of Object.entries(fields)) if(value) u.searchParams.set(key,value);
    if(fromApp) u.searchParams.set('from','app');
    return u.href;
  };
  const page=club=>url('./',{view:'clubs',club});
  const link=(text,href,css='')=>{
    const a=el('a',css,text);
    a.href=href;
    return a;
  };
  const title=c=>c.official?t(themes[c.cover][2],themes[c.cover][3]):c.title;
  const topic=c=>c.official?t(themes[c.cover][4],themes[c.cover][5]):c.topic;
  const members=c=>c.members===undefined?t('Открытый клуб','Open club'):t('Участники · ','Members · ')+c.members;
  const signin=()=>link(t('Войти','Sign in'),url('../account/',{return_clubs:1,club:id}),'cc-primary');
  const enable=()=>link(t('Открыть профиль','List my profile'),url('../account/?edit=1#acc-directory-setting'),'cc-primary');
  const status=el('div','cc-status');
  status.setAttribute('role','status');
  const panel=el('div');
  host.replaceChildren(status,panel);
  let client,owner,revision=0,busy=false,checking=false,data,filter='',mine=false,createForm;
  let attached,nonce,chat,more,thread,compose,body,spoiler,send,films,readId,newest;
  let messages=[],older=false,starting=false;
  const bubbles=new Map();
  function cleanup(keep=new Set()){
    for(const [id,entry] of bubbles) {
      if(keep.has(id))continue;
      const photo=entry.node.querySelector('.cc-avatar img');
      if(photo)showImage(client,photo,null);
      bubbles.delete(id);
    }
  }
  const opened=new Set();
  const valid=()=>owner && owner===viewer();
  function ticket(c) {
    const card=link('',page(c.id),'cc-card');
    const art=el('img');
    art.src=image(c.cover);
    art.alt='';
    art.loading='lazy';
    card.append(art);
    const top=el('span','cc-flags');
    top.append(el('span','',c.joined?t('✓ В клубе','✓ Joined'):c.official?'HA':t('Зрительский','Community')));
    if(c.unread) top.append(el('b','cc-count',c.unread>99?'99+':String(c.unread)));
    card.append(top,el('strong','',title(c)),el('span','cc-meta',members(c)+'  →'));
    return card;
  }
  function create() {
    const dialog=el('dialog','cc-dialog');
    const form=el('form');
    const label=el('h2','',t('Свой киноклуб','Start a club'));
    label.id='cc-create-title';
    dialog.setAttribute('aria-labelledby',label.id);
    const name=el('input');
    name.required=true;name.minLength=3;name.maxLength=48;
    const desc=el('textarea');
    desc.maxLength=160;desc.rows=2;
    const covers=el('div','cc-options');
    const error=el('span','cc-status');
    error.setAttribute('role','status');
    let cover=0;
    const token=crypto.randomUUID();
    themes.forEach((theme,i)=>{
      const b=action('',()=>{
        cover=i;
        for(const child of covers.children) child.setAttribute('aria-pressed',String(b===child));
      });
      const art=el('img');art.src=image(i);art.alt=t(theme[2],theme[3]);
      b.append(art);b.setAttribute('aria-pressed',String(!i));covers.append(b);
    });
    const ok=el('button','cc-primary',t('Создать клуб','Create club'));
    const cancel=action(t('Отмена','Cancel'),()=>dialog.close());
    const field=(label,control)=>{
      const item=el('label','',label);
      item.append(control);
      return item;
    };
    form.append(label,field(t('Название','Club name'),name),field(t('О чём общаемся','Topic'),desc),
      el('span','',t('Обложка','Cover')),covers,el('small','',t('Название и описание видны всем вошедшим. Любой зритель с открытым профилем в каталоге может вступить и читать историю чата.',
        'Signed-in viewers can see the title and topic. Anyone with a listed public profile can join and read past messages.')),error,ok,cancel);
    dialog.append(form);host.append(dialog);createForm=dialog;
    dialog.onclose=()=>{dialog.remove();createForm=null;};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(name.value.trim().length<3) {name.focus();return;}
      const stamp=revision;
      form.inert=true;
      try {
        const result=await rpc('create',{title:name.value.trim(),topic:desc.value.trim(),cover,nonce:token});
        if(stamp===revision && valid() && dialog.open) location.assign(page(result.id));
      } catch(err) { error.textContent=problem(err); }
      finally {form.inert=false;}
    };
    dialog.showModal();
  }
  function directory() {
    const bar=el('div','cc-bar');
    const search=el('input','cc-query');
    search.type='search';search.placeholder=t('Найти киноклуб','Search clubs');
    search.setAttribute('aria-label',search.placeholder);
    search.value=filter;
    const all=action(t('Все клубы','All clubs'),()=>{mine=false;show();});
    const joined=action(t('Мои','Joined'),()=>{mine=true;show();});
    const grid=el('div','cc-grid');
    function show(){
      const items=data.items.filter(c=>(!mine||c.joined) && (title(c)+' '+topic(c)).toLowerCase().includes(filter.trim().toLowerCase()));
      all.setAttribute('aria-pressed',String(!mine));
      joined.setAttribute('aria-pressed',String(mine));
      grid.replaceChildren(...items.map(ticket));
      if(!items.length) grid.append(el('p','cc-help',mine&&!filter?t('Вступите в клуб, чтобы видеть его здесь.','Join a club to see it here.'):t('Клубы не найдены','No clubs found')));
    }
    search.oninput=()=>{filter=search.value;show();};
    bar.append(search,all);
    if(valid())bar.append(joined);
    bar.append(!valid()?signin():data.eligible?action(t('+ Создать','+ Create'),create,'cc-primary'):enable());
    const header=el('div','cc-row');
    header.append(el('h2','',t('Киноклубы','Film clubs')),link(t('Выбрать фильм вместе →','Vote together →'),url('../vote/')));
    const hint=el('p','cc-help',!valid()?t('Войдите, чтобы создать свой клуб или вступить в чат.','Sign in to create a club or join a chat.'):
      !data.eligible?t('Для участия откройте профиль и включите его показ в каталоге.','Make your profile public and listed to participate.'):
      t('Участники видят историю чата. Отмечайте спойлеры.','Members can read chat history. Mark spoilers.'));
    panel.replaceChildren(header,bar,hint,grid);
    show();
  }
  function describe(c){
    const header=el('header','cc-banner');
    header.style.setProperty('--cover','url("'+image(c.cover)+'")');
    const controls=el('div','cc-row');
    const share=action(t('Поделиться','Share'),null);
    share.dataset.haShare=page(id);share.dataset.shareTitle=title(c)+' · HORROR AESTHETIC';
    controls.append(link(t('← Клубы','← Clubs'),page()),share);
    const meta=el('div','cc-row');
    meta.append(el('span','cc-meta',members(c)));
    if(c.joined) meta.append(action(t('Выйти из клуба','Leave club'),()=>{
      if(confirm(t('Покинуть клуб? Сообщения останутся в чате.','Leave the club? Your messages will stay in the chat.'))) run('leave');
    }));
    if(c.can_archive) meta.append(action(t('Закрыть клуб','Close club'),()=>{
      if(confirm(t('Закрыть клуб для всех участников? История станет недоступна.','Close this club for all members? Chat history will become unavailable.')))run('archive');
    }));
    header.append(controls,el('h2','',title(c)),el('p','',topic(c)),meta);
    return header;
  }
  function preview(c){
    const info=el('div','cc-join');
    info.append(el('p','',t('Открытый клуб. Любой зритель с публичным профилем в каталоге может вступить и прочитать историю чата.',
      'An open club. Anyone with a public, listed profile can join and read chat history.')),
      !valid()?signin():c.eligible?action(t('Вступить в клуб','Join club'),()=>run('join'),'cc-primary'):enable());
    panel.replaceChildren(describe(c),info);
  }
  function bubble(m) {
    const key=JSON.stringify(m);
    const cached=bubbles.get(m.id);
    if(cached?.key===key)return cached.node;
    const photo=cached?.node.querySelector('.cc-avatar img');
    if(photo)showImage(client,photo,null);
    const item=el('article','cc-bubble'+(m.mine?' mine':''));
    item.dataset.message=m.id;
    const author=link('',url('../account/',m.mine?{}:{u:m.handle}),'cc-author');
    const face=el('span','cc-avatar',initials(m.display_name));
    face.setAttribute('aria-hidden','true');
    if(m.avatar) {
      const photo=el('img');photo.alt='';face.append(photo);
      showImage(client,photo,m.avatar);
    }
    author.append(face,el('strong','',m.display_name||'@'+m.handle));
    if(m.creator)author.append(el('span','ha-verified-badge'));
    const head=el('header','cc-row');
    head.append(author,el('time','',new Date(m.created_at).toLocaleString(document.documentElement.lang,
      {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})));
    item.append(head);
    if(m.film_id){
      const card=films.card(m.film_id);
      // A film card grows once its catalogue record arrives.
      const observer=new MutationObserver(()=>{
        observer.disconnect();
        if(card.isConnected && !older && newest.hidden) {
          thread.scrollTop=thread.scrollHeight;
          mark();
        }
      });
      observer.observe(card,{childList:true});
      item.append(card);
    }
    const copy=el('p','cc-body',m.body);
    if(m.spoiler) {
      const details=el('details','club-spoiler');
      details.append(el('summary','',t('Спойлер','Spoiler')),copy);
      details.open=opened.has(m.id);
      details.ontoggle=()=>{
        if(!item.isConnected)return;
        if(details.open)opened.add(m.id);else opened.delete(m.id);
        if(newest.hidden && item===thread.lastElementChild && item.offsetHeight<=thread.clientHeight)
          thread.scrollTop=thread.scrollHeight;
        newest.hidden=!older&&closeToEnd();
        mark();
      };
      item.append(details);
    } else item.append(copy);
    const footer=el('footer','cc-row');
    const like=action('♥ '+m.likes,()=>run(m.liked?'unlike':'like',{id:m.id}),'cc-like');
    like.setAttribute('aria-pressed',String(m.liked));
    footer.append(like);
    like.setAttribute('aria-label',t('Нравится · ','Like · ')+m.likes);
    if(!m.mine)footer.append(action(t('Ответить','Reply'),()=>{
      body.value=('@'+m.handle+' '+body.value).slice(0,1200);body.focus();body.oninput();
    }));
    if(m.can_delete)footer.append(action(t('Удалить','Delete'),()=>{
      if(confirm(t('Удалить сообщение?','Delete message?')))run('delete',{id:m.id});
    }));
    item.append(footer);
    bubbles.set(m.id,{node:item,key});
    return item;
  }
  function closeToEnd(){return thread && thread.scrollHeight-thread.scrollTop-thread.clientHeight<48;}
  function mark(){
    if(!valid() || document.hidden || !thread?.isConnected || !closeToEnd() || !messages.length || older)return;
    const rect=thread.getBoundingClientRect();
    if(rect.bottom>innerHeight-60 || rect.bottom<110)return;
    const last=messages.at(-1).id;
    if(last===readId)return;
    readId=last;
    const stamp=revision;
    rpc('seen',{id:last}).then(()=>{
      if(stamp===revision) document.dispatchEvent(new Event('ha-club-seen'));
    }).catch(()=>{if(stamp===revision)readId=null;});
  }
  function paint(scrollToEnd=false,prepend=false){
    const y=thread.scrollTop,previous=thread.scrollHeight;
    const anchor=thread.querySelector('.cc-bubble');
    const beforeTop=anchor?.getBoundingClientRect().top;
    more.hidden=!data.more;
    cleanup(new Set(messages.map(m=>m.id)));
    thread.replaceChildren(more,...messages.map(bubble));
    if(!messages.length) thread.append(el('div','cc-intro',t('Начните разговор. Какой фильм посоветуете клубу?','Start the conversation. Which film would you recommend?')));
    thread.scrollTop=scrollToEnd?thread.scrollHeight:prepend?y+thread.scrollHeight-previous:y;
    if(prepend && anchor?.isConnected)thread.scrollTop+=anchor.getBoundingClientRect().top-beforeTop;
    newest.hidden=!older&&closeToEnd();
    requestAnimationFrame(mark);
  }
  function chatView() {
    chat=el('div','cc-room club');
    thread=el('div','cc-thread');
    thread.tabIndex=0;
    thread.setAttribute('aria-label',t('Чат клуба','Club chat'));
    thread.setAttribute('role','region');
    more=action(t('Ранее','Earlier messages'),()=>run('read',{before:messages[0].id}),'cc-earlier');
    newest=action(t('К новым сообщениям ↓','Latest messages ↓'),()=>{
      if(older)run('read');
      else {thread.scrollTop=thread.scrollHeight;mark();refresh();}
    },'cc-latest');
    thread.onscroll=()=>{newest.hidden=!older&&closeToEnd();mark();};
    compose=el('form','cc-compose');
    if(films)films.localize();
    else films=filmTools({t,fromApp,feedLink:({film})=>url('./',{view:'feed',film}),onSelect:key=>{attached=key;nonce=null;}});
    body=el('textarea');body.rows=2;body.maxLength=1200;
    body.placeholder=t('Написать в клуб…','Message the club…');
    body.setAttribute('aria-label',body.placeholder);
    spoiler=el('input');spoiler.type='checkbox';
    const label=el('label');
    label.append(spoiler,el('span','',t('Спойлер','Spoiler')));
    send=el('button','cc-primary',t('Отправить','Send'));send.type='submit';send.disabled=true;
    const controls=el('div','cc-row');
    controls.append(label,send);
    body.oninput=()=>{send.disabled=!body.value.trim();nonce=null;};
    spoiler.onchange=()=>{nonce=null;};
    compose.append(body,films.panel,controls);
    compose.onsubmit=e=>{
      e.preventDefault();
      if(busy||!body.value.trim())return;
      nonce ||= crypto.randomUUID();
      run('send',{body:body.value.trim(),spoiler:spoiler.checked,nonce,film_id:attached||null});
    };
    body.onkeydown=e=>{
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))compose.requestSubmit();
    };
    chat.append(describe(data),thread,newest,compose);
    panel.replaceChildren(chat);
    paint(true);
  }
  function display(){
    if (!data) {
      const message=valid()||!validId.test(id)?t('Клуб недоступен.','Club unavailable.'):
        t('Войдите, чтобы открыть приглашение в киноклуб.','Sign in to open your club invitation.');
      panel.replaceChildren(el('p','cc-help',message),valid()?link(t('Клубы','Clubs'),page()):signin());
    } else if(!id)directory();
    else if(!data.joined) preview(data);
    else chatView();
  }
  function problem(e) {
    return e?.code==='P0429'?t('Достигнут лимит. Попробуйте позже.','Limit reached. Try again later.'):
      t('Не удалось обновить клуб. Проверьте соединение и повторите.','Could not update the club. Check your connection and retry.');
  }
  async function rpc(op,payload={}){
    const query=client.rpc('film_clubs',{op,room:id||null,payload});
    if(typeof AbortSignal.timeout==='function')query.abortSignal(AbortSignal.timeout(15000));
    const {data:result,error}=await query;
    if(error)throw error;
    return result;
  }
  async function run(op,payload={},silent=false) {
    if(!valid() || busy || (checking&&silent))return;
    const stamp=++revision;
    checking=silent;
    busy=!silent;
    if(!silent){status.replaceChildren();panel.inert=true;}
    try {
      const result=await rpc(op,payload);
      if(stamp!==revision||!valid())return;
      status.replaceChildren();
      if(op==='archive'||op==='leave'){location.replace(page());return;}
      if(!result || !result.joined || !id) {
        data=result;
        if(!data?.joined){cleanup();films=null;messages=[];attached=null;nonce=null;opened.clear();}
        display();
        return;
      }
      const previous=data;
      const before=!!payload.before;
      const changed=JSON.stringify(result.messages)!==JSON.stringify(messages);
      data=result;
      messages=before?[...result.messages,...messages]:result.messages;
      older=before;
      if(!previous?.joined||!chat?.isConnected)display();
      else {
        if(previous.members!==data.members) chat.querySelector('.cc-meta').textContent=members(data);
        if(op==='send'){
          body.value='';body.oninput();spoiler.checked=false;films.clear();
        }
        if(changed || !silent)paint(op==='send'||(!before&&op==='read'&&(!silent||closeToEnd())),before);
      }
    } catch(e) {
      if(stamp!==revision)return;
      if(!silent || !status.textContent) {
        status.replaceChildren(el('span','',problem(e)),action(t('Обновить','Reload'),()=>run(id?'read':'list')));
      }
    } finally {
      if(stamp===revision){busy=false;checking=false;panel.inert=false;}
    }
  }
  function refresh(){
    if (!document.hidden && valid() && !older && id && data?.joined && closeToEnd()) run('read',{},true);
  }
  function reset(){
    revision++;
    cleanup();films=null;body=null;
    owner=viewer();
    data=null;messages=[];older=false;readId=null;nonce=null;attached=null;busy=false;checking=false;
    opened.clear();
    createForm?.close();
    panel.inert=false;
    panel.replaceChildren();status.replaceChildren();
    if(valid()&&client){
      if(!id || validId.test(id))run(id?'read':'list');
      else display();
    }else{
      data=id?defaults.find(c=>c.id===id):{items:defaults};
      display();
    }
  }
  async function start(){
    if(starting)return;
    starting=true;
    if(hasSession())client=await account.startAccount().catch(()=>null);
    starting=false;
    reset();
  }
  document.addEventListener('ha-account-session',()=>{if(client) reset();else start();});
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',e=>{if(e.persisted)reset();});
  window.addEventListener('online',refresh);
  window.addEventListener('scroll',mark,{passive:true});
  setInterval(refresh,11000);
  start();
  return {localize(){
    if(!data)return;
    const draft=body?.value,hidden=spoiler?.checked;
    cleanup();
    display();
    if(data.joined && draft!==undefined){
      body.value=draft;body.oninput();spoiler.checked=hidden;
    }
  }};
}
