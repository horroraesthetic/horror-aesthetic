import {loadCatalogue} from './film-library.js?v=2';
import * as account from './account/sync.js?v=1';

const base = new URL('./', import.meta.url);
const pageSize = 20;
const inApp = () => navigator.userAgent.includes('HorrorAestheticApp') || new URL(location.href).searchParams.get('from') === 'app';
export const reviewLanguage = () => (document.documentElement.dataset.l || document.documentElement.lang || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';

export async function canonicalReviewFilm(id) {
  if (!/^[a-z0-9_-]{1,120}$/.test(id || '')) return null;
  const films = await loadCatalogue();
  return films.find(film => film.id === id) || films.find(film => film.review === id) || null;
}

function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, fn) {
  const control = el('button', text, 'vr-button');
  control.type = 'button';
  control.addEventListener('click', fn);
  return control;
}

export function mountViewerReviews(host, film, {fromApp = inApp(), startWriting = false} = {}) {
  const t = (ru, en) => reviewLanguage() === 'ru' ? ru : en;
  const controller = new AbortController();
  const live = () => host.isConnected && !controller.signal.aborted;
  const count = el('p', '', 'vr-status');
  count.setAttribute('role','status');
  const list = el('ol', '', 'vr-list');
  const tools = el('div', '', 'vr-tools');
  const editor = el('div');
  host.classList.add('vr-panel');
  let client;
  let error;
  let formMessage = '';
  let owner;
  let own;
  let entries = [];
  let writing = startWriting;
  let draft;
  let deleting = false;
  let loading = false;
  let saving = false;
  let more = false;
  let revision = 0;
  let loaded = false;
  const ownerId = () => account.recovering ? undefined : account.user?.id;
  const call = async (name, args) => {
    const result = await client.rpc(name, args);
    if (result.error) throw result.error;
    return result.data;
  };

  function profileLink(review, name) {
    if (!review.handle || !/^[a-z0-9_]{3,24}$/.test(review.handle)) return el('strong', name);
    const author = el('a', name);
    const url = new URL('account/', base);
    url.searchParams.set(review.is_creator ? 'creator' : 'u', review.is_creator ? '1' : review.handle);
    if (fromApp) url.searchParams.set('from','app');
    author.href = url;
    return author;
  }

  function reviewCard(review) {
    const item = el('li', '', 'vr-review');
    const heading = el('div', '', 'vr-byline');
    heading.append(profileLink(review, review.display_name || (review.handle && '@' + review.handle) || t('Зритель','Viewer')));
    if (review.stars) heading.append(el('span', '★ ' + new Intl.NumberFormat(reviewLanguage()).format(review.stars / 2) + ' / 5', 'vr-stars'));
    const date = new Date(review.published_at);
    if (Number.isFinite(date.valueOf())) {
      const time = el('time', new Intl.DateTimeFormat(reviewLanguage(), {dateStyle:'medium'}).format(date));
      time.dateTime = review.published_at;
      heading.append(time);
    }
    item.append(heading);
    const body = el('p', review.body, 'vr-body');
    if (review.spoiler) {
      const details = el('details', '', 'vr-spoiler');
      details.append(el('summary',t('Показать рецензию со спойлерами','Show review with spoilers')),body);
      item.append(details);
    } else item.append(body);
    return item;
  }

  function openEditor() {
    writing = true;
    deleting = false;
    formMessage = '';
    paint();
    editor.querySelector('textarea')?.focus();
  }

  function editorForm() {
    const saved = draft || own || {};
    const form = el('form', '', 'vr-form');
    const label = el('label',t('Твоя рецензия','Your review'));
    const body = el('textarea');
    body.name = 'body';
    body.required = true;
    body.maxLength = 4000;
    body.rows = 6;
    body.value = saved.body || '';
    label.append(body);
    const options = el('div', '', 'vr-options');
    const rating = el('label',t('Оценка','Rating'));
    const stars = el('select');
    stars.name = 'stars';
    stars.append(new Option(t('Без оценки','No rating'), ''));
    const format = new Intl.NumberFormat(reviewLanguage());
    for (let score = 10; score > 0; score--) stars.append(new Option(format.format(score / 2) + ' / 5', String(score)));
    stars.value = saved.stars == null ? '' : String(saved.stars);
    rating.append(stars);
    const spoiler = el('label', '', 'vr-check');
    const check = el('input');
    check.type = 'checkbox';
    check.name = 'spoiler';
    check.checked = !!saved.spoiler;
    spoiler.append(check, el('span',t('Есть спойлеры','Contains spoilers')));
    options.append(rating, spoiler);
    const actions = el('div', '', 'vr-tools');
    const publish = el('button', own ? t('Сохранить','Save changes') : t('Опубликовать','Publish review'), 'vr-button vr-primary');
    publish.type = 'submit';
    actions.append(publish, button(t('Отмена','Cancel'), () => {
      writing = false; draft = null; deleting = false; formMessage = ''; paint();
    }));
    if (own && deleting) {
      actions.append(button(t('Подтвердить удаление','Confirm removal'), () => save(true)));
    } else if (own) actions.append(button(t('Удалить рецензию','Remove review'), () => { deleting = true; paint(); }));
    form.append(label, options, actions);
    if (formMessage) {
      const status = el('p',formMessage,'vr-status');
      status.setAttribute('role','status');
      form.append(status);
    }
    const remember = () => { draft = {body:body.value, stars:stars.value ? Number(stars.value) : null, spoiler:check.checked}; };
    form.addEventListener('input', () => { body.setCustomValidity(''); remember(); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      remember();
      if (!draft.body.trim()) {
        body.setCustomValidity(t('Напиши текст рецензии.','Write your review text.'));
        body.reportValidity();
      } else save(false);
    });
    for (const control of form.elements) control.disabled = saving;
    return form;
  }

  function paint() {
    if (!live()) return;
    const title = el('h2',t('Рецензии зрителей','Viewer reviews'));
    host.replaceChildren(title, tools, editor, count, list);
    tools.replaceChildren();
    editor.replaceChildren();
    list.replaceChildren(...entries.map(reviewCard));
    if (!loaded || loading) count.textContent = t('Загружаем рецензии…','Loading reviews…');
    else if (error?.code === 'PGRST202') count.textContent = t('Рецензии зрителей подключаются.','Viewer reviews are being enabled.');
    else if (error) {
      count.textContent = t('Не удалось загрузить рецензии.','Could not load reviews.');
      tools.append(button(t('Повторить','Try again'), () => refresh()));
    } else if (!writing && formMessage) count.textContent = formMessage;
    else if (!entries.length) count.textContent = t('Пока нет рецензий. Поделись первым впечатлением.','No reviews yet. Share your first impression.');
    else count.textContent = writing ? '' : formMessage;
    if (loaded && !error) {
      if (owner && writing) editor.append(editorForm());
      else if (owner) tools.append(button(own ? t('Редактировать свою рецензию','Edit your review') : t('Написать рецензию','Write a review'), openEditor));
      else {
        const signIn = new URL('account/',base);
        signIn.searchParams.set('return_film',film.id);
        if (fromApp) signIn.searchParams.set('from','app');
        const link = el('a',t('Войти, чтобы написать рецензию','Sign in to write a review'),'vr-button');
        link.href = signIn;
        tools.append(link);
      }
      if (more && !loading) host.append(button(t('Показать ещё','Show more'), () => load(true)));
    }
  }

  async function load(append = false) {
    if (!live() || !client) return;
    const request = ++revision;
    loading = true;
    error = null;
    paint();
    try {
      const args = {film_key:film.id,before_id:append ? entries.at(-1)?.id : null};
      const data = await call('read_viewer_film_reviews', args);
      if (!live() || revision !== request || owner !== ownerId()) return;
      const page = data.items.slice(0,pageSize);
      entries = append ? entries.concat(page) : page;
      own = data.own_review;
      more = data.items.length > pageSize;
    } catch (failure) {
      if (revision === request) error = failure;
    } finally {
      if (revision === request) { loading = false; loaded = true; paint(); }
    }
  }

  async function save(remove) {
    if (!owner || owner !== ownerId() || saving || (!remove && !draft?.body.trim())) return;
    const actor = owner;
    saving = true;
    paint();
    try {
      const args = {film_key:film.id};
      if (!remove) Object.assign(args,{review_body:draft.body.trim(),review_stars:draft.stars,has_spoiler:draft.spoiler});
      await call(remove ? 'remove_viewer_film_review' : 'save_viewer_film_review',args);
      if (!live() || ownerId() !== actor) return;
      writing = false;
      deleting = false;
      draft = null;
      formMessage = remove ? t('Рецензия удалена.','Review removed.') :
        own ? t('Рецензия обновлена.','Review updated.') : t('Рецензия опубликована.','Review published.');
      await load();
    } catch (failure) {
      if (ownerId() === actor) formMessage = failure?.code === '54000' ? t('Подожди минуту перед новой публикацией.','Wait a minute before posting again.') :
        t('Не удалось сохранить изменение. Попробуй ещё раз.','Could not save your change. Try again.');
    } finally { saving = false; paint(); }
  }

  async function refresh() {
    try {
      client = await account.startAccount();
      if (!client) throw new Error('Review service unavailable');
      if (!live()) return;
      const current = ownerId();
      if (owner !== current) {
        if (loaded) writing = false;
        owner = current;
        own = null;
        draft = null;
        formMessage = '';
        deleting = false;
      }
      await load();
    } catch (failure) { error = failure; loaded = true; loading = false; paint(); }
  }

  document.addEventListener('ha-account-session', refresh, {signal:controller.signal});
  paint();
  refresh();
  return {close:() => controller.abort(), localize:paint};
}
