const types=['audio/webm;codecs=opus','audio/webm','audio/mp4'];
const oldApp=/HorrorAestheticApp\/1\b/.test(navigator.userAgent);
const el=(tag,css,text='')=>{
  const node=document.createElement(tag);node.className=css;node.textContent=text;return node;
};
function button(label,fn,css=''){
  const b=el('button',css,label);
  b.type='button';b.onclick=fn;return b;
}
export function audioMessage(message,t,fetchAudio){
  const box=el('div','hs-audio');
  const play=button('▶  '+t('Голосовое сообщение','Voice message'),async()=>{
    play.disabled=true;
    try{
      const data=await fetchAudio(message.id);
      if(!box.isConnected)return;
      if(!data||!types.includes(data.mime))throw Error();
      const audio=el('audio','');
      audio.controls=true;
      audio.src='data:'+data.mime+';base64,'+data.data.replace(/\s/g,'');
      box.replaceChildren(audio);
      audio.play().catch(()=>{});
    }catch{play.disabled=false;play.textContent=t('Недоступно · повторить','Unavailable · retry');}
  });
  box.append(play);
  return box;
}

export function voiceRecorder({form,t,send}){
  const bar=el('div','hs-record');
  const status=el('small','');
  status.setAttribute('role','status');
  const record=button('',start,'hs-mic');
  const stop=button('',()=>{if(recorder?.state==='recording')recorder.stop();},'hs-stop');
  const cancel=button('',clear);
  const post=button('',submit,'hs-voice-send');
  const preview=el('audio','');
  preview.controls=true;
  let revision=0,stream,recorder,timer,url,draft;
  function localize(){
    record.textContent=t('Записать голосовое','Record voice');
    stop.textContent=t('Стоп','Stop');
    cancel.textContent=t('Отмена','Cancel');
    post.textContent=t('Отправить голосовое','Send voice');
  }
  function release(){
    clearInterval(timer);
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;
  }
  function clear(){
    revision++;
    if(recorder?.state==='recording')recorder.stop();
    recorder=null;
    release();
    preview.pause();preview.removeAttribute('src');
    if(url)URL.revokeObjectURL(url);
    draft=url=null;
    status.textContent='';
    bar.inert=false;
    bar.replaceChildren(record,status);
  }
  async function start(){
    const mime=window.MediaRecorder && types.find(type=>MediaRecorder.isTypeSupported(type));
    if(oldApp||!mime||!navigator.mediaDevices?.getUserMedia){
      status.textContent=oldApp?t('Обновите APK.','Update the APK.'):t('Запись недоступна в этом браузере.','Recording unavailable in this browser.');
      return;
    }
    const rev=++revision;
    bar.replaceChildren(status,cancel);
    status.textContent=t('Доступ к микрофону…','Microphone access…');
    try{
      const input=await navigator.mediaDevices.getUserMedia({audio:true});
      if(rev!==revision||form.hidden||document.hidden){input.getTracks().forEach(track=>track.stop());if(rev===revision)clear();return;}
      stream=input;
      const rec=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:24000});
      recorder=rec;
      const chunks=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      rec.onerror=()=>{if(rev===revision){clear();status.textContent=t('Ошибка записи','Recording failed');}};
      rec.onstop=async()=>{
        if(revision!==rev)return;
        release();
        const type=mime.split(';')[0];
        const blob=new Blob(chunks,{type});
        if(blob.size<16||blob.size>131072){
          clear();status.textContent=t('Попробуйте более короткую запись.','Try a shorter recording.');return;
        }
        const bytes=new Uint8Array(await blob.arrayBuffer());
        if(rev!==revision)return;
        let binary='';
        for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        draft={nonce:crypto.randomUUID(),mime:type,data:btoa(binary)};
        url=URL.createObjectURL(blob);preview.src=url;
        status.textContent=t('Прослушайте перед отправкой','Preview before sending');
        bar.replaceChildren(status,preview,cancel,post);
        bar.scrollIntoView({block:'nearest'});
      };
      rec.start();
      const started=Date.now();
      bar.replaceChildren(stop,status,cancel);
      const tick=()=>{
        const seconds=Math.floor((Date.now()-started)/1000);
        status.textContent='●  0:'+String(seconds).padStart(2,'0')+' / 0:30';
        if(seconds>=30&&rec.state==='recording')rec.stop();
      };
      tick();timer=setInterval(tick,250);
    }catch{
      if(revision!==rev)return;
      clear();
      status.textContent=t('Не удалось включить микрофон. Проверьте разрешение.','Check your microphone permission.');
    }
  }
  async function submit(){
    if(!draft||bar.inert)return;
    const rev=revision;bar.inert=true;preview.pause();
    try{
      await send(draft);
      if(revision===rev)clear();
    }catch(e){
      if(revision===rev){
        bar.inert=false;
        status.textContent=e?.code==='P0429'?t('Достигнут лимит загрузки.','Upload limit reached.'):
          t('Не удалось отправить. Попробуйте ещё раз.','Could not send. Try again.');
      }
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&recorder?.state==='recording')recorder.stop();
  });
  window.addEventListener('pagehide',clear);
  form.append(bar);localize();clear();
  return {clear,localize};
}
