import {loadCatalogue, matchTitles} from '../film-library.js?v=4';
import {element as el} from '../similar-films.js?v=4';

export function filmTools({t, fromApp, feedLink, onSelect}) {
  const panel = el('div','club-attachment');
  const toggle = el('button','club-attach');
  toggle.type = 'button';
  const picker = el('div','club-picker');
  picker.id = 'club-picker';
  toggle.setAttribute('aria-controls',picker.id);
  const input = el('input');
  input.type = 'search';
  input.maxLength = 90;
  input.autocomplete = 'off';
  const results = el('div','club-results');
  const status = el('div','club-hint');
  status.setAttribute('role','status');
  picker.append(input,status,results);
  const preview = el('div','club-selection');
  panel.append(preview,toggle,picker);

  let library, titles, posters, request, selection, timer;
  function prepare() {
    request ||= Promise.all([
      loadCatalogue(),
      fetch(new URL('../data/posters.json',import.meta.url)).then(r=>r.json()).catch(()=>({})),
    ]).then(([films,images])=>{
      posters=images;
      library=new Map(films.map(f=>[f.id,f]));
    }).catch(error=>{ request=null; throw error; });
    return request;
  }

  function describe(film) {
    const name = t(film.ru,film.en) || film.en;
    const director = t(film.directorRu,film.director) || film.director;
    const copy = el('span','club-film-copy');
    copy.append(el('strong','',name),el('span','',[film.year,director].filter(Boolean).join(' · ')));
    const cover = el('span','club-cover','映');
    cover.setAttribute('aria-hidden','true');
    const file = posters[film.id] || posters[film.review];
    if (typeof file === 'string') {
      const img = el('img');
      img.alt='';
      img.loading='lazy';
      img.onerror=()=>img.remove();
      img.src=new URL('../img/posters/'+encodeURIComponent(file),import.meta.url);
      cover.append(img);
    }
    return [cover,copy];
  }

  // Resolve only known catalogue records. User posts never supply artwork or URLs.
  function card(id, room=false) {
    const card = el('a','club-film'+(room?' club-room':''));
    card.href = room ? new URL(fromApp ? '../app/#film/'+id : '../catalogue/?film='+id,import.meta.url).href
      : feedLink({film:id});
    card.textContent = t('Загрузка фильма…','Loading film…');
    prepare().then(()=>{
      const film = library.get(id);
      if (!film) { card.textContent=t('Фильм недоступен','Film unavailable'); return; }
      const [art,copy] = describe(film);
      copy.append(el('span','club-film-go',room ? t('Карточка фильма →','Film details →') :
        t('Все обсуждения →','All discussions →')));
      card.replaceChildren(art,copy);
    }).catch(()=>{ card.textContent=t('Открыть фильм','Open film'); });
    return card;
  }

  function search() {
    results.replaceChildren();
    status.textContent='';
    if (picker.hidden || !input.value.trim()) return;
    if (!library) {
      status.textContent=t('Загрузка каталога…','Loading catalogue…');
      prepare().then(search).catch(()=>{
        status.textContent=t('Каталог недоступен. Повтори поиск.','Catalogue unavailable. Try searching again.');
      });
      return;
    }
    titles ||= Array.from(library.values(), f=>[f.id,f.en,f.ru,f.year,
      [f.year,f.director,f.directorRu].join(' '),null,[f.original,...f.aliases]]);
    const matches=matchTitles(titles,input.value).slice(0,6);
    if (!matches.length) status.textContent=t('Фильм не найден','No matching films');
    for (const [id] of matches) {
      const item=el('button','club-result');
      item.type='button';
      item.append(...describe(library.get(id)));
      item.onclick=()=>{ select(id); panel.closest('form').querySelector('textarea').focus(); };
      results.append(item);
    }
  }

  function open(value) {
    picker.hidden=!value;
    toggle.setAttribute('aria-expanded',String(value));
    input.value='';
    clearTimeout(timer);
    localize();
    if (value) input.focus();
  }
  function select(id) {
    selection=id;
    onSelect(id);
    open(false);
  }
  function localize() {
    toggle.textContent=selection ? t('Убрать фильм','Remove film') : picker.hidden ?
      t('＋ Прикрепить фильм','＋ Attach film') : t('Закрыть поиск','Close search');
    input.placeholder=t('Название фильма или режиссёр','Film title or director');
    input.setAttribute('aria-label',input.placeholder);
    preview.replaceChildren();
    if (selection) preview.append(...describe(library.get(selection)));
    search();
  }
  toggle.onclick=()=>selection ? select(null) : open(picker.hidden);
  input.oninput=()=>{
    clearTimeout(timer);
    results.replaceChildren();
    timer=setTimeout(search,180);
  };
  input.onkeydown=e=>{
    if (e.key==='Enter') { e.preventDefault(); search(); results.firstChild?.focus(); }
    if (e.key==='Escape') { e.preventDefault(); open(false); toggle.focus(); }
  };
  open(false);
  return {panel,card,localize,clear:()=>select(null),
    async has(id) { await prepare(); return library.has(id); },
    setLocked(value) {
      toggle.disabled=value;
      picker.inert=value;
    },
  };
}
