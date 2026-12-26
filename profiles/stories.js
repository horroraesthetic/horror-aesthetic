import {element as el} from '../similar-films.js?v=4';

const imageURL=data=>'data:image/jpeg;base64,'+data.replace(/\s/g,'');
const oldApp=/HorrorAestheticApp\/1\b/.test(navigator.userAgent);
function button(label,fn,css=''){
  const b=el('button',css,label);
  b.type='button';
  b.onclick=fn;
  return b;
}
function picture(data,alt){
  const img=el('img');
  img.alt=alt;
  img.src=imageURL(data);
  return img;
}

// Re-encode locally to remove location metadata and limit mobile traffic.
async function prepare(file,story){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>15*1024*1024)throw Error();
  const bitmap=await createImageBitmap(file);
  function compress(size,limit){
    const canvas=el('canvas');
    const ctx=canvas.getContext('2d',{alpha:false});
    for(const quality of [.86,.78,.72,.68,.62,.56]){
      const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if(data && data.length*0.75<=limit)return data;
      size*=.84;
    }
    throw Error();
  }
  try{
    return {mime:'image/jpeg',data:compress(1440,131072),thumb:story?compress(144,6144):undefined};
  }finally{bitmap.close();}
}

export function socialPictures({t,call,valid,profileLink,changed}){
  const shelf=el('section','ha-stories');
  const rail=el('div','hs-rail');
  const head=el('div','hs-head');
  const online=el('button','hs-online');
  online.type='button';
  online.hidden=true;
  const title=el('strong');
  head.append(title,online);
  shelf.append(head,rail);
  const photo=el('div','hs-photo');
  const pick=button('',()=>media?clear():choose(false),'hs-pick');
  const preview=el('div','hs-preview');
  const error=el('small');
  error.setAttribute('role','status');
  photo.append(pick,preview,error);
  let rows=[],media,dialog,posting=false,eligible=false,stamp=0,fetchId=0,uploadId=0;
  let loaded=false,enabled=false,ready=false;
  const expires=row=>new Date(row.expires).getTime();
  function modal(label){
    dialog?.close();
    const d=el('dialog','hs-modal');
    d.setAttribute('aria-label',label);
    const close=button('×',()=>d.close(),'hs-close');
    close.setAttribute('aria-label',t('Закрыть','Close'));
    d.append(close);
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};
    document.body.append(d);
    d.showModal();
    dialog=d;
    return d;
  }
  function showPhoto(data,alt){
    const d=modal(alt);
    d.append(picture(data,alt));
  }
  async function story(row){
    if(expires(row)<=Date.now()){draw();return;}
    const d=modal(row.display_name);
    d.dataset.expires=String(expires(row));
    const author=el('a','hs-author','@'+row.handle);
    author.href=profileLink(row.mine?{}:{u:row.handle});
    const text=el('p','',t('Загрузка…','Loading…'));
    const controls=el('div','hs-actions');
    const slide=direction=>{
      const next=rows[rows.indexOf(row)+direction];
      if(next)story(next);
    };
    d.onkeydown=e=>{
      if(e.key==='ArrowRight')slide(1);
      if(e.key==='ArrowLeft')slide(-1);
    };
    const prev=button(t('← Назад','← Back'),()=>slide(-1));
    const next=button(t('Далее →','Next →'),()=>slide(1));
    prev.disabled=rows.indexOf(row)===0;
    next.disabled=rows.at(-1)===row;
    controls.append(prev,next);
    if(row.can_delete)controls.append(button(t('Удалить','Delete'),async e=>{
      if(!confirm(t('Удалить историю?','Delete story?')))return;
      const b=e.currentTarget;b.disabled=true;
      try{
        await call('remove_story',{id:row.id});
        if(d.open){d.close();refresh();}
      }catch{b.disabled=false;text.textContent=t('Не удалось удалить','Could not delete');}
    }));
    d.append(author,text,controls);
    try{
      const data=await call('get',{kind:'story',id:row.id});
      if(!d.open)return;
      if(!data||expires(row)<=Date.now())throw Error();
      text.before(picture(data.data,row.display_name));
      text.textContent=data.caption;
      controls.before(el('small','',t('До ','Until ')+new Date(row.expires).toLocaleTimeString(document.documentElement.lang,{hour:'2-digit',minute:'2-digit'})));
    }catch{text.textContent=t('История недоступна','Story unavailable');}
  }
  function compose(){
    const d=modal(t('Моя история','My story'));
    const area=el('div','hs-compose');
    const input=el('textarea');
    input.maxLength=160;input.rows=2;
    input.placeholder=t('Подпись к фото','Caption');
    input.setAttribute('aria-label',input.placeholder);
    const hint=el('small','',t('Видна вошедшим зрителям 24 часа. Новая история заменит предыдущую.',
      'Visible to signed-in viewers for 24 hours. Replaces your previous story.'));
    const status=el('small');
    status.setAttribute('role','status');
    const slot=el('div','hs-slot');
    let draft,nonce;
    const select=button(t('Выбрать фото','Choose photo'),()=>choose(true,{d,slot,status,submit,ready:value=>{
      draft=value;nonce=crypto.randomUUID();
    }}));
    const submit=button(t('Опубликовать','Publish'),async()=>{
      if(!draft||!valid())return;
      area.inert=true;
      status.textContent=t('Публикуем…','Publishing…');
      const rev=stamp;
      try{
        await call('story',{...draft,nonce,caption:input.value.trim()});
        if(stamp===rev){d.close();refresh();}
      }catch(e){status.textContent=problem(e);}
      finally{area.inert=false;}
    },'hs-publish');
    submit.disabled=true;
    area.append(el('strong','',t('Моя история','My story')),hint,slot,select,input,status,submit);
    d.append(area);
  }
  const problem=e=>e?.code==='P0429'?t('Достигнут лимит загрузки.','Upload limit reached.'):
    t('Не удалось опубликовать. Повторите попытку.','Unable to publish. Try again.');
  async function choose(isStory,editor){
    const status=editor?.status||error;
    if(oldApp){status.textContent=t('Обновите APK для выбора фото.','Update the APK to choose a photo.');return;}
    const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';
    const rev=stamp;
    file.onchange=async()=>{
      if(!file.files[0]||stamp!==rev||posting)return;
      const lock=editor?.submit||pick;
      const job=isStory?0:++uploadId;
      lock.disabled=true;
      if(!editor)changed();
      status.textContent=t('Обрабатываем…','Processing…');
      try{
        const result=await prepare(file.files[0],isStory);
        if(stamp!==rev||!valid()||(editor?!editor.d.open:job!==uploadId))return;
        const img=picture(result.data,t('Предпросмотр','Preview'));
        status.textContent='';
        if(editor){
          editor.slot.replaceChildren(img);
          editor.ready(result);
          lock.disabled=false;
        }else{
          media=result;
          preview.replaceChildren(img);
          changed();
          localize();
        }
      }catch{
        status.textContent=t('Выберите JPG, PNG или WebP до 15 МБ.','Choose JPG, PNG or WebP under 15 MB.');
        if(editor&&editor.slot.firstChild)lock.disabled=false;
      }finally{if(!editor&&job===uploadId){pick.disabled=posting;changed();}}
    };
    file.click();
  }
  function clear(){
    uploadId++;media=null;preview.replaceChildren();error.textContent='';pick.disabled=posting;
    changed();localize();
  }
  function draw(){
    rows=rows.filter(row=>expires(row)>Date.now());
    if(dialog?.dataset.expires && Number(dialog.dataset.expires)<=Date.now())dialog.close();
    rail.replaceChildren();
    if(eligible){
      const add=button('',compose,'hs-tile hs-create');
      add.append(el('span','','＋'),el('b','',t('Моя история','My story')));
      rail.append(add);
    }
    for(const row of rows){
      const tile=button('',()=>story(row),'hs-tile');
      tile.append(picture(row.thumb,''),el('b','',row.display_name));
      tile.title=row.display_name;
      rail.append(tile);
    }
    if(!rows.length&&eligible)rail.append(el('p','hs-empty',t('Покажите свой киновечер. История исчезнет через 24 часа.','Share your movie night. Stories disappear after 24 hours.')));
    shelf.hidden=!eligible&&!rows.length;
  }
  function localize(){
    title.textContent=t('Истории','Stories');
    online.textContent=t('Показывать «В сети»','Show online status');
    online.setAttribute('aria-pressed',String(enabled));
    pick.textContent=media?t('Убрать фото','Remove photo'):t('＋ Фото','＋ Photo');
  }
  async function refresh(){
    if(!valid()||!shelf.isConnected||document.hidden)return;
    const key=++fetchId;
    try{
      const data=await call('stories');
      if(key===fetchId && valid() && Array.isArray(data)){rows=data;draw();}
    }catch{ /* The regular feed remains usable offline. */ }
  }
  document.addEventListener('ha-presence',e=>{
    ready=true;enabled=e.detail;
    online.hidden=!eligible;
    localize();
  });
  online.onclick=async()=>{
    const rev=stamp;
    online.disabled=true;
    try{
      const data=await call('presence',{enabled:!enabled});
      if(rev===stamp){enabled=data.enabled;localize();document.dispatchEvent(new Event('ha-check-presence'));}
    }catch{online.textContent=t('Ошибка. Повторить','Error. Retry');}
    finally{online.disabled=false;}
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();refresh();}});
  setInterval(()=>{if(!document.hidden)refresh();},60000);
  setInterval(()=>{if(rows.some(r=>expires(r)<=Date.now())||dialog?.dataset.expires&&Number(dialog.dataset.expires)<=Date.now())draw();},1000);
  const lazy=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const node=entry.target;
      lazy.unobserve(node);
      const load=async()=>{
        if(!node.isConnected||!valid())return;
        const alt=t('Фото к записи','Post photo');
        try{
          const data=await call('get',{kind:'photo',id:node.dataset.photo});
          if(!node.isConnected||!valid())return;
          if(!data)throw Error();
          node.replaceChildren(picture(data.data,alt));
          node.onclick=()=>showPhoto(data.data,alt);
        }catch{node.textContent=t('Загрузить фото','Load photo');node.onclick=load;}
      };
      load();
    }
  },{rootMargin:'200px'});
  return {shelf,photo,clear,refresh,
    get value(){return media;},
    get processing(){return pick.disabled;},
    lock(b){posting=b;photo.inert=b;if(!b)pick.disabled=false;},
    attachment(id){
      const node=button(t('Загрузка фото…','Loading photo…'),null,'hs-image');
      node.dataset.photo=id;
      lazy.observe(node);
      return node;
    },
    render(canPost){
      lazy.disconnect();
      localize();
      if(!shelf.isConnected)return;
      if(eligible!==canPost||!loaded){
        eligible=canPost;online.hidden=!ready||!eligible;loaded=true;draw();
        if(valid()){refresh();document.dispatchEvent(new Event('ha-check-presence'));}
      }else draw();
    },
    reset(){
      stamp++;fetchId++;dialog?.close();rows=[];loaded=false;eligible=false;enabled=false;ready=false;online.hidden=true;
      photo.inert=posting=false;clear();draw();
    }};
}
