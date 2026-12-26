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
