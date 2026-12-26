import {element, filmName, filmPoster, loadFilmIndex, reviewURL} from '../similar-films.js?v=4';
import {createFinder} from '../film-finder.js?v=1';
import {listLink, makeShareToken, readLists} from '../film-list-store.js?v=2';
import * as account from './sync.js?v=1';
import {profileArt, showImage, themes} from './profile-art.js?v=1';
import {createInbox} from './inbox.js?v=6';
import {initials, profileHandle} from './profile-labels.js?v=1';
import {createConnections, createSocialProfile} from './profile-connections.js?v=1';
import {createNotifications} from './notifications.js?v=2';
import {confirmedCreator} from './profile-verification.js?v=1';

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
const notificationsRequested = !isPublicView && !inboxRequested && params.get('notifications') === '1';
const connectionsRequested = !isPublicView && !inboxRequested && !notificationsRequested && params.get('connections') === '1';
const editorRequested = !isPublicView && !inboxRequested && !connectionsRequested && !notificationsRequested && params.get('edit') === '1';
const target = profileHandle(params.get('to'));
const conversation = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(params.get('peer') || '') ? params.get('peer').toLowerCase() : null;
const returnValue = params.get('return_profile');
const returnProfile = returnValue === '@creator' ? returnValue : profileHandle(returnValue);
const returnFilm = params.get('return_film') || '';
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
let ownData;
let shareURL = '';
let profileFilter = 'all';
let viewRender = 0;
let socialAvailable = false;
let directoryAvailable = false;
let profileRead = 0;

try { if (localStorage.getItem('ha-lang') === 'en') language = 'en'; } catch (_) {}
const t = (ru, en) => language === 'ru' ? ru : en;
const failure = () => t('Не удалось выполнить действие. Проверьте соединение и попробуйте ещё раз.',
  'The action failed. Check your connection and try again.');
const titleOf = id => filmIndex.has(id) ? filmName(filmIndex.get(id), language) : id;
const accountURL = (key, value) => {
  const url = new URL(here);
  if (key) url.searchParams.set(key, value);
  if (fromApp) url.searchParams.set('from', 'app');
  return url;
};
const profileURL = handle => accountURL('u', handle);
const ownerID = () => account.recovering ? undefined : account.user?.id;
function syncAndroidOwner() {
  window.HASocial?.postMessage(JSON.stringify({action:'sync',owner:account.user?.id || '',lang:language}));
}
const notifications = createNotifications({requested:notificationsRequested, translate:t, accountURL, ownerID});
const socialProfile = createSocialProfile({host:byId('acc-social-summary'), translate:t, accountURL, ownerID});
const connections = connectionsRequested ? createConnections({
  host:byId('acc-connections'), translate:t, accountURL, ownerID, initialTab:params.get('tab'),
}) : null;

function showUnread(hasUnread) {
  byId('acc-nav-indicator').hidden = !hasUnread;
}

async function refreshUnread() {
  const owner = account.user?.id;
  if (!owner || account.recovering) { showUnread(false); return; }
  if (inboxRequested || document.hidden) return;
  const {data, error} = await client.rpc('list_profile_threads', {page_offset:0}).select('unread').gt('unread', 0).limit(1);
  if (account.user?.id === owner && !account.recovering && !error) {
    showUnread(!!data?.length);
  }
}

const art = profileArt(() => account.user?.id, t);
const inbox = inboxRequested ? createInbox({
  ownerID:() => account.user?.id, translate:t, profileURL,
  recipient:target, conversation, showUnread,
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
const directorySetting = byId('acc-directory-setting');
const directoryField = profile.elements.show_in_directory;
function syncDirectoryChoice() {
  directoryField.disabled = !profile.elements.is_public.checked;
}
profile.elements.is_public.addEventListener('change', syncDirectoryChoice);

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
  byId('acc-member').hidden = !user || account.recovering || inboxRequested || connectionsRequested || notificationsRequested;
  if (!user || account.recovering) {
    displayedOwner = null;
    ownData = null;
    profileRead++;
    profile.reset();
    profile.hidden = true;
    art.load(client);
    clearProfileView();
    connections?.show(client);
    await inbox?.show(client);
    return;
  }
  if (inbox) {
    await inbox.show(client, user.id);
    return;
  }
  if (connections) {
    connections.show(client, user.id);
    return;
  }
  if (notificationsRequested) return;
  if (!editorRequested && params.get('return_vote') === '1') {
    const vote = new URL('../vote/', here);
    if (fromApp) vote.searchParams.set('from','app');
    if (/^#[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(location.hash)) vote.hash = location.hash;
    location.replace(vote);
    return;
  }
  if (!editorRequested && params.get('return_clubs') === '1') {
    const url = new URL('../profiles/?view=clubs',here);
    const club=params.get('club');
    if (/^[a-z0-9-]{1,36}$/.test(club||'')) url.searchParams.set('club',club);
    if (fromApp) url.searchParams.set('from','app');
    location.replace(url);
    return;
  }
  if (!editorRequested && params.get('return_feed') === '1') {
    const feed = new URL('../profiles/?view=feed', here);
    if (fromApp) feed.searchParams.set('from','app');
    const post = params.get('post');
    if (/^[1-9][0-9]{0,17}$/.test(post)) feed.searchParams.set('post',post);
    const discussionFilm = params.get('film');
    if (/^[a-z0-9_-]{1,120}$/.test(discussionFilm || '')) feed.searchParams.set('film',discussionFilm);
    const author = profileHandle(params.get('author'));
    if (author) feed.searchParams.set('author',author);
    const scope = params.get('scope');
    if (['mine','following','picks'].includes(scope)) feed.searchParams.set('scope',scope);
    location.replace(feed);
    return;
  }
  if (returnProfile && !editorRequested) {
    location.replace(returnProfile === '@creator' ? accountURL('creator', '1') : profileURL(returnProfile));
    return;
  }
  if (!editorRequested && /^[a-z0-9_-]{1,120}$/.test(returnFilm)) {
    const url = new URL('../film-reviews/', here);
    url.searchParams.set('film',returnFilm);
    url.searchParams.set('write','1');
    if (fromApp) url.searchParams.set('from','app');
    location.replace(url);
    return;
  }
  byId('acc-member-email').textContent = user.email || t('Мой аккаунт', 'My account');
  byId('acc-transfer').hidden = !account.hasGuestData();
  setSyncStatus();
  if (displayedOwner === user.id) return;
  displayedOwner = user.id;
  profile.hidden = true;
  art.load(client);
  ownData = null;
  clearProfileView();
  const reading = ++profileRead;
  const readProfile = fields => client.from('account_profiles').select(fields).eq('user_id', user.id).maybeSingle();
  const [extended, media] = await Promise.all([
    readProfile(socialProfileFields + ',show_in_directory'),
    client.rpc('read_my_profile_art'),
  ]);
  let social = extended;
  if (extended.error?.code === '42703') social = await readProfile(socialProfileFields);
  const result = social.error?.code === '42703' ? await readProfile(classicProfileFields) : social;
  if (reading !== profileRead || account.user?.id !== user.id) return;
  if (result.error) {
    displayedOwner = null;
    status.textContent = failure();
    return;
  }
  const data = result.data;
  if (!editorRequested) {
    ownData = {...data, art:media.error ? null : media.data};
    await profileView(ownData, true);
    const creator = await confirmedCreator(client, data);
    if (creator && reading === profileRead && account.user?.id === user.id) {
      ownData.is_creator = true;
      renderIdentity(ownData, true);
    }
    return;
  }
  profile.reset();
  profile.elements.display_name.value = data?.display_name || '';
  profile.elements.handle.value = data?.handle || '';
  profile.elements.is_public.checked = !!data?.is_public;
  socialAvailable = !social.error;
  directoryAvailable = !extended.error;
  directorySetting.hidden = !directoryAvailable;
  directoryField.checked = data?.show_in_directory === true;
  syncDirectoryChoice();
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
  if (directoryAvailable && location.hash === '#acc-directory-setting') directorySetting.scrollIntoView({block:'center'});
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
  if (directoryAvailable) data.show_in_directory = data.is_public && directoryField.checked;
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
    if (directoryAvailable) directoryField.checked = data.show_in_directory;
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
      options:{emailRedirectTo:here.href, data:{community_profile:signin.elements.join_community.checked}},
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

const heading = byId('acc-heading');
const title = byId('acc-title');
const verifiedBadge = byId('acc-verified-badge');
const profileSections = byId('acc-public');
const profileFilters = byId('acc-public-filters');
const shareControl = byId('acc-share');
const shareStatus = byId('acc-share-status');
const shareField = byId('acc-profile-url');

function pageTitle() {
  if (isPublicView) return t('Профиль', 'Profile');
  return inboxRequested ? t('Сообщения', 'Messages') :
    notificationsRequested ? t('Уведомления', 'Notifications') :
    connectionsRequested ? t('Связи', 'Connections') :
    editorRequested ? t('Редактировать профиль', 'Edit profile') : t('Мой профиль', 'My profile');
}

function clearProfileView() {
  socialProfile.hide();
  viewRender++;
  profileFilter = 'all';
  shareURL = '';
  shareStatus.textContent = '';
  shareField.hidden = true;
  shareField.value = '';
  profileSections.hidden = true;
  profileFilters.replaceChildren();
  byId('acc-public-content').replaceChildren();
  heading.classList.remove('acc-public-heading', 'acc-creator-heading');
  delete heading.dataset.theme;
  title.textContent = pageTitle();
  verifiedBadge.hidden = true;
  for (const id of ['acc-public-cover','acc-avatar-frame','acc-creator-mark','acc-creator-handle','acc-visibility',
    'acc-bio','acc-write','acc-posts','acc-edit-link','acc-share']) byId(id).hidden = true;
  showImage(client, byId('acc-cover'), '');
  showImage(client, byId('acc-avatar'), '');
}

function renderIdentity(data, own) {
  const name = data.display_name || t('Мой профиль', 'My profile');
  title.textContent = name;
  heading.classList.add('acc-public-heading');
  heading.classList.toggle('acc-creator-heading', data.is_creator === true);
  verifiedBadge.hidden = data.is_creator !== true;
  verifiedBadge.title = t('Верифицированный пользователь', 'Verified user');
  verifiedBadge.setAttribute('aria-label', verifiedBadge.title);
  heading.dataset.theme = themeOf(data.profile_theme);
  byId('acc-creator-mark').hidden = data.is_creator !== true;
  const handle = byId('acc-creator-handle');
  handle.hidden = !data.handle;
  handle.textContent = data.handle ? `@${data.handle}` : '';
  const visibility = byId('acc-visibility');
  visibility.hidden = !own;
  visibility.dataset.public = String(!!data.is_public);
  visibility.textContent = data.is_public ? t('Публичный профиль', 'Public profile') : t('Закрытый профиль', 'Private profile');
  const bio = byId('acc-bio');
  bio.textContent = data.bio || '';
  bio.hidden = !data.bio;
  byId('acc-public-cover').hidden = false;
  byId('acc-avatar-frame').hidden = false;
  byId('acc-avatar-initials').textContent = initials(data.display_name);
  showImage(client, byId('acc-cover'), data.art?.cover);
  showImage(client, byId('acc-avatar'), data.art?.avatar);

  const write = byId('acc-write');
  write.hidden = own || data.allow_messages !== true || !profileHandle(data.handle);
  if (!write.hidden) {
    const url = accountURL('messages', '1');
    url.searchParams.set('to', data.handle);
    write.href = url;
  }
  const posts = byId('acc-posts');
  posts.hidden = !own && !profileHandle(data.handle);
  const channel = new URL('../profiles/', here);
  channel.searchParams.set('view','feed');
  channel.searchParams.set(own ? 'scope' : 'author',own ? 'mine' : data.handle);
  if (fromApp) channel.searchParams.set('from','app');
  posts.href = channel;
  byId('acc-edit-link').hidden = !own;
  shareURL = own && !data.is_public ? '' : data.is_creator ? accountURL('creator', '1').href :
    data.handle ? profileURL(data.handle).href : '';
  if (shareURL && fromApp) {
    const link = new URL(shareURL);
    link.searchParams.delete('from');
    shareURL = link.href;
  }
  shareControl.hidden = !shareURL;
}

shareControl.addEventListener('click', async () => {
  if (!shareURL) return;
  shareStatus.textContent = '';
  shareField.hidden = true;
  try {
    if (navigator.share) {
      try {
        await navigator.share({title:title.textContent, url:shareURL});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(shareURL);
    shareStatus.textContent = t('Ссылка скопирована.', 'Link copied.');
  } catch (_) {
    shareField.value = shareURL;
    shareField.hidden = false;
    shareField.focus();
    shareField.select();
  }
});

function section(kind, title, content) {
  const panel = element('section', 'acc-panel acc-profile-panel');
  panel.dataset.profileSection = kind;
  panel.append(element('h2', '', title), content);
  return panel;
}

async function profileView(data, own = false) {
  if (!data) {
    status.textContent = t('Публичный профиль недоступен.', 'This public profile is unavailable.');
    return;
  }
  const revision = ++viewRender;
  renderIdentity(data, own);
  socialProfile.show(client, own ? null : creatorRequested ? '@creator' : data.handle);
  const panels = [];
  const favoriteTitle = t('Любимые хорроры', 'Favorite horror films');
  const favorites = element('ul', 'acc-content');
  for (const id of data.favorites || []) {
    const film = filmIndex.get(id);
    if (!film) continue;
    const row = element('li');
    const link = element('a');
    link.href = reviewURL(id);
    const poster = filmPoster(film);
    poster.setAttribute('aria-hidden', 'true');
    link.append(poster, element('strong', '', titleOf(id)), element('small', '', film.year));
    row.append(link);
    favorites.append(row);
  }
  if (favorites.childElementCount) panels.push(section('favorites', favoriteTitle, favorites));
  const reviews = element('div', 'acc-reviews-feed');
  for (const review of data.reviews || []) {
    const film = filmIndex.get(review?.film);
    if (!film || typeof review?.body !== 'string') continue;
    const item = element('article', 'acc-review');
    const head = element('div', 'acc-review-film');
    const link = element('a', 'acc-review-title', titleOf(review.film));
    link.href = reviewURL(review.film);
    const poster = filmPoster(film);
    poster.setAttribute('aria-hidden', 'true');
    head.append(poster, link);
    item.append(head, element('p', '', review.body));
    reviews.append(item);
  }
  if (reviews.childElementCount) panels.push(section('reviews', t('Отзывы', 'Reviews'), reviews));
  const lists = element('div', 'acc-profile-lists');
  for (const list of data.lists || []) {
    if (!Array.isArray(list?.films) || typeof list?.name !== 'string') continue;
    try {
      const token = await makeShareToken(list);
      const link = element('a', 'acc-profile-list');
      link.href = listLink({shared:token});
      const posters = element('div', 'acc-list-posters');
      posters.setAttribute('aria-hidden', 'true');
      for (const film of list.films.map(id => filmIndex.get(id)).filter(Boolean).slice(0, 3)) {
        posters.append(filmPoster(film));
      }
      const films = new Intl.NumberFormat(language).format(list.films.length);
      const count = t(`Фильмов · ${films}`, `Films · ${films}`);
      link.append(posters, element('strong', '', list.name), element('small', '', count));
      if (!posters.childElementCount) posters.hidden = true;
      lists.append(link);
    } catch (_) {}
  }
  if (revision !== viewRender) return;
  if (lists.childElementCount) panels.push(section('lists', t('Подборки', 'Lists'), lists));
  byId('acc-public-content').replaceChildren(...panels);
  if (!panels.length) {
    const text = own ? t('Добавь любимые фильмы, отзывы и подборки в редакторе профиля.',
      'Add favorite films, reviews and lists in the profile editor.') :
      t('Здесь пока нет избранных фильмов, отзывов или подборок.', 'There are no favorites, reviews or lists here yet.');
    byId('acc-public-content').append(element('p', 'acc-panel acc-empty-profile', text));
  }

  const filters = [
    ['all', t('Обзор', 'Overview')],
    ['favorites', t('Избранное', 'Favorites')],
    ['reviews', t('Отзывы', 'Reviews')],
    ['lists', t('Подборки', 'Lists')],
  ].filter(([key]) => key === 'all' || panels.some(panel => panel.dataset.profileSection === key));
  if (!filters.some(([key]) => key === profileFilter)) profileFilter = 'all';
  const controls = filters.map(([key, label]) => {
    const control = button(label, () => { profileFilter = key; applyFilter(); });
    control.dataset.profileFilter = key;
    return control;
  });
  function applyFilter() {
    byId('acc-public-content').dataset.filter = profileFilter;
    for (const control of controls) control.setAttribute('aria-pressed', String(control.dataset.profileFilter === profileFilter));
    for (const panel of panels) panel.hidden = profileFilter !== 'all' && panel.dataset.profileSection !== profileFilter;
  }
  profileFilters.setAttribute('aria-label', t('Разделы профиля', 'Profile sections'));
  profileFilters.replaceChildren(...controls);
  profileFilters.hidden = controls.length < 2;
  applyFilter();
  profileSections.hidden = false;
}

function localize() {
  root.lang = language;
  byId('acc-share-url').setAttribute('aria-label', t('Ссылка на профиль', 'Profile link'));
  shareField.setAttribute('aria-label', t('Ссылка на профиль', 'Profile link'));
  byId('acc-navigation').setAttribute('aria-label', t('Аккаунт', 'Account'));
  byId('acc-notice-filters').setAttribute('aria-label', t('Фильтр уведомлений', 'Notification filter'));
  title.textContent = pageTitle();
  for (const button of languages) button.setAttribute('aria-pressed', String(button.dataset.language === language));
}
for (const control of languages) control.addEventListener('click', () => {
  language = control.dataset.language;
  try { localStorage.setItem('ha-lang', language); } catch (_) {}
  localize();
  inbox?.localize();
  connections?.localize();
  notifications.localize();
  syncAndroidOwner();
  if (publicData) profileView(publicData);
  else if (ownData) profileView(ownData, true);
  else if (!profile.hidden) {
    renderFavorites();
    renderReviews();
    renderLists();
    renderThemeChoices();
    setSyncStatus();
  }
});

localize();
notifications.localize();
byId('acc-nav-profile').href = accountURL();
byId('acc-nav-messages').href = accountURL('messages', '1');
byId('acc-nav-notifications').href = accountURL('notifications', '1');
byId('acc-edit-link').href = accountURL('edit', '1');
byId('acc-app').hidden = !fromApp;
if (fromApp) {
  byId('acc-inbox-from').disabled = false;
  const directoryURL = new URL('../profiles/', import.meta.url);
  directoryURL.searchParams.set('from', 'app');
  byId('acc-nav-people').href = directoryURL;
  byId('acc-nav-clubs').href = '../profiles/?view=clubs&from=app';
  document.querySelector('.acc-find-people').href = directoryURL;
}
if (notificationsRequested) {
  byId('acc-nav-notifications').setAttribute('aria-current', 'page');
} else if (!isPublicView) {
  byId(inboxRequested ? 'acc-nav-messages' : 'acc-nav-profile').setAttribute('aria-current', 'page');
}
if (!account.configured) {
  status.textContent = t('Синхронизация появится после подключения сервера аккаунтов.', 'Sync will be available when the account server is connected.');
} else {
  try {
    [client, filmIndex] = await Promise.all([
      account.startAccount(), loadFilmIndex().catch(() => new Map()), window.HA_DIARY?.ready(),
    ]);
    const showNotifications = () => {
      notifications.show(client);
      syncAndroidOwner();
    };
    document.addEventListener('ha-account-session', showNotifications);
    showNotifications();
    if (isPublicView) {
      if (creatorRequested || profileHandle(publicHandle)) {
        const result = await client.rpc('read_public_profile', {
          profile_handle: creatorRequested ? '@creator' : profileHandle(publicHandle),
        });
        if (result.error) throw result.error;
        publicData = result.data;
      }
      await profileView(publicData);
      if (publicData) {
        document.addEventListener('ha-account-session', () => {
          socialProfile.show(client, creatorRequested ? '@creator' : publicData.handle);
        });
      }
    } else {
      document.addEventListener('ha-account-session', () => { memberView().catch(() => { status.textContent = failure(); }); });
      await memberView();
    }
    const checkUnread = () => refreshUnread().catch(() => {});
    document.addEventListener('ha-account-session', checkUnread);
    document.addEventListener('visibilitychange', checkUnread);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) socialProfile.refresh();
    });
    checkUnread();
  } catch (_) { status.textContent = failure(); }
}
