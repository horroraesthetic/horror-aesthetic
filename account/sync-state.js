export const diaryKey = 'ha-diary-v1';
export const listsKey = 'ha-user-film-lists-v1';
export const ownerKey = 'ha-account-owner-v1';
export const sessionKey = 'ha-account-auth-v1';

export const emptyState = () => ({diary:{}, lists:[]});
export const scopedKey = (key, owner) => owner ? key + ':' + owner : key;

export function readJSON(storage, key, fallback) {
  try { return JSON.parse(storage.getItem(key)) ?? fallback; }
  catch (_) { return fallback; }
}

export function readState(storage, owner) {
  const diary = readJSON(storage, scopedKey(diaryKey, owner), {});
  const lists = readJSON(storage, scopedKey(listsKey, owner), []);
  return {
    diary: diary && typeof diary === 'object' && !Array.isArray(diary) ? diary : {},
    lists: Array.isArray(lists) ? lists : [],
  };
}

export function equal(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && equal(a[key], b[key]));
}

function collection(base, local, remote) {
  if (!Array.isArray(local) || !Array.isArray(remote)) return local;
  const original = new Set(base || []);
  const onDevice = new Set(local);
  const onServer = new Set(remote);
  return [...new Set([...local, ...remote])].filter(value =>
    !original.has(value) || (onDevice.has(value) && onServer.has(value)));
}

function mergeFields(base, local, remote, collections) {
  const fields = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  return Object.fromEntries([...fields].map(key => {
    const before = base[key];
    const onDevice = local[key];
    const onServer = remote[key];
    const value = equal(onDevice, before) ? onServer : equal(onServer, before) ? onDevice :
      collections.includes(key) ? collection(before, onDevice, onServer) : onDevice;
    return [key, value];
  }).filter(([, value]) => value !== undefined));
}

function mergeRows(base, local, remote, reconcile) {
  const ids = new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base)]);
  return Object.fromEntries([...ids].flatMap(id => {
    const before = Object.hasOwn(base, id) ? base[id] : undefined;
    const onDevice = Object.hasOwn(local, id) ? local[id] : undefined;
    const onServer = Object.hasOwn(remote, id) ? remote[id] : undefined;
    const value = equal(onDevice, before) ? onServer : equal(onServer, before) ? onDevice :
      onDevice && onServer ? reconcile(before || {}, onDevice, onServer) : undefined;
    return value ? [[id, value]] : [];
  }));
}

function diaryEntry(base, local, remote) {
  const entry = mergeFields(base, local, remote, ['viewings', 'priorRatings']);
  // Watched and watchlist are a single choice. Keep the two flags together on concurrent edits.
  const source = !equal([base.w, base.wl], [local.w, local.wl]) ? local : remote;
  if (source.w !== undefined) entry.w = source.w;
  else delete entry.w;
  if (source.wl !== undefined) entry.wl = source.wl;
  else delete entry.wl;
  if (entry.w && Array.isArray(entry.viewings) && entry.viewings.length) {
    entry.w = [...entry.viewings, entry.w].filter(date => typeof date === 'string').sort().at(-1);
  }
  return entry;
}

const byListId = lists => Object.fromEntries(lists.filter(list => list && typeof list.id === 'string').map(list => [list.id, list]));

export function reconcile(base, local, remote) {
  const diary = mergeRows(base.diary, local.diary, remote.diary, diaryEntry);
  const lists = Object.values(mergeRows(byListId(base.lists), byListId(local.lists), byListId(remote.lists),
    (before, onDevice, onServer) => mergeFields(before, onDevice, onServer, ['films'])));
  return {diary, lists};
}

export function transferGuest(device, guest) {
  const transferred = reconcile(emptyState(), device, guest);
  for (const [id, entry] of Object.entries(transferred.diary)) {
    const notes = [device.diary[id]?.note, guest.diary[id]?.note].filter(note => typeof note === 'string' && note);
    if (notes.length === 2) {
      const [first, second] = notes;
      entry.note = first.includes(second) ? first : second.includes(first) ? second : first + '\n\n' + second;
    }
  }
  return transferred;
}
