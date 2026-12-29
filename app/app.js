/* Horror Aesthetic app shell: Home / Films / Diary / Lists / Me. Data: ../data/daily.json, ../feed-reviews.xml, local diary. */
(function(){
 var root=document.documentElement,$=function(s){return document.querySelector(s)},A=$("#app"),D=window.HA_DIARY;
 var NIGHT=null,shownDay="",GR={},PO={},FD=null,COLS=null,FILMS=[],BY=Object.create(null),recent=[],shown=60,filt={g:"",q:"",dec:"",set:"",sort:"rating"};
 var clearRelatedShelf=null,clearViewerReviews=null;
 var previousEntry=null,entryNumber=0,entryPrefix=Date.now()+"-",positions=new Map();
 if("scrollRestoration" in history)history.scrollRestoration="manual";
 var finderPromise=null,findReviews=null,reviewIndex=null,searchState={query:"",genre:"",gore:""},catalogueState={};
 var catalogueEntries=new Map();
 function registerOffline(){
  if("serviceWorker"in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("/horror-aesthetic/sw.js").catch(function(){});
 }
 function lang(){return root.dataset.l==="ru"?"ru":"en"}
 function T(ru,en){return lang()==="ru"?ru:en}
 function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
 var HUES=[350,0,12,168,190,262,284,30,320];
 function hue(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return HUES[h%HUES.length]}
 function name(f){return lang()==="ru"&&f[2]?f[2]:f[1]}
 function filmTitle(f){return name(f).replace(/\s*\(\d{4}\)\s*$/,"")}
 function pageTitle(title){return '<h1 class="page-title">'+esc(title)+'</h1>'}
 function posterPath(slug){return PO[slug]?"../img/posters/"+encodeURI(PO[slug]):""}
 function posterImage(path,lazy){return '<img src="'+esc(path)+'" alt="" decoding="async"'+(lazy?' loading="lazy"':'')+'>'}
 function filmInfo(id,entry){
  if(BY[id])return BY[id];
  var f=D.film(id);
  if(f)return [id,f.en,f.ru,f.year||"",f.director,""];
  if(entry?.title)return [id,entry.title,entry.title,entry.year||"","",""];
 }
 function savedFilms(data){
  return Object.keys(data).map(id=>filmInfo(id,data[id])).filter(Boolean);
 }
 function card(f,entries){
  var slug=f[0],e=D.get(slug,entries),po=posterPath(slug),title=esc(filmTitle(f)),icons=window.HA_ICONS,marks="";
  function mark(icon,label){return '<span role="img" aria-label="'+esc(label)+'">'+icons[icon]+'</span>'}
  if(e.w)marks+=mark("eye",T("Просмотрено","Watched"));
  if(e.l)marks+=mark("heart",T("Нравится","Liked"));
  if(D.status(e)==="want")marks+=mark("clock",T("Хочу","Watchlist"));
  return '<a class="pc" data-world-film="'+esc(slug)+'" href="#film/'+esc(slug)+'"><span class="pc-cover'+(po?' has':'')+'" style="--h:'+hue(slug)+'">'+
   (po?posterImage(po,true):'<span class="pc-fallback" aria-hidden="true">'+title+'</span>')+
   (f[5]?'<span class="pr">★ '+esc(f[5])+'</span>':'')+
   (marks?'<span class="pm">'+marks+'</span>':'')+
   '</span><span class="pt">'+title+'</span><span class="py">'+esc(f[3])+'</span></a>';
 }
 function cards(list){var entries=D.all();return list.map(function(f){return card(f,entries)}).join("")}
 var COLL=[
  ["haunted-houses","家","Проклятые дома","Haunted houses"],
  ["cursed-objects","呪","Проклятые вещи","Cursed objects"],
  ["forests-wilderness","森","Леса и глушь","Forests and wilderness"],
  ["ghost-children","子","Дети и призраки","Children and ghosts"],
  ["screens-and-tapes","画","Экраны и плёнки","Screens and tapes"],
  ["folk-horror","村","Фолк-хоррор","Folk horror"],
  ["water","水","Вода и глубина","Water and depth"],
  ["mirrors-and-doubles","鏡","Зеркала и двойники","Mirrors and doubles"],
  ["possession","憑","Одержимость","Possession"],
  ["j-horror","日本","Японский хоррор","J-Horror and Japan"]
 ].map(function([id,glyph,ru,en]){return {id,glyph,ru,en,cover:"cov/"+id+".webp"}});
 function pickTonight(){
  var day=Date.parse(D.today()+"T00:00:00Z")/864e5;
  return BY[NIGHT?.tonight()]||FILMS[(Math.imul(day,2654435761)>>>0)%FILMS.length];
 }

 function hist(){try{var value=JSON.parse(localStorage.getItem("ha-hist"));return Array.isArray(value)?value:[]}catch(e){return[]}}
 function pushHist(sl){try{var h=hist().filter(function(x){return x!==sl});h.unshift(sl);localStorage.setItem("ha-hist",JSON.stringify(h.slice(0,24)))}catch(e){}}
 async function request(url,format="json",timeout=12000){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
  try{
   const response=await fetch(url,{signal:ctrl.signal});
   if(!response.ok)throw new Error("HTTP "+response.status);
   return await response[format]();
  }finally{clearTimeout(timer)}
 }
 function loadFD(){
  if(!FD)FD=request("../data/films.json").catch(error=>{FD=null;throw error});
  return FD;
 }
 function loadCols(){
  if(!COLS)COLS=request("../data/collections.json").catch(error=>{COLS=null;throw error});
  return COLS;
 }
 function loadFinder(){
  if(!finderPromise){
   finderPromise=Promise.all([import("../film-finder.js?v=1"),import("../similar-films.js?v=4"),loadCols().catch(function(){return {}})])
    .then(function(parts){
     reviewIndex=parts[1].createFilmIndex(FILMS,parts[2],PO,GR);
     findReviews=parts[0].createFinder(reviewIndex);
     return parts[0];
    }).catch(function(error){finderPromise=null;throw error});
  }
  return finderPromise;
 }
 function searchEntry(){
  return '<a class="app-search-entry" href="#search"><span class="hf-loupe" aria-hidden="true"></span>'+
   '<span>'+T("Поиск фильмов","Search films")+'</span><span class="app-arrow" aria-hidden="true"></span></a>';
 }
 function fillSearch(){
  var host=$("#app-finder");
  loadFinder().then(function(module){
   if(!host.isConnected)return;
   var input=module.mountFilmFinder(host,{
    find:findReviews,language:lang(),state:searchState,linkFor:function(film){return "#film/"+encodeURIComponent(film.id)},
    secondary:function(film){
     if(D.status(D.get(film.id))==="seen"){
      var badge=document.createElement("span");badge.className="hf-seen";badge.textContent=T("Просмотрено","Watched");return badge;
     }
     var button=document.createElement("button");button.type="button";button.className="hf-secondary";
     function paint(){
      var state=D.status(D.get(film.id)),saved=state==="want";
      button.disabled=state==="seen";
      button.textContent=button.disabled?T("Просмотрено","Watched"):saved?T("В списке","Watchlisted"):T("Хочу","Watchlist");
      button.setAttribute("aria-label",button.textContent+" · "+(lang()==="ru"?film.ru:film.en));
      button.setAttribute("aria-pressed",String(saved));
     }
     button.addEventListener("click",function(){
      var state=D.status(D.get(film.id));
      if(state!=="seen")D.set(film.id,{wl:state==="want"?0:1});
      paint();
     });
     paint();
     return button;
    }
   });
   input.focus({preventScroll:true});
  }).catch(function(){
   if(!host.isConnected)return;
   host.innerHTML='<p class="hf-count" role="status">'+T("Не удалось загрузить поиск.","Could not load search.")+
    '</p><button class="hf-more" type="button">'+T("Повторить","Try again")+'</button>';
   host.querySelector("button").addEventListener("click",fillSearch,{once:true});
  });
 }
 function fillUserLists(view){
  var host=$("#app-user-lists");
  Promise.all([loadFinder(),import("../film-lists.js?v=2")]).then(function(parts){
   if(host.isConnected)return parts[1].mountLists(host,{index:reviewIndex,diary:D,language:lang(),app:true,view:view});
  }).catch(function(){
   if(!host.isConnected)return;
   host.innerHTML='<p class="fl-status" role="status">'+T("Не удалось открыть списки.","Could not load lists.")+
    '</p><button class="fl-action" type="button">'+T("Повторить","Try again")+'</button>';
   host.querySelector("button").addEventListener("click",function(){fillUserLists(view)},{once:true});
  });
 }
 function stars(r){
  var out="";
  for(var i=1;i<=5;i++){
   out+='<button type="button" class="s'+(r>=i*2?" f":r===i*2-1?" h":"")+'" data-n="'+i+'" aria-label="'+esc(T("Поставить ","Rate ")+i+" / 5")+'" aria-pressed="'+(r===i*2)+'"><span aria-hidden="true">★<i>★</i></span></button>';
  }
  return out;
 }
 function actHTML(sl){var e=D.get(sl),I=window.HA_ICONS;return '<div class="fa"><button type="button" data-fa="w" aria-pressed="'+!!e.w+'">'+I.eye+'<span>'+(e.w?T("Просмотрено","Watched"):T("Смотрел","Watched"))+'</span></button><button type="button" data-fa="l" aria-pressed="'+!!e.l+'">'+I.heart+'<span>'+T("Нравится","Like")+'</span></button><button type="button" data-fa="wl" aria-pressed="'+(D.status(e)==="want")+'">'+I.clock+'<span>'+T("Хочу","Watchlist")+'</span></button></div><div class="fr" role="group" aria-label="'+T("Ваша оценка","Your rating")+'" data-sl="'+esc(sl)+'">'+stars(e.r||0)+'</div>'}

 var MOODS=[["classic","Классика до 1980","Classics before 1980"],["new","С 2015 года","2015 and later"],["top","Лучшее (4.5+)","Top rated (4.5+)"],["j-horror","Японский хоррор","Japanese horror"],["haunted-houses","Дома с призраками","Haunted houses"],["folk-horror","Фолк-хоррор","Folk horror"],["ghost-children","Дети и призраки","Ghost children"],["wl","Из «Хочу»","From my watchlist"]];
 function pick(key){
  var version=routeVersion;
  var d=D.all(),seen=function(f){return d[f[0]]&&d[f[0]].w};
  function go(pool){var u=pool.filter(function(f){return !seen(f)});if(!u.length)u=pool;if(!u.length){location.replace("#home");alert(T("Тут пока пусто","Nothing here yet"));return}var r=u[Math.floor(Math.random()*u.length)];location.replace("#film/"+r[0])}
  var mood=NIGHT?.moodIds(key);
  if(mood)go(mood.map(function(id){return BY[id]}).filter(Boolean));
  else if(key==="classic")go(FILMS.filter(function(f){return +f[3]<1980}));
  else if(key==="new")go(FILMS.filter(function(f){return +f[3]>=2015}));
  else if(key==="top")go(FILMS.filter(function(f){return +f[5]>=4.5}));
  else if(key==="wl")go(savedFilms(d).filter(function(f){return D.status(d[f[0]])==="want"}));
  else loadCols().then(function(J){
   if(version===routeVersion)go((J[key]||[]).map(function(x){return BY[x]}).filter(Boolean));
  }).catch(function(){if(version===routeVersion)location.replace("#home")});
 }

 function loadYokai(){
  if(!document.getElementById("yk-css")){var l=document.createElement("link");l.id="yk-css";l.rel="stylesheet";l.href="../yokai.css?v=4";document.head.appendChild(l)}
  function add(src,cb){var e=document.createElement("script");e.src=src;e.onload=cb;document.head.appendChild(e)}
  function run(){add("../yokai.js?v=12")}
  if(window.YK_HD)run();else add("../yokai-hd.js?v=12",run)}

 function offStatus(){
  try{
   var record=JSON.parse(localStorage.getItem("ha-offline-bundle-v2")||"null");
   if(record?.date)return record.failed?T("Осталось скачать: ","Remaining: ")+record.failed:T("Скачано: ","Downloaded: ")+record.date;
   var old=localStorage.getItem("ha-off");
   if(old)return T("Каталог скачан. Обнови пакет для крипипаст и коллекции.","Catalogue downloaded. Refresh for stories and the collection.");
  }catch(e){}
  return T("Скачай каталог, постеры, рецензии и крипипасты.","Download the catalogue, posters, reviews and stories.");
 }
 async function downloadOffline(btn){
  var status=$("#offs");
  if(!window.caches){status.textContent=T("Офлайн недоступен в этом браузере.","Offline is unavailable in this browser.");return}
  var urls=["./","../folklore/","../data/daily.json","../data/films.json","../data/collections.json","../data/posters.json","../data/gore.json",
   "night-data/rituals.json?v=1","night-data/stories.json?v=1","night-data/yokai.webp?v=1","night-data/challenge.webp?v=1",
   "../assistant.css?v=7","../assistant.js?v=7","../guide-yokai.js?v=1",
   "../new-year.css?v=5","../new-year.js?v=6","../winter-lights.js?v=4","../express/platform.webp","../express/carriage.webp",
   "../home-picks.js?v=1","../express/","../express/express.js?v=1","../express/program.js?v=1","../express/express.css?v=1","../site-navigation.css?v=1","../site-navigation.js?v=6",
   "../yokai.js?v=12","../yokai-hd.js?v=12","../yokai.css?v=4",
   "../related-films.js?v=1","../related-films.css?v=1","../similar-films.js?v=3","../similar/ai-picker.js?v=3",
   "../film-finder.js?v=1","../film-library.js?v=2","../similar-films.js?v=4","../film-finder.css?v=1",
   "../film-library.js?v=4","../film-library.js?v=9","../data/catalogue.json","../catalogue/catalogue.js?v=17","../catalogue/catalogue.css?v=6","../img/mag/tv-ghost.webp",
   "../catalogue/ai-picks.js?v=3","../similar/ai-picker.js?v=4","../similar/ai-picker.js?v=5",
   "../viewing-data.js?v=1","../viewing-guide.js?v=2","../viewing-guide.css?v=1","../data/viewing-guides.json","../similar-films.js?v=5",
   "../img/ha-film-database-hero.webp","../journeys.css?v=1","../share-links.js?v=1",
   "../film-lists.js?v=2","../film-list-store.js?v=2","../film-lists.css?v=1",
   "../data/curated-collections.json","../data/world-horror-filters.json",
   "../collections/winter.css?v=1","../collections/winter.js?v=2","../collections/world-horror.css?v=2","../collections/world-horror-filter.js?v=1",
   ...COLL.map(function(c){return c.cover}),...(NIGHT?.storyAssets||[])];
  FILMS.forEach(function(f){urls.push("../reviews/"+f[0]+".html")});
  Object.values(PO).forEach(function(path){urls.push("../img/posters/"+encodeURI(path))});
  urls=[...new Set(urls.map(function(url){return new URL(url,location.href).href}))];
  var next=0,done=0,failed=0;
  btn.disabled=true;
  try{
   var cache=await caches.open("ha-offline");
   async function saveNext(){
    while(next<urls.length){
     var url=urls[next++];
     try{if(!await cache.match(url))await cache.add(url)}catch(e){failed++}
     status.textContent=T("Скачано ","Saved ")+(++done)+" / "+urls.length;
    }
   }
   await Promise.all(Array.from({length:6},saveNext));
   var date=new Date().toLocaleDateString(lang()==="ru"?"ru-RU":"en-GB");
   localStorage.setItem("ha-offline-bundle-v2",JSON.stringify({date:date,failed:failed}));
   status.textContent=offStatus();
  }catch(e){status.textContent=T("Не удалось скачать. Попробуй ещё раз.","Download failed. Try again.")}
  finally{btn.disabled=false}
 }
 /* ---------- views ---------- */
 function appLink(href,ru,en,icon){
  return '<a class="app-route-card" href="'+href+'">'+window.HA_ICONS[icon]+'<span>'+T(ru,en)+'</span><span class="app-arrow" aria-hidden="true"></span></a>';
 }
 function vHome(){
  var f=pickTonight(),d=D.all(),wl=savedFilms(d).filter(function(x){return D.status(d[x[0]])==="want"}),top=FILMS.filter(function(x){return +x[5]>=4.5}).sort(function(a,b){return b[5]-a[5]||a[3]-b[3]}).slice(0,14);
  var rec=recent.map(function(s){return BY[s]}).filter(Boolean).slice(0,14);
  var winter=COLL.find(c=>c.id==="winter-midnight");
  return '<ha-winter-scene data-count="'+(winter?.films?.length||0)+'"></ha-winter-scene><ha-guide-card></ha-guide-card>'+searchEntry()+'<nav class="ha-start-links" aria-label="'+T("Что посмотреть","What to watch")+'">'+
   appLink('#tonight','Подбери на вечер','Pick for tonight','eye')+
   appLink('#films','Мировой каталог','World catalogue','film')+
   appLink('#lists/watchlist','Хочу посмотреть','Watchlist','list')+'</nav><section class="hero"><div class="hero-content"><span class="hero-tag">EXTREME J-HORROR</span>'+
   '<div class="hero-copy"><p class="eyebrow">'+T("Фильм ночи","Film of the night")+'</p><h1>'+esc(filmTitle(f))+'</h1>'+
   '<p class="hero-meta">'+esc(f[3])+(f[4]?" · "+esc(f[4]):"")+(f[5]?" · ★ "+esc(f[5]):"")+'</p></div>'+
   '<div class="hero-actions"><a class="go primary" href="#film/'+esc(f[0])+'">'+T("Открыть фильм","Open film")+' <span class="app-arrow" aria-hidden="true"></span></a><a class="go" href="#random">'+T("Случайный","Random")+' <span aria-hidden="true">↻</span></a></div></div></section>'+
  '<h2 class="sh">'+T("Что посмотреть","What to watch")+'</h2><div class="app-route-grid">'+
    appLink('#lists','Подборки','Collections','list')+
    appLink('../night-prints-32/?from=app','36 новых рецензий','36 new reviews','book')+
    appLink('../similar/?mode=ai&from=app','ИИ-подбор','AI picks','film')+
    appLink('../double-feature/?programme=today&from=app','Сеанс дня','Today’s double feature','film')+
    appLink('../blind/?from=app','Слепой сеанс','Blind screening','eye')+
    appLink('../connections/?from=app','Карта связей','Film connections','book')+'</div>'+
  (NIGHT?NIGHT.dailyCard():"")+
  '<h2 class="sh">'+T("По настроению","By mood")+'</h2>'+(NIGHT?NIGHT.moods():"")+
  '<div class="chips moods">'+MOODS.map(function(m){return '<a href="#pick/'+m[0]+'">'+esc(T(m[1],m[2]))+'</a>'}).join("")+'</div>'+
  (NIGHT?'<a class="night-card night-challenge-link" href="#challenge"><img src="night-data/challenge.webp?v=1" width="52" height="52" alt=""><b>'+T("31 день хоррора","31 Days of Horror")+'</b><span class="app-arrow" aria-hidden="true"></span></a>':"")+
  (rec.length?'<h2 class="sh">'+T("Новые рецензии","New reviews")+'<a href="#films/reviews">'+T("все","all")+'</a></h2><div class="row">'+cards(rec)+'</div>':'')+
  (wl.length?'<h2 class="sh">'+T("Хочу посмотреть","Your watchlist")+'<a href="#lists/watchlist">'+T("все","all")+'</a></h2><div class="row">'+cards(wl.slice(0,14))+'</div>':'')+
  (function(){var h=hist().map(function(x){return filmInfo(x,d[x])}).filter(Boolean);return h.length?'<h2 class="sh">'+T("Недавно открывали","Recently opened")+'</h2><div class="row">'+cards(h.slice(0,14))+'</div>':''})()+
  '<h2 class="sh">'+T("Лучшее в архиве","Top rated")+'</h2><div class="row">'+cards(top)+'</div>'+
  '<h2 class="sh">'+T("Мир хоррора","Horror culture")+'</h2><div class="app-route-grid">'+
    appLink(NIGHT?'#stories':'../creepypasta/?from=app','Крипипасты','Creepypastas','book')+
    appLink('../magazine/?from=app','Журнал','Magazine','book')+
    appLink('#yokai','Ёкаи','Yōkai','eye')+'</div>'}
 function filtered(){
  var d=D.all(),q=filt.q.trim().toLowerCase();
  var source=q&&findReviews?findReviews({query:q}).map(function(f){return BY[f.id]}):FILMS;
  var L=source.filter(function(f){
   if(q&&!findReviews&&(f[1]+" "+f[2]+" "+f[3]+" "+f[4]+" "+(f[9]||"")).toLowerCase().indexOf(q)<0)return false;
   if(filt.dec){var y=+f[3];if(!(y>=+filt.dec&&y<+filt.dec+10))return false}
   var gv=GR[f[0]];if(filt.g==='low'&&!(gv<=2))return false;if(filt.g==='high'&&!(gv>=4))return false;
   var e=d[f[0]]||{};if(filt.set==="unseen"&&e.w)return false;if(filt.set==="seen"&&!e.w)return false;if(filt.set==="liked"&&!e.l)return false;if(filt.set==="wl"&&D.status(e)!=="want")return false;return true});
  L.sort(function(a,b){return filt.sort==="year"?a[3]-b[3]:filt.sort==="az"?a[1].localeCompare(b[1]):(b[5]-a[5])||(a[3]-b[3])});return L}
 function vFilms(){
  var decs=[["","Все годы","Any year"]].concat(["1950","1960","1970","1980","1990","2000","2010","2020"].map(function(x){return [x,x+"-е",x+"s"]}));
  var sets=[["","Все","All"],["unseen","Не смотрел","Unseen"],["seen","Смотрел","Seen"],["liked","Нравится","Liked"],["wl","Хочу","Watchlist"]];
  var srt=[["rating","По оценке","By rating"],["year","По году","By year"],["az","По названию","By title"]];
  var gore=[["","Любая","Any"],["low","Без жести","Low gore"],["high","Жёстко","Extreme"]];
  function select(key,label,options){
   return '<label>'+esc(label)+'<select data-filter="'+key+'">'+options.map(function(o){
    return '<option value="'+o[0]+'"'+(filt[key]===o[0]?' selected':'')+'>'+esc(T(o[1],o[2]))+'</option>';
   }).join("")+'</select></label>';
  }
  var activeFilters=filt.dec||filt.g||filt.sort!=="rating";
  var searchHint=T("Название, год или режиссёр","Title, year or director");
  return pageTitle(T("Архив рецензий","Review archive"))+
   appLink('#films','Весь мировой каталог','Full world catalogue','film')+'<div class="archive-controls"><label class="search-field">'+
   '<input class="search" id="q" type="search" aria-label="'+searchHint+'" placeholder="'+searchHint+'" value="'+esc(filt.q)+'"></label>'+
   '<a class="app-finder-link" href="#search">'+T("Поиск по поджанру и жести","Search by subgenre and gore")+'</a>'+
   '<div class="chips film-sets">'+sets.map(function(s){return '<button type="button" data-set="'+s[0]+'" aria-pressed="'+(filt.set===s[0])+'">'+T(s[1],s[2])+'</button>'}).join("")+'</div>'+
   '<details class="film-filters"'+(activeFilters?' open':'')+'><summary>'+T("Фильтры и сортировка","Filters and sorting")+'</summary>'+
   '<div class="filter-fields">'+select("dec",T("Десятилетие","Decade"),decs)+select("g",T("Жестокость","Gore"),gore)+
   select("sort",T("Сортировка","Sort"),srt)+'</div></details></div>'+
   '<p id="film-count" class="film-count"></p><div id="fg"></div>';
 }
 function fillFilms(){
  var g=$("#fg");if(!g)return;
  var L=filtered();
  $("#film-count").textContent=T("Найдено: ","Results: ")+L.length;
  g.innerHTML=L.length?'<div class="grid">'+cards(L.slice(0,shown))+'</div>'+(L.length>shown?'<button class="more" type="button" id="more">'+T("Показать ещё","Show more")+" ("+(L.length-shown)+')</button>':''):'<div class="empty">'+T("Ничего не найдено","Nothing found")+'</div>';
 }
 function vDiary(){
  var d=D.all(),rows=savedFilms(d).filter(function(f){return d[f[0]].w}).sort(function(a,b){return String(d[b[0]].w).localeCompare(String(d[a[0]].w))||(d[b[0]].t||0)-(d[a[0]].t||0)});
  var out=pageTitle(T("Дневник","Diary"));
  if(!rows.length)return out+'<div class="empty diary-empty">'+window.HA_ICONS.book+
   '<h2>'+T("Дневник пока пуст","Your diary is empty")+'</h2><p>'+T("Откройте фильм и нажмите «Смотрел» или поставьте оценку.","Open a film and tap Watched or give it a rating.")+'</p>'+
   '<a class="go primary" href="#films">'+T("К фильмам","Browse films")+' <span class="app-arrow" aria-hidden="true"></span></a></div>';
  var mon="",MN={ru:["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"],en:["January","February","March","April","May","June","July","August","September","October","November","December"]};
  rows.forEach(function(f){
   var slug=f[0],e=d[slug],po=posterPath(slug),ds=typeof e.w==="string"?e.w:"",m=ds.slice(0,7)||"undated";
   if(m!==mon){mon=m;out+='<h2 class="mon">'+(ds?(MN[lang()][+ds.slice(5,7)-1]||"")+" "+esc(ds.slice(0,4)):T("Без даты","Undated"))+'</h2>'}
   out+='<a class="entry" href="#film/'+esc(slug)+'"><span class="entry-cover" style="--h:'+hue(slug)+'">'+(po?posterImage(po,true):"")+'</span>'+
    '<div><b>'+esc(filmTitle(f))+'</b><small>'+esc(f[3])+' <span class="st">'+D.stars(e.r)+'</span> '+(e.l?"♥":"")+'</small></div>'+
    (ds?'<time>'+esc(ds.slice(8,10))+"."+esc(ds.slice(5,7))+'</time>':'')+'</a>';
  });
  return out;
 }
 function vLists(view){
  var d=D.all(),wl=savedFilms(d).filter(function(f){return D.status(d[f[0]])==="want"}),lk=savedFilms(d).filter(function(f){return d[f[0]].l});
  var section=view==="watchlist"||view==="liked"?view:"collections";
  var sections=[
    ["collections","#lists","Подборки","Collections",COLL.length],
    ["watchlist","#lists/watchlist","Хочу посмотреть","Watchlist",wl.length],
    ["liked","#lists/liked","Нравится","Liked",lk.length],
    ["mine","#my-lists","Мои списки","My lists"]
  ];
  var links='<nav class="app-list-nav" aria-label="'+T("Разделы списков","List sections")+'">'+sections.map(function(item){
   return '<a href="'+item[1]+'"'+(section===item[0]?' aria-current="page"':'')+'><span>'+T(item[2],item[3])+'</span>'+
    (item.length>4?'<small>'+item[4]+'</small>':'')+'</a>';
  }).join("")+'</nav>';
  var content;
  if(section==="collections"){
   content='<h2 class="sh">'+T("Подборки","Collections")+'</h2><div class="lst collections">'+COLL.map(function(c){return '<a class="cv" style="--cv:url('+esc(c.cover)+')" href="#collection/'+c.id+'"><span aria-hidden="true">'+c.glyph+'</span><b>'+esc(T(c.ru,c.en))+'</b></a>'}).join("")+'</div>';
  }else{
   var watch=section==="watchlist",films=watch?wl:lk;
   content='<h2 class="sh">'+(watch?T("Хочу посмотреть","Watchlist"):T("Нравится","Liked"))+
    (watch&&wl.length>1?'<a href="#pick/wl">'+T("Выбрать за меня ↻","Pick for me ↻")+'</a>':'')+'</h2>'+
    (films.length?'<div class="grid">'+cards(films)+'</div>':'<div class="empty">'+
      (watch?T("Нажмите «Хочу» на странице фильма.","Tap Watchlist on a film page."):T("Нажмите ♥ на странице фильма.","Tap ♥ on a film page."))+
      '<p><a class="go" href="#films">'+T("К фильмам","Browse films")+' <span class="app-arrow" aria-hidden="true"></span></a></p></div>');
  }
  return pageTitle(T("Списки","Lists"))+links+content;
 }
 function apkCard(){
  var apkUrl="https://github.com/horroraesthetic/horror-aesthetic/releases/download/app-latest/horror-aesthetic.apk";
  var nativeApp=/HorrorAestheticApp/.test(navigator.userAgent);
  var icon='<img src="../img/brand/android-launcher.webp" width="56" height="56" alt="">';
  var label=nativeApp?'Android':T("Скачать APK","Download APK")+'<span aria-hidden="true">↓</span>';
  var identity=icon+'<span class="apk-card__copy"><strong>HORROR AESTHETIC</strong><span class="apk-card__action">'+label+'</span></span>';
  return '<aside class="apk-card">'+
   (nativeApp?'<span class="apk-card__identity">'+identity+'</span>':'<a class="apk-card__identity" href="'+apkUrl+'" data-apk-download>'+identity+'</a>')+
   '<button class="apk-card__share" type="button" data-ha-share="../#download-app" data-share-title="HORROR AESTHETIC">'+T("Поделиться приложением","Share the app")+'</button></aside>';
 }
 function vMe(){
  var d=D.all(),seen=savedFilms(d).filter(function(f){return d[f[0]].w}),n=seen.length,rated=seen.filter(function(f){return d[f[0]].r}),avg=rated.length?rated.reduce(function(s,f){return s+d[f[0]].r},0)/rated.length/2:0;
  var likes=savedFilms(d).filter(function(f){return d[f[0]].l}).length,wl=savedFilms(d).filter(function(f){return D.status(d[f[0]])==="want"}).length;
  var L=[[0,"Новичок","Newcomer"],[5,"Ночной зритель","Night viewer"],[15,"Охотник за страхом","Fear hunter"],[40,"Хранитель кассет","Tape keeper"],[100,"Хранитель архива","Archive keeper"]],lv=0;L.forEach(function(x,i){if(n>=x[0])lv=i});
  var next=L[lv+1],pct=next?Math.min(100,Math.round((n-L[lv][0])/(next[0]-L[lv][0])*100)):100;
  var hist=[0,0,0,0,0,0,0,0,0,0];rated.forEach(function(f){hist[d[f[0]].r-1]++});var mx=Math.max.apply(null,hist)||1;
  var dir={},dec={};seen.forEach(function(f){if(f[4])dir[f[4]]=(dir[f[4]]||0)+1;var k=Math.floor(f[3]/10)*10+"s";dec[k]=(dec[k]||0)+1});
  function top(o){var k=Object.keys(o).sort(function(a,b){return o[b]-o[a]})[0];return k?k:"—"}
  function profileLink(href,ru,en){return '<a class="profile-link" href="'+href+'"><span>'+T(ru,en)+'</span><span class="app-arrow" aria-hidden="true"></span></a>'}
  return pageTitle(T("Профиль","Profile"))+
  '<div class="app-profile-entry"><a id="app-verified-profile" class="profile-link" href="../account/?from=app" hidden><strong></strong><span class="ha-verified-badge" role="img"></span></a>'+
  profileLink('../account/?from=app','Мой профиль','My profile')+'</div>'+
  '<h2 class="sh">'+T("Сообщество","Community")+'</h2><div class="app-route-grid">'+
    appLink('../profiles/?view=feed&from=app','Лента зрителей','Community feed','list')+
    appLink('../profiles/?view=feed&scope=mine&from=app','Мои записи','My posts','book')+
    appLink('../profiles/?view=clubs&from=app','Киноклубы','Film clubs','film')+
    appLink('../express/?from=app','Полуночный экспресс','Midnight Express','film')+
    appLink('../vote/?from=app','Что смотрим?','Movie vote','eye')+
    appLink('../account/?messages=1&from=app','Сообщения','Messages','book')+
    appLink('../account/?notifications=1&from=app','Уведомления','Notifications','clock')+
    appLink('../profiles/?from=app','Люди','People','user')+
    appLink('../account/?connections=1&from=app','Друзья и подписки','Friends and follows','heart')+
  '</div><section class="night-card app-phone-notices" id="app-phone-notices" hidden></section>'+
  '<h2 class="sh">'+T("Моя статистика","My stats")+'</h2><div class="lvl viewer-level"><p class="eyebrow">'+T("Ваш уровень","Your level")+'</p><b>'+esc(T(L[lv][1],L[lv][2]))+'</b><small>'+(next?T("До «"+next[1]+"»: ещё "+(next[0]-n),"To "+next[2]+": "+(next[0]-n)+" more"):T("Максимальный уровень","Top level"))+'</small><div class="bar"><i style="width:'+pct+'%"></i></div></div>'+
  profileLink('../?from=app#badges','Значки и серия','Badges and streak')+
  '<div class="stats"><div class="stat"><b>'+n+'</b><small>'+T("Просмотрено","Watched")+'</small></div><div class="stat"><b>'+(avg?avg.toFixed(1):"—")+'</b><small>'+T("Средняя оценка","Average rating")+'</small></div><div class="stat"><b>'+likes+'</b><small>'+T("Нравится","Liked")+'</small></div><div class="stat"><b>'+wl+'</b><small>'+T("Хочу","Watchlist")+'</small></div></div>'+
  '<h2 class="sh">'+T("Оценки","Ratings")+'</h2><div class="hist">'+hist.map(function(c,i){return '<div style="--value:'+Math.round(c/mx*100)+'%" title="'+((i+1)/2)+' · '+c+'"><span>'+((i+1)/2)+'</span></div>'}).join("")+'</div>'+
  '<div class="stats stats-text"><div class="stat"><b>'+esc(top(dec))+'</b><small>'+T("Любимое десятилетие","Favourite decade")+'</small></div><div class="stat"><b>'+esc(top(dir))+'</b><small>'+T("Любимый режиссёр","Favourite director")+'</small></div></div>'+
  (NIGHT?'<h2 class="sh">Horror Wrapped</h2><div class="night-actions"><button class="go" type="button" data-wrap="week">'+T("За 7 дней","Last 7 days")+'</button><button class="go" id="wrap" type="button" data-wrap="year">'+T("За год","This year")+'</button></div><p class="night-muted" id="wrap-note" role="status"></p>'+NIGHT.award()+NIGHT.notifications():"")+
  '<h2 class="sh">'+T("Оформление","Appearance")+'</h2>'+
  '<button class="btn" type="button" id="app-season" aria-pressed="'+(root.dataset.tone==="newyear")+'">'+
   T("Новогодняя тема","New Year theme")+' · '+(root.dataset.tone==="newyear"?T("Вкл.","On"):T("Выкл.","Off"))+'</button>'+
  '<h2 class="sh">'+T("Без интернета","Offline")+'</h2><button class="btn" id="off">'+T("Скачать офлайн-пакет","Download offline pack")+'</button><p id="offs" role="status" style="color:var(--dim);font-size:14px">'+offStatus()+'</p>'+
  '<h2 class="sh">'+T("Данные","Data")+'</h2><button class="btn" id="exp">'+T("Скопировать резервную копию","Copy a backup")+'</button><button class="btn" id="imp">'+T("Восстановить из копии","Restore from a backup")+'</button><p style="color:var(--dim);font-size:14px">'+T("Чтобы перенести записи на другое устройство, войдите в аккаунт или используйте резервную копию.","Sign in or use a backup to move your diary to another device.")+'</p>'+
  profileLink('../','Весь сайт','Full website')+apkCard()}

 function vFilm(sl){
  var record=D.get(sl),f=filmInfo(sl,record);if(!f)return '<div class="empty">'+T("Фильм не найден","Film not found")+'</div>';pushHist(sl);
  var title=filmTitle(f),po=posterPath(sl),metadata=D.film(sl);
  var reviewId=metadata?.review||(BY[sl]?sl:"");
  var shareUrl=reviewId?"../reviews/"+encodeURIComponent(reviewId)+".html":
    metadata?"../catalogue/?film="+encodeURIComponent(metadata.id):"";
  var share=shareUrl?'<button class="ha-film-share" type="button" data-ha-share="'+esc(shareUrl)+'" data-share-title="'+esc(title)+'"'+
    (po?' data-share-image="'+esc(po)+'"':'')+'>'+T("Поделиться","Share")+'</button>':"";
  var credits=[f[3]||T("Год уточняется","Year unknown"),...(metadata?.countries||[]).map(function(item){return item[lang()==="ru"?2:1]}),
   T(metadata?.directorRu||f[4],f[4])].filter(Boolean).join(" · ");
  return '<div class="fh" style="--h:'+hue(sl)+'">'+
   (po?'<img class="film-backdrop" src="'+esc(po)+'" alt="" decoding="async">':"")+
   '<div class="fp'+(po?' has':'')+'">'+(po?posterImage(po,false):'<span class="pc-fallback" aria-hidden="true">'+esc(title)+'</span>')+'</div>'+
   '<div class="ft">'+(f[5]?'<div class="rt">★ '+esc(f[5])+' / 5</div>':"")+'<h1>'+esc(title)+'</h1>'+
   '<small>'+esc(credits)+'</small>'+(lang()==="ru"&&f[1]!==title?'<small>'+esc(f[1])+'</small>':"")+
   share+'</div></div><div id="fact">'+actHTML(sl)+'</div><div id="app-viewing-guide"></div><div class="world-catalogue" id="film-catalogue-facets"></div>'+
   (record.note?'<p class="syn">'+esc(record.note)+'</p>':'')+
   (BY[sl]?'<a class="btn" href="#my-lists/add/'+encodeURIComponent(sl)+'">'+T("Добавить в список","Add to a list")+'</a>'+
    '<div id="film-synopsis"></div>':'')+
   '<div id="fd"></div>'+
   '<a class="btn" id="app-discuss-film" hidden>'+T("Обсудить фильм","Discuss film")+'</a>'+
   '<button class="btn" type="button" id="viewer-reviews-jump">'+T("Рецензии зрителей","Viewer reviews")+'</button>'+
   '<section id="film-viewer-reviews"></section>'+
   (metadata||BY[sl]?'<section id="app-related-films"></section>':"")}
 function fillViewerReviews(sl){
  var panel=$("#film-viewer-reviews"),jump=$("#viewer-reviews-jump");
  if(!panel||!jump)return;
  jump.addEventListener("click",function(){panel.scrollIntoView({block:"start"})});
  import("../viewer-reviews.js?v=2").then(async function(module){
   var film=await module.canonicalReviewFilm(sl);
   if(!panel.isConnected)return;
   if(!film){jump.hidden=true;return}
   var discuss=$("#app-discuss-film");
   discuss.href="../profiles/?view=feed&film="+encodeURIComponent(film.id)+"&from=app";
   discuss.hidden=false;
   clearViewerReviews=module.mountViewerReviews(panel,film,{fromApp:true}).close;
  }).catch(function(){
   if(panel.isConnected)panel.textContent=T("Не удалось загрузить рецензии.","Could not load reviews.");
  });
 }
 function mountAppRelated(id, reference){
  var host=$("#app-related-films");
  if(!host)return;
  import("../related-films.js?v=1").then(function(module){
   if(host.isConnected)clearRelatedShelf=module.mountRelatedShelf(host,{id:id,reference:reference,language:lang(),fromApp:true}).close;
  }).catch(function(){});
 }
 function fillFilm(sl){
  var el=$("#fd");
  if(!el)return;
  var metadata=D.film(sl),facetHost=$("#film-catalogue-facets");
  var guide=$("#app-viewing-guide"),reviewId=metadata?.review||sl;
  if(guide&&BY[reviewId])import("../viewing-guide.js?v=2").then(function(module){
   return module.mountViewingGuide(guide,{id:reviewId,language:lang(),fromApp:true,gore:BY[reviewId][8]??GR[reviewId]});
  }).catch(function(){});
  if(metadata&&facetHost)import("../catalogue/catalogue.js?v=17").then(function(module){
   if(!facetHost.isConnected)return;
   var facets=module.catalogueFacets(metadata,lang(),function(params){return "#catalogue/"+params});
   if(facets)facetHost.append(facets);
   var external=module.letterboxdLink(metadata,lang(),"btn");
   if(external)facetHost.append(external);
   if(/^Q[1-9]\d*$/.test(metadata.source)){
    var wikiCredit=document.createElement("a");
    wikiCredit.className="wc-source";
    wikiCredit.href="https://www.wikidata.org/wiki/"+metadata.source;
    wikiCredit.textContent=T("Данные о фильме на Wikidata","Film metadata on Wikidata");
    facetHost.append(wikiCredit);
   }
   if(metadata.omdb){
    var credit=document.createElement("a");
    credit.className="wc-source";
    credit.href="https://www.omdb.org/en/us/movie/"+metadata.omdb;
    credit.textContent="Open Media Database · CC BY 2.0 DE";
    facetHost.append(credit);
   }
  }).catch(function(){});
  mountAppRelated(sl,metadata);
  if(!BY[sl]){
   var film=D.film(sl);
   if(film){
    var genres=film.genres.map(function(item){return item[lang()==="ru"?2:1]});
    el.innerHTML=(genres.length?'<p class="wc-tags">'+esc(genres.join(" · "))+'</p>':"")+
     (film.original?'<p class="wc-alt">'+esc(film.original)+'</p>':"")+
     '<a class="btn" href="../catalogue/?from=app&film='+encodeURIComponent(film.id)+'">'+T("Фильм на сайте","Film on the website")+'</a>';
   }
   return;
  }
  var synopsis=$("#film-synopsis");
  // The reader is available even if the optional synopsis file is offline.
  el.innerHTML='<a class="btn" href="#review/'+esc(sl)+'">'+T("Читать полную рецензию","Read the full review")+'</a>';
  loadFD().then(function(J){var x=J[sl];if(!x||!el.isConnected)return;
   synopsis.innerHTML='<p class="syn">'+esc(T(x[1],x[0]))+'</p>';
   el.insertAdjacentHTML("afterbegin",(x[2]?'<h2 class="sh">'+T("Из рецензии","From the review")+'</h2><p class="ex">'+esc(T(x[3],x[2]))+'</p>':'')+(x[4]>=0?'<p class="gore">'+T("Жестокость","Gore")+': '+"●".repeat(x[4])+"○".repeat(5-x[4])+' '+x[4]+' / 5</p>':''));
  }).catch(function(){
   if(el.isConnected&&lang()==="en")synopsis.textContent=BY[sl][7]||"";
  });
 }
 // Render the project's own review text inside the app, including from the offline bundle.
 async function fillReview(id, el){
  if(!BY[id]){el.textContent=T("Рецензия не найдена.","Review not found.");return}
  var selected=lang();
  try{
   var text=await request("../reviews/"+encodeURIComponent(id)+".html","text");
   var page=new DOMParser().parseFromString(text,"text/html");
   var body=page.querySelector('.body.l-'+selected)||page.querySelector('.body[lang="'+selected+'"]');
   if(!el.isConnected)return;
   var allowed=new Set(["P","H2","H3","H4","BLOCKQUOTE","UL","OL","LI","EM","STRONG","B","I","BR","CODE"]);
   function copy(node, target){
    if(node.nodeType===Node.TEXT_NODE){target.append(document.createTextNode(node.nodeValue));return}
    if(node.nodeType!==Node.ELEMENT_NODE||["SCRIPT","STYLE","IFRAME"].includes(node.tagName))return;
    var safe=allowed.has(node.tagName)?document.createElement(node.tagName.toLowerCase()):target;
    node.childNodes.forEach(function(child){copy(child,safe)});
    if(safe!==target)target.append(safe);
   }
   if(!body)throw new Error("Review text unavailable");
   el.replaceChildren();
   body.childNodes.forEach(function(child){copy(child,el)});
  }catch(e){if(el.isConnected)el.textContent=T("Рецензия недоступна. Открой её с интернетом или скачай офлайн-пакет.","Review unavailable. Open it online or download the offline pack.")}
 }
 function reviewPage(id){
  if(!BY[id])return '<p class="empty">'+T("Рецензия не найдена.","Review not found.")+'</p>';
  return '<article class="night-reader">'+pageTitle(T("Рецензия","Review")+' · '+filmTitle(BY[id]))+
   (NIGHT?NIGHT.soundButtons():"")+'<div id="review-text" aria-live="polite">…</div></article><section id="app-related-films"></section>';
 }
 function vCollection(id){
  var c=COLL.find(function(collection){return collection.id===id});
  if(!c)return '<div class="empty">'+T("Подборка не найдена","Collection not found")+'</div>';
  var description=c.description?'<p>'+esc(T(c.description[0],c.description[1]))+'</p>':'';
  return '<div class="lvl cv" style="--cv:url('+esc(c.cover)+')"><small aria-hidden="true">'+c.glyph+'</small><h1>'+esc(T(c.ru,c.en))+'</h1>'+description+'</div><div id="cg"><div class="empty">…</div></div>'}
 async function fillCollection(id){
  var grid=$("#cg");
  if(!grid)return;
  var c=COLL.find(function(collection){return collection.id===id});
  if(id==="winter-midnight"&&c?.chapters){
   try{
    const [module,ready]=await Promise.all([import("../collections/winter.js?v=2"),D.ready()]);
    if(!grid.isConnected)return;
    if(!ready)throw new Error("Missing winter catalogue");
    module.renderAppWinter(grid,c,{diary:D,card,posterPath,byId:BY,lang:lang()});
   }catch(error){
    if(!grid.isConnected)return;
    grid.innerHTML='<p class="empty">'+T("Не удалось загрузить зимние фильмы.","Could not load the winter collection.")+
      ' <button type="button" class="btn">'+T("Повторить","Try again")+'</button></p>';
    grid.querySelector("button").onclick=function(){fillCollection(id)};
   }
   return;
  }
  try{
   var slugs=c.films||(await loadCols())[id]||[];
   if(!grid.isConnected)return;
   var films=slugs.map(function(slug){return BY[slug]}).filter(Boolean);
   grid.innerHTML=films.length?'<div class="grid">'+cards(films)+'</div>':'<div class="empty">'+T("Пока пусто","Empty for now")+'</div>';
  }catch(e){
   if(grid.isConnected)grid.innerHTML='<div class="empty">'+T("Не удалось загрузить подборку.","Could not load this collection.")+'</div>';
  }
  var worldGrid=id==="world-horror"&&grid.querySelector(".grid");
  if(worldGrid){
   await import("../collections/world-horror-filter.js?v=1")
    .then(function(module){return module.mountWorldFilters(worldGrid,{app:true})}).catch(function(){});
  }
 }
 /* ---------- router ---------- */
 function appEntry(hash){
  if(previousEntry)positions.set(previousEntry.id,window.scrollY);
  if(positions.size>100)positions.delete(positions.keys().next().value);
  var entry=history.state?.haAppEntry;
  if(!entry||entry.hash!==hash){
   entry={id:entryPrefix+(++entryNumber),hash:hash,from:previousEntry?.hash||""};
   history.replaceState({...history.state,haAppEntry:entry},"");
  }
  previousEntry=entry;
  return entry;
 }
 function parentView(view,arg,from){
  if(view==="review")return ["#film/"+encodeURIComponent(arg),"К фильму","Back to film"];
  if(view==="collection")return ["#lists","К подборкам","Back to collections"];
  if(view==="my-lists")return ["#lists","К спискам","Back to lists"];
  if(view==="story")return ["#stories","К историям","Back to stories"];
  if(view==="yokai-card")return ["#yokai","К ёкаям","Back to yōkai"];
  if(view==="film"){
   if(/^#collection\/[a-z0-9-]+$/.test(from))return [from,"В подборку","Back to collection"];
   if(/^#lists(?:\/(?:watchlist|liked))?$/.test(from))return [from,"К спискам","Back to lists"];
   if(from==="#diary")return [from,"К дневнику","Back to diary"];
   if(from==="#search")return [from,"К результатам поиска","Back to search results"];
   if(from==="#films/reviews")return [from,"В архив рецензий","Back to reviews"];
   if(from==="#films"||from==="#catalogue"||from?.startsWith("#catalogue/"))return [from,"В мировой каталог","Back to the world catalogue"];
   if(from==="#tonight"||from?.startsWith("#tonight/"))return [from,"К подбору на вечер","Back to tonight's picks"];
  }
  if(view==="film"||view==="search"||view==="catalogue"||view==="archive")return ["#films","К фильмам","Back to films"];
  return ["#home","На главную","Back home"];
 }
 var catalogueReady=false,routeVersion=0;
 function route(skipLookup=false){
  if(!FILMS.length)return;
  const version=++routeVersion;
  if(clearRelatedShelf){clearRelatedShelf();clearRelatedShelf=null}
  if(clearViewerReviews){clearViewerReviews();clearViewerReviews=null}
  var parts=(location.hash||"#home").slice(1).split("/"),v=parts[0],arg=parts[1]||"";
  if(v==="random"){var r=FILMS[Math.floor(Math.random()*FILMS.length)];location.replace("#film/"+r[0]);return}
  if(v==="pick"){pick(arg);return}
  if(v==="films"&&arg==="reviews")v="archive";
  var main=["home","films","diary","lists","me"];var sub=["archive","search","catalogue","tonight","film","collection","my-lists","yokai","yokai-card","challenge","stories","story","review"].includes(v);if(!main.includes(v)&&!sub)v="home";
  var entry=skipLookup===true?previousEntry:appEntry(location.hash||"#home");
  var parent=parentView(v,arg,entry.from),viewLoad;
  if(v!=="story"&&v!=="review")NIGHT?.stopSound();
  $("#ab-b").hidden=!sub;
  $("#ab-b").setAttribute("aria-label",T("Назад","Back"));
  $("#ab-s").setAttribute("aria-label",T("Поиск фильмов","Search films"));
  if(v==="search")$("#ab-s").setAttribute("aria-current","page");else $("#ab-s").removeAttribute("aria-current");
  $("#ab-l").textContent=lang()==="ru"?"EN":"RU";
  $("#ab-l").setAttribute("aria-label",T("Switch to English","Переключить на русский"));
  // Only film details need the full catalogue on a fresh install. A late
  // response must never replace a newer screen after a back/swipe gesture.
  if((v==="film"||v==="review")&&!catalogueReady&&skipLookup!==true){
   A.innerHTML='<p class="empty" role="status">'+T("Загружаем фильм…","Loading film…")+'</p>';
   D.ready().then(function(loaded){
    catalogueReady=loaded;
    if(version===routeVersion)route(true);
   });
   return;
  }
  if(v==="film"){A.innerHTML=vFilm(arg);fillFilm(arg);fillViewerReviews(arg)}
  else if(v==="catalogue"||v==="films"){
   A.innerHTML='<div id="app-catalogue" class="world-catalogue"><p role="status">'+
    T("Загружаем каталог…","Loading the catalogue…")+'</p></div>';
   var catalogueHost=$("#app-catalogue");
   viewLoad=import("../catalogue/catalogue.js?v=17").then(function(module){
    if(!catalogueHost.isConnected)return;
    if(arg&&!catalogueEntries.has(entry.id)){
     catalogueEntries.set(entry.id,module.catalogueFilters(new URLSearchParams(arg)));
     if(catalogueEntries.size>100)catalogueEntries.delete(catalogueEntries.keys().next().value);
    }
    return module.mountCatalogue(catalogueHost,{
     language:lang(),state:catalogueEntries.get(entry.id)||catalogueState,fromApp:true,posters:PO
    });
   }).catch(function(){
    if(catalogueHost.isConnected)catalogueHost.textContent=T("Не удалось загрузить каталог.","Could not load the catalogue.");
   });
  }
  else if(v==="tonight"){
   A.innerHTML=pageTitle(T("Подбери на вечер","Pick for tonight"))+
    '<div id="app-tonight"><p role="status">'+T("Загружаем подбор…","Loading picks…")+'</p></div>';
   var tonightHost=$("#app-tonight");
   viewLoad=Promise.all([import("../viewing-guide.js?v=2"),loadFinder()]).then(function(parts){
    if(!tonightHost.isConnected)return;
    var module=parts[0];
    return module.mountTonight(tonightHost,{
     language:lang(),index:reviewIndex,params:new URLSearchParams(arg),fromApp:true,
     update:function(criteria){
      if(previousEntry!==entry)return;
      var hash=module.tonightURL(criteria,true);
      if(hash===entry.hash)return;
      entry.hash=hash;
      history.replaceState({...history.state,haAppEntry:entry},"",hash);
     }
    });
   }).catch(function(){
    if(!tonightHost.isConnected)return;
    var retry=document.createElement("button");
    retry.type="button";retry.className="btn";retry.textContent=T("Повторить","Try again");
    retry.addEventListener("click",route);
    tonightHost.querySelector("[role=status]").textContent=T("Не удалось загрузить подбор.","Could not load picks.");
    tonightHost.append(retry);
   });
  }
  else if(v==="search"){
   A.innerHTML=pageTitle(T("Поиск фильмов","Search films"))+
    appLink('#catalogue','Поиск по мировому каталогу','Search the world catalogue','film')+
    '<div id="app-finder" class="hf-finder"><p class="hf-count" role="status">'+
    T("Загружаем фильмы…","Loading films…")+'</p></div>';
   fillSearch();
  }
  else if(v==="my-lists"){
   A.innerHTML='<div id="app-user-lists" class="fl-lists"><p class="fl-status" role="status">'+
    T("Загружаем списки…","Loading lists…")+'</p></div>';
   fillUserLists(arg==="share"?{shared:parts[2]}:arg==="add"?{film:parts[2]}:{id:arg});
  }
  else if(v==="collection"){A.innerHTML=vCollection(arg);viewLoad=fillCollection(arg)}
  else if(v==="review"){
   A.innerHTML=reviewPage(arg);
   var reviewText=$("#review-text");
   if(reviewText)viewLoad=fillReview(arg,reviewText).then(function(){
    if(reviewText.isConnected)mountAppRelated(arg,D.film(arg));
   });
  }
  else if(v==="yokai"){
   A.innerHTML=NIGHT?NIGHT.collection():pageTitle(T("Ёкаи","Yōkai"))+'<div id="yokai-gallery"></div>';
   if(!NIGHT)loadYokai();
  }
  else if(v==="yokai-card"&&NIGHT)A.innerHTML=NIGHT.yokaiCard(arg);
  else if(v==="challenge"&&NIGHT)A.innerHTML=NIGHT.challengePage();
  else if((v==="stories"||v==="story")&&NIGHT)A.innerHTML=NIGHT.storiesPage(v==="story"?arg:"");
  else if(v==="archive")A.innerHTML=vFilms();
  else if(sub)A.innerHTML='<div class="empty">'+T("Раздел недоступен.","Section unavailable.")+'</div>';
  else if(v==="lists")A.innerHTML=vLists(arg);
  else A.innerHTML=({home:vHome,diary:vDiary,me:vMe})[v]();
  if(v==="collection"||v==="my-lists"||v==="review"||v==="story"||v==="yokai-card"||(v==="film"&&(parent[0]!=="#films"||entry.from==="#films"))){
   A.insertAdjacentHTML("afterbegin",'<a class="app-parent" href="'+esc(parent[0])+'"><span aria-hidden="true">‹</span> '+T(parent[1],parent[2])+'</a>');
  }
  if(v==="archive"){fillFilms();if(!findReviews)loadFinder().then(fillFilms).catch(function(){})}
  if(v==="me")document.dispatchEvent(new Event("ha-app-render"));
  shownDay=D.today();
  var offset=positions.get(entry.id)||0;
  window.scrollTo(0,offset);
  if(viewLoad&&offset)viewLoad.then(function(){
   if(previousEntry===entry&&window.scrollY<offset)window.scrollTo(0,offset);
  });
 }
 A.addEventListener("input",function(e){if(e.target.id==="q"&&e.target.closest(".archive-controls")){filt.q=e.target.value;shown=60;fillFilms()}});
 A.addEventListener("change",function(e){
  var key=e.target.dataset.filter;
  if(!key)return;
  filt[key]=e.target.value;
  if(key!=="sort")shown=60;
  fillFilms();
 });
 A.addEventListener("click",function(e){
  var parent=e.target.closest(".app-parent");
  if(parent&&parent.hash===previousEntry?.from&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault();history.back();return;
  }
  var st=e.target.closest(".fr .s");
  if(st){
   var fr=st.parentNode,sl=fr.dataset.sl,en=D.get(sl),n=+st.dataset.n,rc=st.getBoundingClientRect();
   var half=e.detail!==0&&e.clientX-rc.left<rc.width/2,v=n*2-(half?1:0);
   D.set(sl,{r:en.r===v?0:v,w:en.w||D.today(),wl:0});
   $("#fact").innerHTML=actHTML(sl);
   if(e.detail===0)$('#fact [data-n="'+n+'"]').focus();
   return;
  }
  var b=e.target.closest("button");if(!b)return;
  if(b.dataset.fa){
   var sl2=location.hash.split("/")[1],a=b.dataset.fa;
   if(a==="l")D.set(sl2,{l:D.get(sl2).l?0:1});
   else D.toggleStatus(sl2,a==="w"?"seen":"want");
   $("#fact").innerHTML=actHTML(sl2);
   if(e.detail===0)$('#fact [data-fa="'+a+'"]').focus();
   return;
  }
  if(b.dataset.night&&NIGHT){NIGHT.handle(b,route);return}
  if(b.dataset.wrap&&NIGHT){HAWrapped({night:NIGHT,T:T,posterPath:posterPath,filmTitle:filmTitle,period:b.dataset.wrap,button:b});return}
  if(b.id==="off"){downloadOffline(b);return}
  if(b.dataset.set!==undefined){
   filt.set=b.dataset.set;shown=60;
   A.querySelectorAll("[data-set]").forEach(function(button){button.setAttribute("aria-pressed",String(button===b))});
   fillFilms();
  }
  else if(b.id==="app-season"){
   var enable=root.dataset.tone!=="newyear";
   window.HASeason.choose(enable?"newyear":"kaidan");
   b.setAttribute("aria-pressed",String(enable));
   b.textContent=T("Новогодняя тема","New Year theme")+" · "+(enable?T("Вкл.","On"):T("Выкл.","Off"));
  }
  else if(b.id==="more"){shown+=60;fillFilms()}
  else if(b.id==="exp"){var s=JSON.stringify(D.all());(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(function(){alert(T("Копия в буфере обмена. Сохраните её в заметках.","Copied to the clipboard. Save it in your notes."))},function(){prompt(T("Скопируйте текст:","Copy the text:"),s)})}
  else if(b.id==="imp"){var t=prompt(T("Вставьте копию:","Paste your backup:"));if(!t)return;try{if(!D.replace(JSON.parse(t)))throw new Error("Invalid diary backup")}catch(x){alert(T("Не получилось прочитать копию.","Could not read the backup."))}}});
 $("#ab-l").addEventListener("click",function(){var n=lang()==="ru"?"en":"ru";root.dataset.l=n;root.lang=n;try{localStorage.setItem("ha-lang",n)}catch(e){}NIGHT?.post("status");route()});
 addEventListener("hashchange",route);
 addEventListener("pageshow",function(event){if(event.persisted)route()});
 document.addEventListener("ha-diary",function(event){
  NIGHT?.sync();
  var v=(location.hash||"#home").slice(1).split("/")[0];
  if(location.hash==="#films/reviews"){fillFilms();return}
  if(v==="films"||v==="catalogue"||v==="tonight"||location.hash==="#collection/winter-midnight")return;
  if((v==="film"||v==="review")&&!catalogueReady&&$("#app > [role=status]"))return;
  if((v!=="film"||!event.detail)&&!A.querySelector("input"))route();
 });
 document.addEventListener("ha-account-data",function(event){
  if(event.detail.scope || (event.detail.lists && /^#my-lists(?:\/|$)/.test(location.hash)
   && !document.activeElement?.matches("#app :is(input,textarea)")))route();
 });
 $("#ab-b").addEventListener("click",function(){
  if(previousEntry?.from){history.back();return}
  var parts=location.hash.slice(1).split("/");
  location.replace(parentView(parts[0],parts[1]||"")[0]);
 });
 function refreshDay(){
  if(!NIGHT||shownDay===D.today()||document.hidden)return;
  if(/^#?(home|yokai|challenge)?$/.test(location.hash))route();
 }
 setInterval(refreshDay,60000);
 document.addEventListener("visibilitychange",refreshDay);
 /* ---------- data ---------- */
 const loading=A.innerHTML;
 let starting=false;
 async function start(){
  if(starting||FILMS.length)return;
  starting=true;
  const optional=url=>request(url,"json",5000).catch(()=>null);
  try{
   const [films,feed,posters,gore,prepared,night,collections]=await Promise.all([
    request("../data/daily.json"),
    request("../feed-reviews.xml","text",5000).catch(()=>""),
    optional("../data/posters.json"),optional("../data/gore.json"),
    D.initial,
    Promise.all([optional("night-data/rituals.json?v=1"),optional("night-data/stories.json?v=1")]),
    optional("../data/curated-collections.json")
   ]);
   if(!Array.isArray(films)||!films.length||!films.every(f=>Array.isArray(f)&&f[0]&&f[1]&&Array.isArray(f[6]))){
    throw new Error("Missing film data");
   }
   PO=posters||{};GR=gore||{};
   films.forEach(function(f){BY[f[0]]=f});
   // Most returning viewers' watchlists and history are fully covered by
   // the daily index. Resolve additional worldwide titles only when needed.
   const outsideIndex=id=>!BY[id];
   catalogueReady=prepared;
   if(!prepared&&(Object.keys(D.all()).some(outsideIndex)||hist().some(outsideIndex))){
    catalogueReady=await D.ready();
   }
   FILMS=films;
   window.HAAppGuide?.(FILMS,loadFD);
   if(Array.isArray(collections)){
    for(const c of collections){
     if(!c?.id||!c.cover||COLL.some(existing=>existing.id===c.id))continue;
     const collection={...c,cover:"../"+c.cover};
     if(c.id==="winter-midnight"&&root.dataset.tone==="newyear")COLL.unshift(collection);
     else COLL.push(collection);
    }
   }
   recent=Array.from(feed.matchAll(/reviews\/([a-z0-9_-]+)\.html<\/link>/gi),match=>match[1]);
   if(night[0]&&Array.isArray(night[1])){
    try{NIGHT=HANightApp.create(night[0],night[1],{D:D,T:T,lang:lang,esc:esc,film:filmInfo,filmTitle:filmTitle,posterPath:posterPath})}
    catch(_){NIGHT=null}
   }
   route();
   if(document.readyState==="complete")registerOffline();
   else addEventListener("load",registerOffline,{once:true});
  }catch(error){
   FILMS=[];
   A.innerHTML='<div class="empty" role="alert">'+T("Не удалось загрузить фильмы. Проверь подключение.","Could not load films. Check your connection.")+
    '<button type="button" class="btn" id="app-retry">'+T("Повторить","Try again")+'</button></div>';
   $("#app-retry").onclick=retry;
  }finally{starting=false}
 }
 function retry(){
  if(!$("#app-retry")||starting)return;
  A.innerHTML=loading;start();
 }
 addEventListener("online",retry);
 start();
})();
