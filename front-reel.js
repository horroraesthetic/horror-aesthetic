import {filmKeys,forViewer,shuffled,newestReviews,resolveActivity} from './home-picks.js?v=1';
import {sessionKey} from './account/sync-state.js?v=1';

const moods = [
  ['daily','Выбор дня','Daily picks',[]],
  ['japan','J-хоррор','J-horror',['j-horror']],
  ['ghost','Призраки','Ghosts',['ghosts','haunted house']],
  ['slasher','Слэшеры','Slashers',['slasher']],
  ['mind','Психологические','Psychological',['psychological','psychological horror','paranoia']],
  ['footage','Найденные плёнки','Found footage',['found footage','mockumentary']],
  ['fun','С юмором','Horror comedy',['comedy','horror comedy','black comedy','dark comedy']],
  ['winter','Рождество','Christmas',['christmas']],
];

function make(tag,css='',text='') {
  const part=document.createElement(tag);
  part.className=css;
  part.textContent=text;
  return part;
}

export function mountReel(host, films, posters, day) {
  const t=(ru,en)=>document.documentElement.lang==='ru' ? ru : en;
  const diary=window.HA_DIARY;
  const list=host.querySelector('#fr-list');
  const genres=host.querySelector('.fr-genres');
  const feedback=host.querySelector('[role=status]');
  const [back,next]=host.querySelectorAll('[data-fr-step]');
  const key='ha-front-mood';
  const artLoader='IntersectionObserver' in window ? new IntersectionObserver(records=>{
    for (const {target,isIntersecting} of records) {
      if (!isIntersecting || !target.isConnected) continue;
      target.src=target.dataset.src;
      artLoader.unobserve(target);
    }
  },{root:list,rootMargin:'0px 25%'}) : null;
  let mood=moods[0];
  try { mood=moods.find(m=>m[0]===sessionStorage.getItem(key)) || mood; } catch {}
  const name=row=>t(row[2]||row[1],row[1]);
  // One stable shuffle for the day. Do not fetch the full catalogue on startup.
  const pool=shuffled(films.filter(row=>posters[row[0]] && Array.isArray(row[6])),day);
  if (!pool.length) { host.classList.add('fr-unavailable'); return; }
  const night=mountNightPick(document.querySelector('#night-pick'),pool,diary,t,posters);
  const bySlug=new Map(pool.map(row=>[row[0],row]));
  const byKey=new Map(pool.map(row=>[filmKeys.get(row[0])||row[0],row]));
  const tabs=make('div','fr-tabs');
  const context=make('div','fr-context');
  genres.before(tabs);
  list.before(context);
  const modes=[
    ['personal','Для вас','For you'],['friends','Друзья','Friends'],
    ['reviews','Рецензии','Reviews'],['weekly','Топ недели','This week'],
  ];
  let mode='personal', revision=0, latest, activity, error=false, loading=false;
  const dateLabel=value=>{
    const d=new Date(value);
    return Number.isNaN(+d) ? '' : d.toLocaleDateString(t('ru','en'),{day:'numeric',month:'short'});
  };
  function link(label,url,css='') {
    const node=make('a',css,label);
    node.href=url;
    return node;
  }
  function friendPost(post) {
    const node=make('article','fr-post');
    const review=post.kind==='review';
    const film=byKey.get(post.film_id);
    const heading=link(post.display_name||'@'+post.handle,'account/?u='+encodeURIComponent(post.handle),'fr-who');
    const href=review ? 'film-reviews/?film='+encodeURIComponent(post.film_id) :
      'profiles/?view=feed&post='+encodeURIComponent(post.id);
    const body=link('',href,'fr-open');
    body.append(make('small','',(review?t('Рецензия','Review'):t('Публикация','Post'))+' · '+dateLabel(post.created_at)));
    if (film) body.append(make('strong','',name(film)));
    body.append(make('span','fr-quote',post.spoiler?t('Скрыто из-за спойлеров','Spoilers hidden'):post.excerpt));
    body.append(make('b','',review?t('Читать →','Read →'):t('Обсудить →','Discuss →')));
    node.append(heading,body);
    return node;
  }

  async function select(target) {
    mode=target;
    const current=++revision;
    error=false;
    activity=null;
    loading=mode!=='personal' && !(mode==='reviews' && latest);
    draw();
    if (!loading) return;
    try {
      if (target==='reviews') {
        latest=await newestReviews(bySlug);
      } else if (localStorage.getItem(sessionKey)) {
        const account=await import('./account/sync.js?v=1');
        const client=await account.startAccount();
        const owner=account.user?.id;
        if (owner && !account.recovering && current===revision) {
          const request=client.rpc('home_activity');
          if (typeof AbortSignal.timeout==='function') request.abortSignal(AbortSignal.timeout(12000));
          const result=await request;
          if (result.error) throw result.error;
          if (current!==revision) return;
          await resolveActivity(result.data[target],byKey);
          if (current===revision && owner===account.user?.id && !account.recovering) activity=result.data;
        }
      }
    } catch {
      if (current===revision) error=true;
    }
    if (current!==revision) return;
    loading=false;
    draw();
    feedback.textContent=context.textContent;
  }
  for(const [id] of modes) {
    const button=make('button');
    button.type='button';
    button.setAttribute('aria-controls','fr-list');
    button.dataset.view=id;
    button.onclick=()=>select(id);
    tabs.append(button);
  }

  function contents(entries) {
    if (loading) {
      context.textContent=t('Загрузка…','Loading…');
      return [];
    }
    if (error) {
      context.textContent=t('Не удалось загрузить. ','Could not load. ');
      const retry=make('button','',t('Повторить','Retry'));
      retry.type='button';
      retry.onclick=()=>select(mode);
      context.append(retry);
      if (mode!=='weekly') return [];
    }
    if (mode==='friends') {
      if (!activity?.friends.length) {
        context.classList.add('fr-invite');
        context.append(make('strong','',t('С кем обсудить хоррор?','Who’s watching with you?')),
          make('span','',activity?t('У друзей пока нет открытых публикаций.','No public posts from friends yet.'):
            t('Добавляйте друзей, чтобы читать их публикации и рецензии здесь.',
              'Add friends to see their posts and reviews here.')));
        if (!activity) context.append(link(t('Войти','Sign in'),'account/','fr-signin'));
      } else context.append(t('Публикации и рецензии друзей','Posts and reviews by friends'));
      context.append(link(t('Найти друзей →','Find friends →'),'profiles/'));
      return [];
    }
    if (mode==='reviews') {
      context.textContent=t('Новые рецензии редакции','Latest editorial reviews');
      return latest;
    }
    if (mode==='weekly') {
      const popular=(activity?.weekly||[]).map(item=>({row:byKey.get(item.film_id),viewers:item.viewers,
        filmId:item.film_id})).filter(item=>item.row);
      if (popular.length) {
        context.textContent=t('По числу зрителей, написавших отзыв или участвовавших в обсуждении за 7 дней.',
          'Ranked by distinct reviewers and discussion participants over the past 7 days.');
        return popular;
      }
      const label=t('Выбор редакции на неделю','Editors’ picks this week');
      context.append(make('strong','',label));
      if (activity) context.append(t('Рейтинг появится, когда один фильм обсудят хотя бы два зрителя за 7 дней.',
        'Rankings start when two viewers discuss the same film in seven days.'));
      else if (!error) context.append(link(t('Войти для рейтинга зрителей →','Sign in for community rankings →'),'account/'));
      return shuffled(films.filter(row=>posters[row[0]] && +row[5]>=4),Math.floor((day+3)/7))
        .slice(0,12).map(row=>({row}));
    }
    const chosen=pool.filter(row=>!mood[3].length || row[6].some(tag=>mood[3].includes(tag)));
    const picks=forViewer(bySlug,chosen,diary,entries);
    if (picks.some(p=>p.source)) {
      context.append(t('По вашим оценкам и просмотрам','Based on your ratings and viewing history'),
        link(t('Дневник →','Diary →'),'screening-room/'));
    } else {
      context.append(link(t('Оцените фильмы в дневнике для личного подбора →',
        'Rate films in your diary for personal picks →'),'screening-room/'));
    }
    return picks;
  }
  function mark(control,entry) {
    const seen=!!entry.w, saved=!!entry.wl;
    control.disabled=seen;
    control.setAttribute('aria-pressed',String(saved));
    const action=seen ? t('Уже смотрел','Watched') : saved ? t('Убрать из списка','Remove from watchlist') :
      t('Хочу посмотреть','Add to watchlist');
    control.title=action;
    control.setAttribute('aria-label',action+' · '+control.dataset.name);
    control.textContent=seen||saved?'✓':'＋';
  }

  function card({row,date,source,reason,viewers,filmId},entries,index) {
    const [slug,,,year,,score]=row;
    const title=name(row);
    const item=make('div','fr-film');
    const review=make('a','fr-review');
    review.href=bySlug.has(slug)?'reviews/'+encodeURIComponent(slug)+'.html':'catalogue/?film='+encodeURIComponent(filmId);
    const art=make('span','fr-art');
    const image=make('img');
    image.width=200;
    image.height=300;
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    image.fetchPriority='low';
    image.onerror=()=>{art.textContent=title};
    const url='img/posters/'+encodeURIComponent(posters[slug]);
    if (artLoader && posters[slug]) {
      image.dataset.src=url;
      artLoader.observe(image);
    } else if (posters[slug]) image.src=url;
    if (posters[slug]) art.append(image);
    else art.textContent=title;
    const credits=make('span','fr-meta',year);
    if (+score) {
      const rating=make('span','fr-rating','★ '+score);
      rating.title=t('Оценка редакции из 5','Editorial rating out of 5');
      credits.append(rating);
    }
    review.append(art,credits,make('strong','',title));
    if (source) {
      const prefix=reason==='country' ? t('Та же страна, что у фильма «','Same country as “') :
        reason==='dir' ? t('От режиссёра фильма «','From the director of “') : t('Похоже на «','Like “');
      review.append(make('span','fr-reason',prefix+name(source)+t('»','”')));
    }
    if (date) review.append(make('span','fr-reason',dateLabel(date)));
    if (viewers) review.append(make('span','fr-reason','#'+(index+1)+t(' · Зрителей: ',' · Viewers: ')+viewers));
    const discuss=make('a','fr-discuss',t('Обсудить','Discuss'));
    discuss.href='profiles/?view=feed&film='+encodeURIComponent(filmId||filmKeys.get(slug)||slug);
    discuss.setAttribute('aria-label',discuss.textContent+' · '+title);
    item.append(review,discuss);
    if (diary) {
      const save=make('button','fr-save');
      save.type='button';
      save.dataset.slug=slug;
      save.dataset.name=title;
      mark(save,diary.get(slug,entries));
      save.onclick=()=>{
        const entry=diary.get(slug);
        if (entry.w) return;
        const result=diary.set(slug,{wl:entry.wl?0:1});
        feedback.textContent=!result ? t('Не удалось сохранить','Could not save') :
          title+' · '+(result.wl ? t('В списке','Saved') : t('Убрано из списка','Removed'));
      };
      item.append(save);
    }
    return item;
  }

  function pages() {
    back.disabled=list.scrollLeft<=1;
    next.disabled=list.scrollWidth-list.clientWidth-list.scrollLeft<=1;
  }
  function draw(reset=true) {
    night?.updateSave();
    const entries=diary?.all()||{};
    const left=reset ? 0 : list.scrollLeft;
    for(const [index,button] of Array.from(tabs.children).entries()) {
      button.textContent=t(modes[index][1],modes[index][2]);
      button.setAttribute('aria-pressed',String(mode===modes[index][0]));
    }
    context.replaceChildren();
    context.classList.remove('fr-invite');
    genres.hidden=mode!=='personal';
    const rows=contents(entries);
    const posts=mode==='friends' ? activity?.friends||[] : [];
    list.classList.toggle('fr-friends',mode==='friends');
    list.hidden=!rows.length && !posts.length;
    list.setAttribute('aria-busy',String(loading));
    back.parentElement.hidden=list.hidden;
    artLoader?.disconnect();
    list.replaceChildren(...(posts.length ? posts.map(friendPost) : rows.map((row,i)=>card(row,entries,i))));
    list.scrollLeft=left;
    for(const [index,button] of Array.from(genres.children).entries()) {
      button.textContent=t(moods[index][1],moods[index][2]);
      button.setAttribute('aria-pressed',String(mood===moods[index]));
    }
    back.setAttribute('aria-label',mode==='friends'?t('Предыдущие записи','Previous posts'):t('Предыдущие фильмы','Previous films'));
    next.setAttribute('aria-label',mode==='friends'?t('Следующие записи','Next posts'):t('Следующие фильмы','Next films'));
    pages();
  }
  function updateMarks() {
    night?.updateSave();
    const entries=diary?.all();
    for(const button of list.querySelectorAll('.fr-save')) mark(button,diary.get(button.dataset.slug,entries));
  }
  for(const genre of moods) {
    const button=make('button');
    button.type='button';
    button.disabled=genre[3].length>0 && !pool.some(row=>row[6].some(tag=>genre[3].includes(tag)));
    button.onclick=()=>{
      mood=genre;
      try { sessionStorage.setItem(key,mood[0]); } catch {}
      draw();
      button.scrollIntoView({block:'nearest',inline:'nearest'});
      feedback.textContent=button.textContent+' · '+list.querySelector('strong').textContent;
    };
    genres.append(button);
  }
  for(const button of [back,next]) button.onclick=()=>{
    const [first,second]=list.children;
    if (!second) return;
    const step=second.offsetLeft-first.offsetLeft;
    const count=Math.max(1,Math.floor((list.clientWidth+step-first.offsetWidth)/step));
    list.scrollBy({left:Number(button.dataset.frStep)*step*count,
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  list.addEventListener('scroll',pages,{passive:true});
  window.addEventListener('resize',pages);
  document.addEventListener('ha-diary',e=>{
    if (mode==='personal' && !e.detail) draw(false);
    else updateMarks();
  });
  document.addEventListener('ha-account-data',()=>draw(false));
  function refresh() {
    if (mode==='friends' || mode==='weekly') select(mode);
    else draw(false);
  }
  document.addEventListener('ha-account-session',refresh);
  window.addEventListener('pageshow',e=>{ if(e.persisted) refresh(); });
  window.addEventListener('storage',e=>{
    if(e.key===sessionKey || !e.key) refresh();
    else if(e.key===diary?.storageKey('ha-diary-v1')) draw(false);
  });
  new MutationObserver(()=>{night?.render();draw(false)}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  if (genres.children[moods.indexOf(mood)].disabled) mood=moods[0];
  draw();
  const active=genres.querySelector('[aria-pressed=true]');
  if (active) genres.scrollLeft=active.offsetLeft-genres.offsetLeft-16;
}

// The daily feed, compact review summaries and posters are already on the homepage.
// Rotate through distinct unwatched films without sending diary data to a server.
function mountNightPick(host,pool,diary,t,posters) {
  if (!host) return;
  const titles=new Map((window.HA_MORE||[]).map(r=>[r.id,r.s]));
  const candidates=pool.filter(([id,,,,,rating])=>{
    const summary=titles.get(id);
    return +rating>=4 && summary?.ru && summary.en;
  });
  // The reel starts at the front of the same daily shuffle.
  const sequence=(candidates.length ? candidates : pool).slice().reverse();
  const next=host.querySelector('.np-next');
  const body=host.querySelector('.np-body');
  const save=host.querySelector('.np-save');
  const read=host.querySelector('.np-read');
  const status=host.querySelector('[role=status]');
  let index=-1;

  function choose() {
    const entries=diary?.all();
    const available=sequence.filter(row=>!diary?.get(row[0],entries).w);
    const choices=available.length ? available : sequence;
    const current=choices.indexOf(sequence[index]);
    index=sequence.indexOf(choices[(current+1)%choices.length]);
    next.hidden=choices.length===1;
    render();
  }

  function updateSave() {
    save.hidden=!diary;
    if (!diary) return;
    const entry=diary.get(sequence[index][0]);
    save.disabled=!!entry.w;
    save.setAttribute('aria-pressed',String(!!entry.wl));
    save.textContent=entry.w ? t('Просмотрен','Watched') :
      entry.wl ? t('✓ В списке','✓ Saved') : t('＋ В список','＋ Watchlist');
  }

  function render() {
    const [slug,en,ru,year,dir,score,,,,dirRu]=sequence[index];
    const title=t(ru||en,en);
    const copy=titles.get(slug);
    status.textContent='';
    const path='reviews/'+encodeURIComponent(slug)+'.html';
    const cover=make('a','np-cover');
    cover.href=read.href=path;
    cover.setAttribute('aria-label',title);
    const image=make('img');
    image.width=200;
    image.height=300;
    image.alt='';
    image.onerror=()=>{cover.textContent=title};
    image.src='img/posters/'+encodeURIComponent(posters[slug]);
    cover.append(image);
    const info=make('div','np-info');
    const meta=make('div','np-meta',year);
    if (+score) meta.append(make('span','','★ '+score+' / 5'));
    const heading=make('a','np-name',title);
    heading.href=path;
    info.append(meta,heading,make('div','np-director',t(dirRu||dir,dir)));
    if (copy?.ru && copy.en) info.append(make('div','np-summary',t(copy.ru,copy.en)));
    body.replaceChildren(cover,info);
    host.querySelector('.np-actions').hidden=false;
    updateSave();
  }

  save.onclick=()=>{
    const slug=sequence[index][0];
    const entry=diary.get(slug);
    if (entry.w) return;
    const result=diary.set(slug,{wl:entry.wl?0:1});
    status.textContent=!result ? t('Не удалось сохранить','Could not save') :
      result.wl ? t('Добавлено в список','Saved to watchlist') : t('Убрано из списка','Removed from watchlist');
    updateSave();
  };
  next.onclick=choose;
  choose();
  return {render,updateSave};
}
