const key = 'ha-user-film-lists-v1';
const maxBytes = 96 * 1024;
const slug = /^[a-z0-9_-]{1,100}$/;
const site = new URL('./', import.meta.url);
const storageKey = () => globalThis.HA_DIARY?.storageKey?.(key) || key;

function writeLists(lists) {
  localStorage.setItem(storageKey(), JSON.stringify(lists));
  document.dispatchEvent(new Event('ha-film-lists'));
}

function clean(value) {
  if (!value || typeof value.name !== 'string' || !Array.isArray(value.films)) throw new Error('Invalid list');
  const name = value.name.trim().slice(0, 80);
  if (!name) throw new Error('Missing list name');
  const description = typeof value.description === 'string' ? value.description.trim().slice(0, 300) : '';
  const films = [...new Set(value.films.filter(id => typeof id === 'string' && slug.test(id)))].slice(0, 1024);
  return {name, description, films};
}

export function readLists() {
  let values;
  try { values = JSON.parse(localStorage.getItem(storageKey()) || '[]'); } catch (_) { return []; }
  if (!Array.isArray(values)) return [];
  return values.flatMap(row => {
    try { return row && /^[a-f0-9]{24}$/.test(row.id) ? [{id:row.id, ...clean(row)}] : []; }
    catch (_) { return []; }
  });
}

export function createList(value) {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
  const list = {id, ...clean(value)};
  writeLists([list, ...readLists()]);
  return list;
}

export function updateList(id, change) {
  const lists = readLists();
  const position = lists.findIndex(list => list.id === id);
  if (position < 0) throw new Error('List not found');
  const value = change(lists[position]);
  const result = value && {id, ...clean(value)};
  if (result) lists[position] = result;
  else lists.splice(position, 1);
  writeLists(lists);
  return result;
}

export function addToList(id, filmId) {
  if (!slug.test(filmId)) throw new Error('Invalid film');
  return updateList(id, list => ({...list, films: [...list.films, filmId]}));
}

function encode(bytes) {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function decompress(bytes) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const parts = [];
  let size = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error('List too large');
    }
    parts.push(value);
  }
  return new Blob(parts).text();
}

export async function makeShareToken(list) {
  const {name, description, films} = clean(list);
  const serialized = new TextEncoder().encode(JSON.stringify([name, description, films]));
  if (serialized.length > maxBytes) throw new Error('List too large');
  if (typeof CompressionStream === 'function') {
    const packed = new Blob([serialized]).stream().pipeThrough(new CompressionStream('deflate'));
    const bytes = new Uint8Array(await new Response(packed).arrayBuffer());
    if (bytes.length < serialized.length) return 'z1-' + encode(bytes);
  }
  return 'v1-' + encode(serialized);
}

export async function readShareToken(token) {
  if (token.length > Math.ceil(maxBytes * 4 / 3) + 3 || !/^[vz]1-[A-Za-z0-9_-]+$/.test(token)) {
    throw new Error('Invalid link');
  }
  const binary = atob(token.slice(3).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  const text = token.startsWith('z') ? await decompress(bytes) : new TextDecoder().decode(bytes);
  const [name, description, films] = JSON.parse(text);
  return clean({name, description, films});
}

export function listLink(view = {}, app = false) {
  const url = new URL(app ? 'app/' : 'my-lists/', site);
  if (app) {
    url.hash = 'my-lists' + (view.shared ? '/share/' + view.shared : view.film ? '/add/' + view.film : view.id ? '/' + view.id : '');
  } else if (view.shared) url.hash = 'list=' + view.shared;
  else if (view.film) url.searchParams.set('film', view.film);
  else if (view.id) url.searchParams.set('list', view.id);
  return url;
}
