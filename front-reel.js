// The daily index uses review slugs. Discussion links use catalogue keys.
const filmKeys = new Map([
  ['suicide-club','suicideclub'],['one-cut-of-the-dead','onecut'],
  ['evil-dead-trap','eviltrap'],['retribution','retribution06'],
  ['thelodge','n2lodge19'],['themedium','n2medium21'],
]);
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
  const pool=films.filter(row=>posters[row[0]] && Array.isArray(row[6]));
  if (!pool.length) { host.classList.add('fr-unavailable'); return; }
  let seed=day;
  for(let i=pool.length-1;i>0;i--) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [pool[i],pool[j]]=[pool[j],pool[i]];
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

  function card(row,entries) {
    const [slug,,,year,,score]=row;
    const title=name(row);
    const item=make('div','fr-film');
    const review=make('a','fr-review');
    review.href='reviews/'+encodeURIComponent(slug)+'.html';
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
    if (artLoader) {
      image.dataset.src=url;
      artLoader.observe(image);
    } else image.src=url;
    art.append(image);
    const credits=make('span','fr-meta',year);
    if (+score) {
      const rating=make('span','fr-rating','★ '+score);
      rating.title=t('Оценка редакции из 5','Editorial rating out of 5');
      credits.append(rating);
    }
    review.append(art,credits,make('strong','',title));
    const discuss=make('a','fr-discuss',t('Обсудить','Discuss'));
    discuss.href='profiles/?view=feed&film='+encodeURIComponent(filmKeys.get(slug)||slug);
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
    const entries=diary?.all()||{};
    const chosen=pool.filter(row=>!mood[3].length || row[6].some(tag=>mood[3].includes(tag)));
    // A returning viewer gets fresh films first. Keep a full shelf for completists.
    const unseen=[],seen=[];
    for(const row of chosen) (diary?.get(row[0],entries).w ? seen : unseen).push(row);
    const left=reset ? 0 : list.scrollLeft;
    const rows=unseen.concat(seen).slice(0,12);
    artLoader?.disconnect();
    list.replaceChildren(...rows.map(row=>card(row,entries)));
    list.scrollLeft=left;
    for(const [index,button] of Array.from(genres.children).entries()) {
      button.textContent=t(moods[index][1],moods[index][2]);
      button.setAttribute('aria-pressed',String(mood===moods[index]));
    }
    back.setAttribute('aria-label',t('Предыдущие фильмы','Previous films'));
    next.setAttribute('aria-label',t('Следующие фильмы','Next films'));
    pages();
  }
  function updateMarks() {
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
  document.addEventListener('ha-diary',updateMarks);
  document.addEventListener('ha-account-data',()=>draw(false));
  window.addEventListener('pageshow',updateMarks);
  window.addEventListener('storage',updateMarks);
  new MutationObserver(()=>draw(false)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  if (genres.children[moods.indexOf(mood)].disabled) mood=moods[0];
  draw();
  const active=genres.querySelector('[aria-pressed=true]');
  if (active) genres.scrollLeft=active.offsetLeft-genres.offsetLeft-16;
}
