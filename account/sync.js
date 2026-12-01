import {projectURL, publishableKey} from './config.js?v=1';
import {diaryKey, listsKey, ownerKey, sessionKey, readJSON, readState, scopedKey, emptyState,
  equal, reconcile, transferGuest} from './sync-state.js?v=1';

const baseKey = 'ha-account-sync-base-v1';
const accountURL = new URL('./', import.meta.url);

function publicCredential() {
  if (publishableKey.startsWith('sb_publishable_')) return true;
  try {
    const payload = publishableKey.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'anon';
  } catch (_) { return false; }
}

export const configured = !!projectURL && publicCredential();
export let user = null;
export let syncStatus = 'idle';
export let recovering = false;
let startPromise;
let sdkPromise;
let client;
let running;
let timer;

function event(name, detail) {
  document.dispatchEvent(new CustomEvent(name, {detail}));
}

function setStatus(status) {
  syncStatus = status;
  event('ha-account-status', status);
}

function changeScope(next) {
  const previous = localStorage.getItem(ownerKey);
  const current = next?.id || null;
  const sessionChanged = (user?.id || null) !== current;
  user = next || null;
  if (current !== previous) {
    if (current) localStorage.setItem(ownerKey, current);
    else localStorage.removeItem(ownerKey);
    event('ha-account-data', {diary:true, lists:true, scope:true});
  }
  if (sessionChanged || recovering) event('ha-account-session', user);
}

function enableSDK() {
  sdkPromise ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('vendor/supabase-2.120.0.js', accountURL).href;
    script.onload = () => resolve(window.supabase);
    script.onerror = () => reject(new Error('Authentication client unavailable'));
    document.head.append(script);
  }).catch(error => { sdkPromise = null; throw error; });
  return sdkPromise;
}

export function startAccount() {
  if (!configured) return Promise.resolve(null);
  startPromise ||= (async () => {
    const sdk = await enableSDK();
    const url = new URL(projectURL);
    if (url.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(url.hostname)) throw new Error('HTTPS required');
    client = sdk.createClient(url.href, publishableKey, {
      auth:{storageKey:sessionKey, detectSessionInUrl:true, autoRefreshToken:true, persistSession:true},
    });
    client.auth.onAuthStateChange((kind, session) => setTimeout(() => {
      if (kind === 'PASSWORD_RECOVERY') recovering = true;
      if (kind === 'SIGNED_OUT') recovering = false;
      changeScope(session?.user);
      schedule();
    }, 0));
    const result = await client.auth.getSession();
    if (result.error) throw result.error;
    changeScope(result.data.session?.user);
    listen();
    schedule();
    return client;
  })().catch(error => { startPromise = null; throw error; });
  return startPromise;
}

function listen() {
  document.addEventListener('ha-diary', schedule);
  document.addEventListener('ha-film-lists', schedule);
  window.addEventListener('online', schedule);
  window.addEventListener('pageshow', schedule);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
  window.addEventListener('storage', change => {
    if (!user || ![scopedKey(diaryKey, user.id), scopedKey(listsKey, user.id)].includes(change.key)) return;
    if (change.key === scopedKey(listsKey, user.id)) event('ha-account-data', {lists:true});
    schedule();
  });
  setInterval(() => { if (!document.hidden) schedule(); }, 15000);
}

function schedule() {
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow().catch(() => {}); }, 450);
}

const stillActive = owner => user?.id === owner && localStorage.getItem(ownerKey) === owner;

function applyLocal(owner, state) {
  if (!stillActive(owner)) return;
  const before = readState(localStorage, owner);
  const diary = !equal(before.diary, state.diary);
  const lists = !equal(before.lists, state.lists);
  if (diary) localStorage.setItem(scopedKey(diaryKey, owner), JSON.stringify(state.diary));
  if (lists) localStorage.setItem(scopedKey(listsKey, owner), JSON.stringify(state.lists));
  if (diary || lists) event('ha-account-data', {diary, lists});
}

async function exchange(owner) {
  for (let attempt = 0; attempt < 4 && stillActive(owner); attempt++) {
    const read = await client.from('account_sync').select('revision,snapshot').eq('user_id', owner).maybeSingle();
    if (read.error) throw read.error;
    if (!stillActive(owner)) return;
    const remote = read.data?.snapshot || emptyState();
    const local = readState(localStorage, owner);
    const base = readJSON(localStorage, scopedKey(baseKey, owner), emptyState());
    const next = reconcile(base, local, remote);
    if (!equal(next, remote)) {
      const write = await client.rpc('save_account_snapshot', {
        expected_revision:read.data?.revision || 0, next_snapshot:next,
      });
      if (write.error) throw write.error;
      if (write.data === null) continue;
    }
    if (!stillActive(owner)) return;
    const live = readState(localStorage, owner);
    applyLocal(owner, reconcile(local, live, next));
    localStorage.setItem(scopedKey(baseKey, owner), JSON.stringify(next));
    if (!equal(live, local)) schedule();
    return;
  }
  if (stillActive(owner)) throw new Error('Concurrent changes');
}

export function syncNow() {
  const owner = user?.id;
  if (!owner || !client) return Promise.resolve();
  if (running?.owner === owner) return running.promise;
  if (navigator.onLine === false) {
    setStatus('offline');
    return Promise.reject(new Error('Offline'));
  }
  setStatus('syncing');
  const promise = (navigator.locks?.request('ha-account-sync-' + owner, () => exchange(owner)) || exchange(owner))
    .then(() => { if (stillActive(owner)) setStatus('synced'); })
    .catch(error => {
      if (stillActive(owner)) setStatus(navigator.onLine === false ? 'offline' : 'error');
      throw error;
    }).finally(() => { if (running?.promise === promise) running = null; });
  running = {owner, promise};
  return promise;
}

export function hasGuestData() {
  const guest = readState(localStorage);
  return !!(Object.keys(guest.diary).length || guest.lists.length);
}

export async function importGuest() {
  const owner = user?.id;
  if (!owner) throw new Error('Sign in required');
  applyLocal(owner, transferGuest(readState(localStorage, owner), readState(localStorage)));
  await syncNow();
}

export async function signOut() {
  const owner = user?.id;
  if (!owner) return;
  const pending = () => !equal(readState(localStorage, owner), readJSON(localStorage, scopedKey(baseKey, owner), emptyState()));
  if (pending()) await syncNow();
  if (pending()) throw new Error('Pending changes');
  const result = await client.auth.signOut({scope:'local'});
  if (result.error) throw result.error;
  for (const key of [diaryKey, listsKey, baseKey]) localStorage.removeItem(scopedKey(key, owner));
  changeScope(null);
}

export function finishRecovery() {
  recovering = false;
}
