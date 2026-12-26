import * as account from '../account/sync.js?v=1';
import {sessionKey} from '../account/sync-state.js?v=1';

const link=document.getElementById('pd-clubs')||document.getElementById('acc-nav-clubs');
if (link) {
  const count=document.createElement('span');
  count.className='cc-badge';
  count.hidden=true;
  link.append(count);
  let current=0,timer;
  async function check() {
    const stamp=++current;
    try {
      if(document.hidden||!localStorage.getItem(sessionKey))return;
      const client=await account.startAccount();
      const id=account.user?.id;
      if(!client||!id||account.recovering||stamp!==current)return;
      const {data,error}=await client.rpc('film_clubs',{op:'unread'});
      if (stamp!==current||id!==account.user?.id||error||!Number.isInteger(data))return;
      count.hidden=!data;
      count.textContent=data>99?'99+':String(data);
    } catch { /* Navigation stays available offline. */ }
  }
  function schedule() {
    ++current;
    clearTimeout(timer);
    timer=setTimeout(check,400);
  }
  document.addEventListener('ha-account-session',()=>{count.hidden=true;count.textContent='';schedule();});
  document.addEventListener('ha-club-seen',schedule);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pageshow',schedule);
  setInterval(check,45000);
  schedule();
}

// Presence is opt-in. Ask only for the public handles on this screen.
let pulseId=0,pulseTimer;
async function pulse(){
  const stamp=++pulseId;
  if(document.hidden)return;
  const nodes=[...document.querySelectorAll('[data-presence]')];
  let online=[];
  try{
    if(!localStorage.getItem(sessionKey))return;
    const client=await account.startAccount();
    if(!client||!account.user||account.recovering||stamp!==pulseId)return;
    const handles=[...new Set(nodes.map(n=>n.dataset.presence).filter(Boolean))].slice(0,100);
    const {data,error}=await client.rpc('social_media',{op:'pulse',args:{handles}});
    if(stamp!==pulseId||error||!Array.isArray(data?.online))return;
    online=data.online;
    document.dispatchEvent(new CustomEvent('ha-presence',{detail:!!data.enabled}));
  }catch{ /* Presence is optional. */ }
  finally{
    if(stamp===pulseId)for(const node of nodes){
      const on=online.includes(node.dataset.presence);
      node.classList.toggle('hs-here',on);
      if(on)node.title=document.documentElement.lang==='ru'?'В сети':'Online';
      else node.removeAttribute('title');
    }
  }
}
function queuePulse(){
  clearTimeout(pulseTimer);
  pulseTimer=setTimeout(pulse,500);
}
document.addEventListener('ha-account-session',()=>{pulseId++;queuePulse();});
document.addEventListener('ha-check-presence',queuePulse);
document.addEventListener('visibilitychange',queuePulse);
setInterval(pulse,45000);
queuePulse();
