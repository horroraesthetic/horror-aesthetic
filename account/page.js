import {element, filmName, filmPoster, loadFilmIndex, reviewURL} from '../similar-films.js?v=4';
import {createFinder} from '../film-finder.js?v=1';
import {listLink, makeShareToken, readLists} from '../film-list-store.js?v=2';
import * as account from './sync.js?v=1';
import {profileArt, showImage, themes} from './profile-art.js?v=1';
import {createInbox} from './inbox.js?v=1';

const root = document.documentElement;
const byId = id => document.getElementById(id);
const languages = document.querySelectorAll('[data-language]');
const signin = byId('acc-signin');
const profile = byId('acc-profile');
const status = byId('acc-status');
const profileStatus = byId('acc-profile-status');
const here = new URL('./', import.meta.url);
const params = new URL(location.href).searchParams;
const publicHandle = params.get('u');
const creatorRequested = params.get('creator') === '1';
const isPublicView = creatorRequested || publicHandle !== null;
const inboxRequested = !isPublicView && params.get('messages') === '1';
const validHandle = /^[a-z0-9_]{3,24}$/;
const target = params.get('to')?.toLowerCase().replace(/^@/, '') || '';
const fromApp = params.get('from') === 'app' || navigator.userAgent.includes('HorrorAestheticApp');
let language = 'ru';
let client;
let filmIndex = new Map();
let displayedOwner;
let favorites = [];
let reviews = [];
let listIds = new Set();
let publishedLists = [];
let publicData;
let socialAvailable = false;
let profileRead = 0;

try { if (localStorage.getItem('ha-lang') === 'en') language = 'en'; } catch (_) {}
const t = (ru, en) => language === 'ru' ? ru : en;
const failure = () => t('Не удалось выполнить действие. Проверьте соединение и попробуйте ещё раз.',
  'The action failed. Check your connection and try again.');
const titleOf = id => filmIndex.has(id) ? filmName(filmIndex.get(id), language) : id;
const profileURL = handle => {
  const url = new URL(here);
  url.searchParams.set('u', handle);
  return url;
};

const art = profileArt(() => account.user?.id, t);
const inbox = inboxRequested ? createInbox({
  ownerID:() => account.user?.id, translate:t, profileURL,
  recipient:validHandle.test(target) ? target : null,
}) : null;
const themeOf = value => Object.hasOwn(themes, value) ? value : 'crimson';
const themeField = byId('acc-theme');
function renderThemeChoices(value = themeField.value) {
  themeField.replaceChildren(...Object.entries(themes).map(([id, names]) => new Option(t(...names), id)));
  themeField.value = themeOf(value);
  byId('acc-art-preview').dataset.theme = themeField.value;
}
themeField.addEventListener('change', () => { byId('acc-art-preview').dataset.theme = themeField.value; });

const socialProfileFields = 'handle,display_name,is_public,favorites,reviews,lists,bio,profile_theme,allow_messages';
const classicProfileFields = 'handle,display_name,is_public,favorites,reviews,lists';

function button(text, fn) {
  const control = element('button', 'ha-similar-action', text);
  control.type = 'button';
  control.addEventListener('click', fn);
  return control;
}

function filmPicker(label, add, excluded) {
  const group = element('div');
  const field = element('label', '', label);
  const input = element('input');
  input.type = 'search';
  input.autocomplete = 'off';
  input.maxLength = 100;
  field.append(input);
  const results = element('div', 'acc-actions');
  const find = createFinder(filmIndex);
  input.addEventListener('input', () => {
    const matches = input.value.trim() ? find({query:input.value}).filter(film => !excluded.includes(film.id)).slice(0, 6) : [];
    results.replaceChildren(...matches.map(film => button(titleOf(film.id) + ' (' + film.year + ')', () => add(film.id))));
  });
  input.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
  group.append(field, results);
  return group;
}

function renderFavorites() {
  const row = element('div', 'acc-picks');
  for (const id of favorites) {
    const chip = element('span', 'acc-pick', titleOf(id));
    const remove = button('×', () => { favorites = favorites.filter(value => value !== id); renderFavorites(); });
    remove.setAttribute('aria-label', t('Убрать ', 'Remove ') + titleOf(id));
    chip.append(remove);
    row.append(chip);
  }
  const host = byId('acc-favorites');
  host.replaceChildren(row);
  if (favorites.length < 4) host.append(filmPicker(t('Добавить любимый фильм', 'Add a favorite film'), id => {
    favorites.push(id);
    renderFavorites();
  }, favorites));
}

function renderReviews() {
  const host = byId('acc-reviews');
  host.replaceChildren();
  for (const review of reviews) {
    const group = element('div', 'acc-review-edit');
    const label = element('label', '', titleOf(review.film));
    const text = element('textarea');
    text.maxLength = 1500;
    text.rows = 3;
    text.value = review.body;
    text.addEventListener('input', () => { review.body = text.value; });
    label.append(text);
    group.append(label, button(t('Убрать отзыв', 'Remove review'), () => {
      reviews = reviews.filter(item => item !== review);
      renderReviews();
    }));
    host.append(group);
  }
  if (reviews.length < 3) host.append(filmPicker(t('Добавить отзыв о фильме', 'Add a film review'), id => {
    reviews.unshift({film:id, body:''});
    renderReviews();
    host.querySelector('textarea').focus();
  }, reviews.map(review => review.film)));
}

function profileLists() {
  const lists = new Map(publishedLists.map(list => [list.id, list]));
  for (const list of readLists()) lists.set(list.id, list);
  return [...lists.values()];
}

function renderLists() {
  const host = byId('acc-lists');
  const lists = profileLists();
  host.replaceChildren(...lists.map(list => {
    const choice = element('label', 'acc-check');
    const input = element('input');
    input.type = 'checkbox';
    input.checked = listIds.has(list.id);
    input.addEventListener('change', () => {
      if (!input.checked) listIds.delete(list.id);
      else if (listIds.size < 3) listIds.add(list.id);
      else input.checked = false;
    });
    choice.append(input, element('span', '', list.name));
    return choice;
  }));
  if (!lists.length) host.append(element('p', 'acc-help', t('Создайте список, чтобы добавить его в профиль.', 'Create a list to feature it here.')));
}

function setSyncStatus() {
  byId('acc-sync-status').textContent = ({
    idle:t('Синхронизация ожидает запуска.', 'Waiting to sync.'),
    syncing:t('Синхронизируем дневник и списки…', 'Syncing your diary and lists…'),
    synced:t('Дневник и списки синхронизированы.', 'Diary and lists synced.'),
    offline:t('Изменения хранятся на устройстве до подключения.', 'Changes are saved on this device until you reconnect.'),
    error:t('Синхронизация прервалась. Можно повторить.', 'Sync paused. Try again.'),
  })[account.syncStatus];
}
document.addEventListener('ha-account-status', setSyncStatus);
document.addEventListener('ha-account-data', event => { if (event.detail.lists && !profile.hidden) renderLists(); });

function showPublicLink(handle) {
  const link = byId('acc-public-link');
  link.hidden = !handle;
  byId('acc-copy-profile').hidden = !handle;
  byId('acc-share-url').hidden = true;
  if (handle) link.href = profileURL(handle);
}
byId('acc-copy-profile').addEventListener('click', async () => {
  const field = byId('acc-share-url');
  field.value = byId('acc-public-link').href;
  try {
    await navigator.clipboard.writeText(field.value);
    profileStatus.textContent = t('Ссылка скопирована.', 'Link copied.');
  } catch (_) {
    field.hidden = false;
    field.focus();
    field.select();
  }
});

async function memberView() {
  const user = account.user;
  byId('acc-auth').hidden = !!user;
  byId('acc-recovery').hidden = !account.recovering;
  byId('acc-member').hidden = !user || account.recovering || inboxRequested;
  if (!user || account.recovering) {
    displayedOwner = null;
    profileRead++;
    profile.hidden = true;
    art.load(client);
    await inbox?.show(client);
    return;
  }
  if (inbox) {
    await inbox.show(client, user.id);
    return;
  }
  byId('acc-member-email').textContent = user.email || t('Мой аккаунт', 'My account');
  byId('acc-transfer').hidden = !account.hasGuestData();
  setSyncStatus();
  if (displayedOwner === user.id) return;
  displayedOwner = user.id;
  profile.hidden = true;
  art.load(client);
  const reading = ++profileRead;
  const [extended, media] = await Promise.all([
    client.from('account_profiles').select(socialProfileFields).eq('user_id', user.id).maybeSingle(),
    client.rpc('read_my_profile_art'),
  ]);
  let result = extended;
  if (extended.error?.code === '42703') {
    result = await client.from('account_profiles').select(classicProfileFields).eq('user_id', user.id).maybeSingle();
  }
  if (reading !== profileRead || account.user?.id !== user.id) return;
  if (result.error) {
    displayedOwner = null;
    status.textContent = failure();
    return;
  }
  const data = result.data;
  profile.reset();
  profile.elements.display_name.value = data?.display_name || '';
  profile.elements.handle.value = data?.handle || '';
  profile.elements.is_public.checked = !!data?.is_public;
  socialAvailable = !extended.error;
  profile.elements.bio.value = data?.bio || '';
  profile.elements.allow_messages.checked = !!data?.allow_messages;
  renderThemeChoices(data?.profile_theme);
  byId('acc-appearance').hidden = byId('acc-allow-messages').hidden = byId('acc-message-help').hidden = !socialAvailable;
  art.load(client, user.id, media.error ? null : media.data);
  if (socialAvailable && media.error) byId('acc-art-status').textContent =
    t('Загрузка изображений сейчас недоступна.', 'Image uploads are currently unavailable.');
  favorites = (data?.favorites || []).filter(id => typeof id === 'string').slice(0, 4);
  reviews = (data?.reviews || []).filter(item => typeof item?.film === 'string' && typeof item?.body === 'string').slice(0, 3);
  publishedLists = (data?.lists || []).filter(list => typeof list?.id === 'string');
  listIds = new Set(publishedLists.map(list => list.id));
  showPublicLink(data?.is_public ? data.handle : '');
  profileStatus.textContent = '';
  renderFavorites();
  renderReviews();
  renderLists();
  profile.hidden = false;
}

profile.addEventListener('submit', async event => {
  event.preventDefault();
  const user = account.user;
  if (!user) return;
  const fields = profile.elements;
  const handle = fields.handle.value.trim();
  const name = fields.display_name.value.trim();
  if (fields.is_public.checked && (!handle || !name)) {
    profileStatus.textContent = t('Для публикации заполните имя и имя для ссылки.', 'Enter a display name and handle before publishing.');
    return;
  }
  const data = {
    user_id:user.id, handle:handle || null, display_name:name, is_public:fields.is_public.checked,
    favorites, reviews:reviews.filter(review => review.body.trim()),
    lists:profileLists().filter(list => listIds.has(list.id)).slice(0, 3)
      .map(({id, name, films}) => ({id, name, films})),
  };
  if (socialAvailable) Object.assign(data, {
    bio:fields.bio.value.trim(),
    profile_theme:themeOf(fields.profile_theme.value),
    allow_messages:fields.allow_messages.checked,
  });
  const submit = profile.querySelector('[type=submit]');
  submit.disabled = true;
  profileStatus.textContent = '';
  try {
    const result = await client.from('account_profiles').upsert(data, {onConflict:'user_id'});
    if (result.error) {
      profileStatus.textContent = result.error.code === '23505' ?
        t('Это имя для ссылки уже занято.', 'That profile handle is taken.') : failure();
      return;
    }
    if (account.user?.id !== user.id) return;
    publishedLists = data.lists;
    showPublicLink(data.is_public ? data.handle : '');
    profileStatus.textContent = data.is_public ?
      t('Профиль опубликован.', 'Profile published.') : t('Профиль сохранён и закрыт.', 'Private profile saved.');
  } catch (_) { profileStatus.textContent = failure(); }
  finally { submit.disabled = false; }
});

async function authAction(action, operation) {
  action.disabled = true;
  status.textContent = '';
  try { await operation(); }
  catch (_) { status.textContent = failure(); }
  finally { action.disabled = false; }
}

signin.addEventListener('submit', event => {
  event.preventDefault();
  authAction(signin.querySelector('[type=submit]'), async () => {
    const result = await client.auth.signInWithPassword({
      email:signin.elements.email.value.trim(),password:signin.elements.password.value,
    });
    if (result.error) {
      status.textContent = result.error.code === 'email_not_confirmed' ?
        t('Подтвердите почту по письму и войдите снова.', 'Confirm your email and sign in again.') :
        t('Вход не выполнен. Проверьте почту и пароль.', 'Could not sign in. Check your email and password.');
    } else signin.reset();
  });
});
byId('acc-signup').addEventListener('click', event => {
  if (!signin.reportValidity()) return;
  if (signin.elements.password.value.length < 8) {
    status.textContent = t('Пароль должен содержать не меньше 8 символов.', 'Use a password of at least 8 characters.');
    return;
  }
  authAction(event.currentTarget, async () => {
    const result = await client.auth.signUp({
      email:signin.elements.email.value.trim(), password:signin.elements.password.value,
      options:{emailRedirectTo:here.href},
    });
    if (result.error) throw result.error;
    signin.reset();
    if (!result.data.session) status.textContent =
      t('Если регистрация доступна, на почту придёт письмо с подтверждением.', 'Check your email for a confirmation link.');
  });
});
byId('acc-reset').addEventListener('click', event => {
  if (!signin.elements.email.reportValidity()) return;
  authAction(event.currentTarget, async () => {
    const result = await client.auth.resetPasswordForEmail(signin.elements.email.value.trim(), {redirectTo:here.href});
    if (result.error) throw result.error;
    status.textContent = t('Проверьте почту. Для этого адреса будет отправлена ссылка для восстановления.',
      'Check your email for a password reset link.');
  });
});
byId('acc-new-password').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  authAction(form.querySelector('[type=submit]'), async () => {
    const result = await client.auth.updateUser({password:form.elements.password.value});
    if (result.error) throw result.error;
    form.reset();
    account.finishRecovery();
    await memberView();
    status.textContent = t('Пароль сохранён.', 'Password saved.');
  });
});
byId('acc-sync').addEventListener('click', event => authAction(event.currentTarget, account.syncNow));
byId('acc-transfer').addEventListener('click', event => authAction(event.currentTarget, async () => {
  await account.importGuest();
  status.textContent = t('Записи с устройства добавлены в аккаунт.', 'Device entries were added to your account.');
}));
byId('acc-signout').addEventListener('click', event => authAction(event.currentTarget, account.signOut));

function section(title, content) {
  const panel = element('section', 'acc-panel');
  panel.append(element('h2', '', title), content);
  return panel;
}

async function publicView(data) {
  const host = byId('acc-public');
  const panels = [];
  if (!data) {
    status.textContent = t('Публичный профиль недоступен.', 'This public profile is unavailable.');
    return;
  }
  byId('acc-title').textContent = data.display_name;
  const isCreator = data.is_creator === true;
  const heading = byId('acc-heading');
  heading.classList.add('acc-public-heading');
  heading.classList.toggle('acc-creator-heading', isCreator);
  heading.classList.toggle('has-cover', !!data.art?.cover);
  heading.dataset.theme = themeOf(data.profile_theme);
  byId('acc-creator-mark').hidden = !isCreator;
  const handle = byId('acc-creator-handle');
  handle.hidden = !data.handle;
  handle.textContent = data.handle ? `@${data.handle}` : '';
  const bio = byId('acc-bio');
  bio.textContent = data.bio || '';
  bio.hidden = !data.bio;
  byId('acc-public-cover').hidden = !data.art?.cover;
  showImage(client, byId('acc-cover'), data.art?.cover);
  showImage(client, byId('acc-avatar'), data.art?.avatar);
  const write = byId('acc-write');
  write.hidden = data.allow_messages !== true || !validHandle.test(data.handle || '');
  if (!write.hidden) {
    const url = new URL(byId('acc-nav-messages').href);
    url.searchParams.set('to', data.handle);
    write.href = url;
  }
  const known = (data.favorites || []).filter(id => filmIndex.has(id));
  if (known.length) {
    const picks = element('ul', 'acc-content');
    for (const id of known) {
      const row = element('li');
      const link = element('a');
      link.href = reviewURL(id);
      link.append(filmPoster(filmIndex.get(id)), element('strong', '', titleOf(id)));
      row.append(link);
      picks.append(row);
    }
    panels.push(section(t('Любимые хорроры', 'Favorite horror films'), picks));
  }
  const reviews = element('div');
  for (const review of data.reviews || []) {
    if (!filmIndex.has(review?.film) || typeof review?.body !== 'string') continue;
    const item = element('article', 'acc-review');
    const title = element('h3');
    const link = element('a', '', titleOf(review.film));
    link.href = reviewURL(review.film);
    title.append(link);
    item.append(title, element('p', '', review.body));
    reviews.append(item);
  }
  if (reviews.childElementCount) panels.push(section(t('Последние отзывы', 'Recent reviews'), reviews));
  const links = element('div', 'acc-actions');
  for (const list of data.lists || []) {
    if (!Array.isArray(list?.films) || typeof list?.name !== 'string') continue;
    try {
      const token = await makeShareToken(list);
      const link = element('a', 'ha-similar-open-review', list.name);
      link.href = listLink({shared:token});
      links.append(link);
    } catch (_) {}
  }
  if (links.childElementCount) panels.push(section(t('Подборки', 'Lists'), links));
  host.replaceChildren(...panels);
  host.hidden = false;
}

function localize() {
  root.lang = language;
  byId('acc-share-url').setAttribute('aria-label', t('Ссылка на профиль', 'Profile link'));
  if (inboxRequested) byId('acc-title').textContent = t('Сообщения', 'Messages');
  for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.language === language));
}
for (const control of languages) control.addEventListener('click', () => {
  language = control.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  localize();
  inbox?.localize();
  if (publicData) publicView(publicData);
  else if (!profile.hidden) {
    renderFavorites();
    renderReviews();
    renderLists();
    renderThemeChoices();
    setSyncStatus();
  }
});

localize();
byId('acc-app').hidden = !fromApp;
if (fromApp) {
  byId('acc-nav-messages').href = '?messages=1&from=app';
  byId('acc-inbox-profile').href = '?from=app';
  byId('acc-inbox-from').disabled = false;
}
if (!account.configured) {
  status.textContent = t('Синхронизация появится после подключения сервера аккаунтов.', 'Sync will be available when the account server is connected.');
} else {
  try {
    [client, filmIndex] = await Promise.all([
      account.startAccount(), loadFilmIndex().catch(() => new Map()), window.HA_DIARY?.ready(),
    ]);
    if (isPublicView) {
      if (creatorRequested || validHandle.test(publicHandle)) {
        const result = await client.rpc('read_public_profile', {
          profile_handle: creatorRequested ? '@creator' : publicHandle,
        });
        if (result.error) throw result.error;
        publicData = result.data;
      }
      await publicView(publicData);
    } else {
      document.addEventListener('ha-account-session', () => { memberView().catch(() => { status.textContent = failure(); }); });
      await memberView();
    }
  } catch (_) { status.textContent = failure(); }
}
