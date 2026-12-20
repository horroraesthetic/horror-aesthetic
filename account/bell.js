import * as account from './sync.js?v=1';
import {sessionKey} from './sync-state.js?v=1';
import {getNews} from './notifications.js?v=2';

const app = !!document.querySelector('.ab-inner');
const before = document.getElementById(app ? 'ab-s' : 'ha-site-search');
const fromApp = app || navigator.userAgent.includes('HorrorAestheticApp') || new URL(location.href).searchParams.get('from')==='app';
const link = document.createElement('a');
link.className = 'ha-social-bell';
link.href = new URL('./?notifications=1'+(fromApp ? '&from=app' : ''), import.meta.url);
link.innerHTML = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a7 7 0 0 1 14 0c0 5 2 6 2 7H3c0-1 2-2 2-7M10 21h4"/></svg>';
const count = document.createElement('span');
count.setAttribute('aria-hidden','true');
const info = document.createElement('span');
info.className = 'ha-social-flash';
info.setAttribute('role','status');
link.append(count, info);
let client, owner, lastChecked, dismiss, news=[], newsAt=0, request=0, loading=false;
const t = (ru,en) => (document.documentElement.dataset.l || document.documentElement.lang).startsWith('en') ? en : ru;
const viewer = () => !account.recovering && account.user?.id;

function label(){
  const unread = count.hidden ? '' : ' · '+count.textContent;
  link.setAttribute('aria-label',t('Центр уведомлений','Notification center')+unread);
}
async function check(){
  if (!owner || owner!==viewer() || document.hidden || !navigator.onLine || loading) return;
  const revision=++request;
  loading=true;
  try {
    const [notices,updates] = await Promise.all([
      client.rpc('list_profile_notifications',{only_unread:true,before_at:null,before_key:null}),
      Date.now()-newsAt > 180000 ? getNews().catch(()=>null) : null,
    ]);
    if (revision!==request || owner!==viewer() || notices.error || !notices.data) return;
    if (updates) { news=updates; newsAt=Date.now(); }
    const result=notices.data;
    const seen=new Set(result.news_seen);
    const total=result.unread+news.filter(row=>!seen.has(row.event_key)).length;
    count.hidden=!total;
    count.textContent=total>99?'99+':String(total);
    label();
    if (lastChecked && result.items.some(item=>item.unread && Date.parse(item.event_at)>lastChecked)) {
      info.textContent=t('Новые уведомления','New notifications');
      clearTimeout(dismiss);
      dismiss=setTimeout(()=>{ info.textContent=''; },5000);
    }
    lastChecked=Date.parse(result.checked_at);
  } catch { /* Leave the link usable on a spotty connection. */ }
  finally { if (revision===request) loading=false; }
}
function reset(){
  if (!client || viewer()===owner) return;
  owner=viewer();
  ++request;
  loading=false;
  lastChecked=null;
  count.hidden=true;
  info.textContent='';
  link.remove();
  if (owner) { label(); before.before(link); check(); }
}
async function start(){
  if (!before || client) return;
  try {
    if (!localStorage.getItem(sessionKey)) return;
    client=await account.startAccount();
    if (!client) return;
    const style=document.createElement('link');
    style.rel='stylesheet';
    style.href=new URL('./bell.css?v=1',import.meta.url);
    document.head.append(style);
    document.addEventListener('ha-account-session',reset);
    document.addEventListener('visibilitychange',check);
    window.addEventListener('online',check);
    window.addEventListener('pageshow',check);
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-l']});
    setInterval(check,20000);
    reset();
  } catch { /* Guests can still use the full public site. */ }
}
window.addEventListener('storage',event=>{ if (event.key===sessionKey && !client) start(); });
start();
