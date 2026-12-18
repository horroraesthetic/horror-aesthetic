/* HORROR AESTHETIC app layer: personal diary store, film action bar (like / watched / watchlist / rating), bottom tab bar in app mode. All data stays on the phone. */
(function(){
 var KEY="ha-diary-v1",root=document.documentElement,BASE="/horror-aesthetic/";
 const ACCOUNT_OWNER="ha-account-owner-v1";
 function lang(){return String(root.dataset.l||root.lang||"en").toLowerCase().indexOf("ru")===0?"ru":"en"}
 function T(ru,en){return lang()==="ru"?ru:en}
 const MIGRATION="ha-diary-unified-v1";
 const catalogue=new Map(), titles=new Map();
 let preparing;
 function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch(_){return fallback}
 }
 function storageKey(key){
  try{
   const owner=localStorage.getItem(ACCOUNT_OWNER);
   if(owner&&/^[a-f0-9-]{36}$/i.test(owner))return key+":"+owner;
  }catch(_){}
  return key;
 }
 function load(key=storageKey(KEY)){
  const value=read(key,{});
  return value&&typeof value==="object"&&!Array.isArray(value)?Object.assign(Object.create(null),value):Object.create(null);
 }
 function save(value,key=storageKey(KEY)){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}
 }
 function notify(id){document.dispatchEvent(new CustomEvent("ha-diary",{detail:id}))}
 function today(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
 function safeId(id){return typeof id==="string"&&/^[a-z0-9_-]+$/i.test(id)}
 function key(id){return catalogue.get(id)?.review||id}
 function status(entry){return entry?.w?"seen":entry?.wl?"want":""}
 function validDate(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+"T00:00:00Z");
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
 }
 function viewingDates(entry){
  const saved=Array.isArray(entry?.viewings)?entry.viewings:[];
  return [...new Set([entry?.w,...saved].filter(validDate))].sort();
 }
 function merge(current,incoming){
  const rated = r => Number.isInteger(r)&&r>0&&r<=10?r:0;
  const rating=rated(current.r)||rated(incoming.r);
  const notes=[current.note,incoming.note].filter(note=>typeof note==="string"&&note);
  const history=notes.filter((note,index)=>!notes.some((other,i)=>i!==index&&
   (other===note?i<index:("\n\n"+other+"\n\n").includes("\n\n"+note+"\n\n"))));
  const prior=[...new Set([...(Array.isArray(current.priorRatings)?current.priorRatings:[]),
   ...(Array.isArray(incoming.priorRatings)?incoming.priorRatings:[]),incoming.r])];
  const historyDates=Array.isArray(current.viewings)||Array.isArray(incoming.viewings)?
   [...new Set([...viewingDates(current),...viewingDates(incoming)])].sort():null;
  const watched=current.w||incoming.w?historyDates?.at(-1)||[current.w,incoming.w].find(validDate)||true:false;
  return {...incoming,...current,w:watched,wl:current.wl||incoming.wl||0,
   ...(historyDates?{viewings:historyDates}:{}),
   l:current.l||incoming.l||0,r:rating,note:history.join("\n\n"),
   priorRatings:prior.filter(value=>rated(value)&&value!==rating)};
 }
 function normalize(value){
  return String(value??"").toLowerCase().normalize("NFD").replace(/\p{M}/gu,"")
   .replace(/[^\p{L}\p{N}]+/gu," ").trim();
 }
 function existingId(item){
  if(safeId(item.id)&&catalogue.has(item.id))return key(item.id);
  const fromTitle = {
   "house":"hausu","pulse":"kairo","noroi the curse":"noroi","the medium":"themedium",
  };
  const name=normalize(item.title);
  if(Object.hasOwn(fromTitle,name)){
   const id=fromTitle[name];
   if(!item.year||catalogue.get(id)?.year===Number(item.year))return key(id);
  }
  const matches=[...(titles.get(name)||[])].filter(film=>!item.year||film.year===Number(item.year));
  const ids=[...new Set(matches.map(film=>film.review||film.id))];
  if(ids.length===1)return ids[0];
  if(safeId(item.id))return key(item.id);
  const identity=name+" "+(item.year||"");
  const hash=Array.from(identity).reduce((value,char)=>Math.imul(31,value)+char.codePointAt(0)|0,0);
  return "screening_"+(hash>>>0).toString(36);
 }
 function addScreenings(store,items){
  for(const item of items){
   if(!item||typeof item.title!=="string"||!item.title.trim())continue;
   const id=existingId(item);
   const incoming={
    title:item.title.trim(),year:Number(item.year)||0,
    w:item.status==="seen"?(item.watched||true):0,
    wl:item.status==="planned"||item.status===undefined?1:0,
    l:item.liked?1:0,
    r:Math.max(0,Math.min(10,Math.round((Number(item.rating)||0)*2))),
    note:typeof item.note==="string"?item.note:"",
    priorRatings:Array.isArray(item.priorRatings)?item.priorRatings.filter(r=>Number.isInteger(r)&&r>0&&r<=10):[],
    ...(Array.isArray(item.viewings)?{viewings:item.viewings.filter(validDate)}:{}),
   };
   store[id]=merge(store[id]||{},incoming);
  }
 }
 function prepare(){
  if(preparing)return preparing;
  preparing=import("/horror-aesthetic/film-library.js?v=4").then(module=>module.loadCatalogue()).then(rows=>{
   for(const film of rows){
    catalogue.set(film.id,film);
    if(film.review)catalogue.set(film.review,film);
    for(const name of new Set([film.en,film.ru,...film.aliases].map(normalize))){
     if(!titles.has(name))titles.set(name,new Set());
     titles.get(name).add(film);
    }
   }
   try{if(localStorage.getItem(MIGRATION)){notify();return true}}catch(_){}
   const data=load(KEY);
   for(const id of Object.keys(data)){
    const canonical=key(id);
    if(id===canonical)continue;
    data[canonical]=merge(data[canonical]||{},data[id]||{});
    delete data[id];
   }
   const legacy=read("ha-my",{});
   for(const [id,status] of Object.entries(legacy||{})){
    if(!safeId(id)||(status!=="want"&&status!=="seen"))continue;
    const canonical=key(id);
    data[canonical]=merge(data[canonical]||{},{w:status==="seen",wl:status==="want"?1:0});
   }
   const screenings=read("ha-screening-room-v1",[]);
   if(Array.isArray(screenings))addScreenings(data,screenings);
   if(!save(data,KEY)){preparing=null;return false}
   try{localStorage.setItem(MIGRATION,"1")}catch(_){}
   notify();
   return true;
  }).catch(()=>{preparing=null;return false});
  return preparing;
 }
 function writeEntry(store,id,patch){
  const entry={...store[id],...patch};
  if(entry.w||entry.l||entry.wl||entry.r||entry.note||entry.priorRatings?.length||entry.viewings?.length){
   entry.t=Date.now();
   store[id]=entry;
  }else delete store[id];
 }
 function validBackupEntry(entry){
  if(!entry||typeof entry!=="object"||Array.isArray(entry))return false;
  const flag=value=>value===undefined||typeof value==="boolean"||value===0||value===1;
  const rating=value=>Number.isInteger(value)&&value>=0&&value<=10;
  return ["w","wl","l","r","note","priorRatings","viewings"].some(field=>Object.hasOwn(entry,field))&&
   (flag(entry.w)||validDate(entry.w))&&
   flag(entry.wl)&&flag(entry.l)&&(entry.r===undefined||rating(entry.r))&&
   (entry.note===undefined||typeof entry.note==="string")&&
   (entry.title===undefined||typeof entry.title==="string")&&
   (entry.priorRatings===undefined||(Array.isArray(entry.priorRatings)&&entry.priorRatings.every(rating)))&&
   (entry.viewings===undefined||(Array.isArray(entry.viewings)&&entry.viewings.every(validDate)));
 }
 const D=window.HA_DIARY={
  ready:prepare,
  storageKey,
  all:load,
  film:id=>catalogue.get(id),
  identify:existingId,
  get:(id,entries=load())=>entries[key(id)]||{},
  set(id,patch){
   if(!safeId(id))return false;
   const data=load(),canonical=key(id);
   writeEntry(data,canonical,patch);
   if(!save(data))return false;
   notify(canonical);
   return data[canonical]||{};
  },
  status,
  viewingDates,
  recordViewing(id,date,rating,note){
   if(!validDate(date)||date>today()||!Number.isInteger(rating)||rating<0||rating>10||typeof note!=="string")return false;
   const entry=D.get(id),viewings=viewingDates({...entry,viewings:[...viewingDates(entry),date]});
   const priorRatings=Array.isArray(entry.priorRatings)?entry.priorRatings:[];
   const previous=[...new Set([...priorRatings,entry.r])].filter(value=>Number.isInteger(value)&&value>0&&value<=10&&value!==rating);
   return D.set(id,{w:viewings.at(-1),wl:0,r:rating,note,viewings,priorRatings:previous});
  },
  toggleStatus(id,next){
   if(next!=="seen"&&next!=="want")return false;
   const nextStatus=status(D.get(id))===next?"":next;
   return D.set(id,{w:nextStatus==="seen"?today():0,wl:nextStatus==="want"?1:0});
  },
  statuses(){
   const statuses=Object.create(null);
   for(const [id,entry] of Object.entries(load())){
    const value=status(entry);
    if(value)statuses[catalogue.get(id)?.id||id]=value;
   }
   return statuses;
  },
  setStatuses(changes){
   const data=load();
   for(const [id,status] of Object.entries(changes)){
    if(!safeId(id))continue;
    const canonical=key(id);
    writeEntry(data,canonical,{w:status==="seen"?data[canonical]?.w||today():0,wl:status==="want"?1:0});
   }
   if(!save(data))return false;
   notify();
   return true;
  },
  importScreenings(items){
   const data=load();
   addScreenings(data,items);
   if(!save(data))return false;
   notify();
   return true;
  },
  replace(value){
   if(!value||typeof value!=="object"||Array.isArray(value))return false;
   const data=Object.create(null);
   for(const [id,entry] of Object.entries(value)){
    if(!safeId(id)||!validBackupEntry(entry))return false;
    const canonical=key(id);
    data[canonical]=merge(data[canonical]||{},entry);
   }
   if(!save(data))return false;
   notify();
   return true;
  },
  today:today,
  stars:function(r){var f=Math.floor((r||0)/2),h=(r||0)%2;return"★".repeat(f)+(h?"½":"")}
 };
 window.addEventListener("storage",event=>{if(event.key===storageKey(KEY)||event.key===ACCOUNT_OWNER||event.key===null)notify()});
 window.addEventListener("pageshow",event=>{if(event.persisted)notify()});
 document.addEventListener("ha-account-data",event=>{if(event.detail?.diary)notify()});
 // Only the two home screens can start with the smaller review index.
 // Never skip the catalogue for an outstanding legacy import.
 const home=document.currentScript?.hasAttribute("data-home-diary");
 function needsCatalogue(){
  if(!home)return true;
  try{
   const migrated=localStorage.getItem(MIGRATION);
   if(migrated&&document.body.classList.contains("app-shell"))return false;
   if(Object.keys(load()).length)return true;
   return !migrated&&
    (Object.keys(read("ha-my",{})).length>0||read("ha-screening-room-v1",[]).length>0);
  }catch(_){return true}
 }
 D.initial=needsCatalogue()?prepare():Promise.resolve(false);
 if(storageKey(KEY)!==KEY)import(BASE+"account/sync.js?v=1").then(module=>module.startAccount()).catch(()=>{});
 function css(){if(document.getElementById("ha-app-css"))return;var s=document.createElement("style");s.id="ha-app-css";
  s.textContent=".ha-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 6px}.ha-act button{display:inline-flex;align-items:center;gap:7px;padding:10px 12px;font:700 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:inherit;background:rgba(20,10,14,.6);border:1px solid #5a3a44;border-radius:2px;cursor:pointer}.ha-act button[aria-pressed=true]{border-color:#c4161f;background:#a50f1b;color:#fff}.ha-act svg{width:15px;height:15px}"+
  ".ha-tabs{position:fixed;left:0;right:0;bottom:0;z-index:9000;display:flex;background:rgba(10,6,8,.96);border-top:1px solid #3a2128;padding-bottom:env(safe-area-inset-bottom);backdrop-filter:blur(8px)}.ha-tabs a{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px 8px;color:#a89aa0;text-decoration:none;font:600 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;-webkit-tap-highlight-color:transparent}.ha-tabs a svg{width:22px;height:22px}.ha-tabs a[aria-current=page]{color:#ff3a48}body.ha-has-tabs{padding-bottom:calc(64px + env(safe-area-inset-bottom))!important}body.ha-has-tabs .ha-command-trigger,body.ha-has-tabs .ha-cinema-toggle,body.ha-has-tabs .ha-shelf-trigger{bottom:calc(74px + env(safe-area-inset-bottom))!important}";
  document.head.appendChild(s)}
 var IC={heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',film:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>'};
 window.HA_ICONS=IC;
 /* ---- action bar on review pages ---- */
 function actions(){
  var m=location.pathname.match(/\/reviews\/([^\/]+)\.html$/);if(!m||m[1]==="index")return;var slug=m[1];
  var h=document.querySelector(".w h1")||document.querySelector("article h1")||document.querySelector("h1");if(!h||document.querySelector(".ha-act"))return;css();
  var bar=document.createElement("div");bar.className="ha-act";
  bar.innerHTML='<button type="button" data-a="w">'+IC.eye+'<span></span></button><button type="button" data-a="l">'+IC.heart+'<span></span></button><button type="button" data-a="wl">'+IC.clock+'<span></span></button><a class="ha-log-view"></a><label class="ha-user-rating"><span></span><select></select></label>';
  h.parentNode.insertBefore(bar,h.nextSibling);
  var log=bar.querySelector(".ha-log-view"),rating=bar.querySelector("select");
  log.href=BASE+"screening-room/?film="+encodeURIComponent(slug);
  for(var i=0;i<=10;i++)rating.add(new Option(String(i/2)+" / 5",i));
  function paint(){
   var e=D.get(slug);
   bar.querySelector('[data-a=w] span').textContent=e.w?T("Просмотрено","Watched"):T("Смотрел","Watched");
   bar.querySelector('[data-a=l] span').textContent=T("Нравится","Like");
   bar.querySelector('[data-a=wl] span').textContent=T("Хочу посмотреть","Watchlist");
   bar.querySelector('[data-a=w]').setAttribute("aria-pressed",String(!!e.w));
   bar.querySelector('[data-a=l]').setAttribute("aria-pressed",String(!!e.l));
   bar.querySelector('[data-a=wl]').setAttribute("aria-pressed",String(status(e)==="want"));
   log.textContent=e.w?T("Записать пересмотр","Log rewatch"):T("Записать просмотр","Log viewing");
   rating.previousElementSibling.textContent=T("Моя оценка","My rating");
   rating.options[0].textContent=T("Без оценки","Unrated");
   rating.value=e.r||0;
  }
  bar.addEventListener("click",function(event){
   var control=event.target.closest("[data-a]");
   if(!control)return;
   var e=D.get(slug),action=control.dataset.a;
   if(action==="l")D.set(slug,{l:e.l?0:1});
   else D.toggleStatus(slug,action==="w"?"seen":"want");
   paint();
  });
  rating.addEventListener("change",function(){
   var e=D.get(slug),r=Number(rating.value);
   D.set(slug,{r,w:r?e.w||D.today():e.w,wl:r?0:e.wl});
   paint();
  });
  document.addEventListener("ha-diary",paint);
  new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:["data-l","lang"]});paint()}
 /* ---- bottom tab bar ---- */
 function tabs(){
  var inApp=/\/app\/$|\/app\/index\.html$/.test(location.pathname);
  var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone;
  try{if(inApp||/[?&]app=1/.test(location.search))sessionStorage.setItem("ha-app","1")}catch(e){}
  var on=inApp||standalone||/HorrorAestheticApp/.test(navigator.userAgent);try{on=on||sessionStorage.getItem("ha-app")==="1"}catch(e){}
  if(!on||document.querySelector(".ha-tabs"))return;css();
  var items=[["home","home","Главная","Home"],["films","film","Фильмы","Films"],["diary","book","Дневник","Diary"],["lists","list","Списки","Lists"],["me","user","Профиль","Profile"]];
  var nav=document.createElement("nav");nav.className="ha-tabs";nav.setAttribute("aria-label","App");
  nav.innerHTML=items.map(function(t){return '<a href="'+BASE+'app/#'+t[0]+'" data-v="'+t[0]+'">'+IC[t[1]]+'<span data-ru="'+t[2]+'" data-en="'+t[3]+'"></span></a>'}).join("");
  document.body.appendChild(nav);document.body.classList.add("ha-has-tabs");
  function lab(){
   nav.setAttribute("aria-label",lang()==="ru"?"Основная навигация":"Main navigation");
   nav.querySelectorAll("span").forEach(function(s){s.textContent=s.dataset[lang()]});
   var view=(inApp?(location.hash||"#home").slice(1):"").split("/")[0];
   var v=({film:"films",review:"films",search:"films",catalogue:"films",tonight:"home",collection:"lists","my-lists":"lists",
    yokai:"home","yokai-card":"home",challenge:"home",stories:"home",story:"home"})[view]||view;
   nav.querySelectorAll("a").forEach(function(a){if(inApp&&a.dataset.v===v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  }
  lab();addEventListener("hashchange",lab);new MutationObserver(lab).observe(root,{attributes:true,attributeFilter:["data-l","lang"]})}
 function init(){actions();tabs()}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
