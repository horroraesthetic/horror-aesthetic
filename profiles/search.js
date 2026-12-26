import {element} from '../similar-films.js?v=4';
import {initials} from '../account/profile-labels.js?v=1';
import {showImage, themes} from '../account/profile-art.js?v=1';
import {startAccount} from '../account/sync.js?v=1';
import {lookupProfiles, profilePageSize, profileQuery} from './search-api.js?v=1';

export function mountProfileSearch(host, {translate:t, initialQuery, queryChanged, fromApp = false}) {
  const form = element('form', 'pd-search-form');
  form.setAttribute('role', 'search');
  const label = element('label');
  label.htmlFor = 'profile-search-input';
  const field = element('input');
  field.type = 'search';
  field.id = label.htmlFor;
  field.maxLength = 80;
  field.autocomplete = 'off';
  field.spellcheck = false;
  const submit = element('button', 'ha-similar-action pd-primary');
  submit.type = 'submit';
  form.append(label, field, submit);

  const heading = element('h2', 'pd-results-title');
  heading.id = 'pd-results-title';
  const status = element('p', 'pd-status');
  status.setAttribute('role', 'status');
  const grid = element('ul', 'pd-grid');
  grid.setAttribute('aria-labelledby', heading.id);
  const more = element('button', 'ha-similar-action pd-more');
  more.type = 'button';
  host.replaceChildren(form, heading, status, grid, more);

  let query = profileQuery(initialQuery);
  let rows = [];
  let offset = 0;
  let mode = 'loading';
  let moreAvailable = false;
  let timer;
  let request;
  let accountClient;
  let artObserver;
  const ready = startAccount().catch(() => null);
  field.value = query;

  const urlFor = (key, value) => {
    const url = new URL('../account/', import.meta.url);
    url.searchParams.set(key, value);
    if (fromApp) url.searchParams.set('from', 'app');
    return url;
  };

  function card(row) {
    const item = element('li', 'pd-card');
    item.dataset.theme = Object.hasOwn(themes, row.profile_theme) ? row.profile_theme : 'crimson';
    const identity = element('a', 'pd-identity');
    identity.dataset.presence=row.handle;
    identity.href = row.is_creator === true ? urlFor('creator', '1') : urlFor('u', row.handle);
    const avatar = element('span', 'pd-avatar', initials(row.display_name));
    avatar.setAttribute('aria-hidden', 'true');
    if (row.avatar && accountClient) {
      const photo = element('img');
      photo.hidden = true;
      photo.alt = '';
      photo.width = 64;
      photo.height = 64;
      photo.dataset.profileAvatar = row.avatar;
      avatar.append(photo);
      if (artObserver) artObserver.observe(photo.parentElement);
      else showImage(accountClient, photo, row.avatar);
    }
    const identityText = element('span', 'pd-identity-copy');
    identityText.append(element('strong', '', row.display_name), element('span', 'pd-handle', '@' + row.handle));
    identity.append(avatar, identityText);
    item.append(identity);
    if (row.is_creator === true) {
      const badge = element('span','ha-verified-badge');
      badge.setAttribute('role','img');
      badge.setAttribute('aria-label', t('Подтверждённый профиль','Verified profile'));
      identityText.querySelector('strong').append(badge);
    }
    if (row.is_creator === true) item.append(element('span', 'pd-creator', t('Создатель сайта', 'Site creator')));
    if (row.bio) item.append(element('p', 'pd-bio', row.bio));
    const links = element('div','pd-card-links');
    const posts = element('a','ha-similar-open-review pd-write',t('Записи','Posts'));
    const feed = new URL('../profiles/?view=feed', import.meta.url);
    feed.searchParams.set('author',row.handle);
    if (fromApp) feed.searchParams.set('from','app');
    posts.href = feed;
    links.append(posts);
    if (row.allow_messages === true) {
      const write = element('a', 'ha-similar-open-review pd-write', t('Написать', 'Message'));
      const href = urlFor('messages', '1');
      href.searchParams.set('to', row.handle);
      write.href = href;
      write.setAttribute('aria-label', t('Написать · ', 'Message · ') + row.display_name);
      links.prepend(write);
    }
    item.append(links);
    return item;
  }

  function renderCards() {
    artObserver?.disconnect();
    for (const photo of grid.querySelectorAll('img')) showImage(accountClient, photo, '');
    const cards = rows.map(card);
    grid.replaceChildren(...cards);
    document.dispatchEvent(new Event('ha-check-presence'));
  }

  function renderStatus() {
    heading.textContent = query ? t('Результаты поиска', 'Search results') : t('Все профили', 'All profiles');
    grid.setAttribute('aria-busy', String(mode === 'loading'));
    more.hidden = mode !== 'error' && !moreAvailable;
    more.disabled = mode === 'loading';
    more.textContent = mode === 'error' ? t('Повторить', 'Try again') : t('Показать ещё', 'Show more');
    if (mode === 'loading') status.textContent = t('Загружаем профили…', 'Loading profiles…');
    else if (mode === 'error') status.textContent = t('Не удалось загрузить профили.', 'Could not load profiles.');
    else if (!rows.length) status.textContent = query ?
      t('По этому запросу профили не найдены.', 'No profiles match this search.') :
      t('В каталоге пока никого нет. Можно добавить свой профиль через настройки.', 'The directory is empty. You can list your profile in settings.');
    else status.textContent = (moreAvailable ? t('Показано профилей · ', 'Profiles shown · ') : t('Всего профилей · ', 'Profiles · ')) + rows.length;

  }

  async function load() {
    request?.abort();
    const current = new AbortController();
    request = current;
    mode = 'loading';
    renderStatus();
    try {
      accountClient = await ready;
      if (current.signal.aborted) return;
      if (!artObserver && 'IntersectionObserver' in window) {
        artObserver = new IntersectionObserver(entries => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const photo = entry.target.querySelector('img');
            artObserver.unobserve(entry.target);
            showImage(accountClient, photo, photo.dataset.profileAvatar);
          }
        }, {rootMargin:'160px'});
      }
      const result = await lookupProfiles(query, {offset, signal:current.signal, client:accountClient});
      if (current.signal.aborted) return;
      const seen = new Set(rows.map(row => row.handle));
      rows.push(...result.slice(0, profilePageSize).filter(row => !seen.has(row.handle)));
      offset += profilePageSize;
      moreAvailable = result.length > profilePageSize;
      mode = 'loaded';
      renderCards();
    } catch (_) {
      if (current.signal.aborted) return;
      mode = 'error';
    }
    if (!current.signal.aborted) renderStatus();
  }

  function setQuery(next, delay = 0) {
    clearTimeout(timer);
    request?.abort();
    query = profileQuery(next);
    queryChanged?.(query);
    rows = [];
    offset = 0;
    moreAvailable = false;
    mode = 'loading';
    renderCards();
    renderStatus();
    if (delay) timer = setTimeout(load, delay);
    else load();
  }

  document.addEventListener('ha-account-session', () => {
    if (accountClient) setQuery(field.value);
  });
  field.addEventListener('input', () => setQuery(field.value, 240));
  form.addEventListener('submit', event => { event.preventDefault(); setQuery(field.value); });
  more.addEventListener('click', load);

  function localize() {
    const name = t('Имя или @ник', 'Name or @handle');
    label.textContent = name;
    field.placeholder = t('Алёна или @night', 'Alice or @night');
    form.setAttribute('aria-label', t('Поиск профилей', 'Profile search'));
    submit.textContent = t('Найти', 'Search');
    renderCards();
    renderStatus();
  }
  localize();
  load();

  return {
    localize,
    focus() { field.focus(); },
    setQuery(value) {
      const next = profileQuery(value);
      if (next === query) return;
      field.value = next;
      setQuery(next);
    },
  };
}
