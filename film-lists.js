import {element, filmName, filmPoster, reviewURL} from './similar-films.js?v=4';
import {createFinder} from './film-finder.js?v=1';
import {addToList, createList, listLink, makeShareToken, readLists, readShareToken, updateList} from './film-list-store.js?v=2';

const activeViews = new WeakMap();

export async function mountLists(host, {index, diary, language, app = false, view = {}}) {
  const request = {};
  activeViews.set(host, request);
  const t = (ru, en) => language === 'ru' ? ru : en;
  const linkFor = item => listLink(item, app);
  const filmLink = id => app ? '#film/' + encodeURIComponent(id) : reviewURL(id);
  const titleOf = id => index.has(id) ? filmName(index.get(id), language) : id;
  const nameLabel = t('Название списка', 'List name');
  const descriptionLabel = t('Описание', 'Description');
  const listTitle = t('Мои списки', 'My lists');
  const formError = t('Не удалось сохранить изменения.', 'Changes could not be saved.');
  const status = element('p', 'fl-status');
  status.setAttribute('role', 'status');
  function button(text, onClick, className = '') {
    const node = element('button', 'fl-action ' + className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }
  function anchor(text, href, className = '') {
    const node = element('a', 'fl-action ' + className, text);
    node.href = href;
    return node;
  }
  function act(change) {
    try { change(); } catch (_) { status.textContent = formError; }
  }
  function field(form, labelText, name, value, max, multiline = false) {
    const label = element('label', 'fl-label', labelText);
    const input = element(multiline ? 'textarea' : 'input');
    input.name = name;
    input.value = value;
    input.maxLength = max;
    if (multiline) input.rows = 3;
    label.append(input);
    form.append(label);
    return input;
  }
  const home = () => anchor(t('← Мои списки', '← My lists'), linkFor({}));
  const movieCount = count => t('Фильмов ', 'Films ') + count;
  const seen = id => !!diary?.get(id)?.w;

  function renderIndex(add) {
    const header = element('h1', '', listTitle);
    const zone = element('div', 'fl-index');
    const form = element('form', 'fl-editor');
    if (add) form.append(element('p', 'fl-intent', t('Добавить фильм «', 'Add “') + titleOf(add) + t('» в список', '” to a list')));
    const name = field(form, nameLabel, 'name', '', 80);
    name.required = true;
    name.placeholder = t('Например, Хорроры на выходные', 'For example, A weekend of horror');
    const submit = element('button', 'fl-action fl-primary', t('Создать список', 'Create list'));
    submit.type = 'submit';
    form.append(submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!name.value.trim()) { name.focus(); return; }
      act(() => {
        const list = createList({name:name.value, films:add ? [add] : []});
        submit.disabled = true;
        location.assign(linkFor({id:list.id}));
      });
    });
    const lists = readLists();
    for (const list of lists) {
      const card = element('article', 'fl-index-card');
      const link = anchor(list.name, linkFor({id:list.id}), 'fl-list-link');
      card.append(link, element('small', 'fl-muted', movieCount(list.films.length)));
      if (add) {
        const included = list.films.includes(add);
        const place = button(included ? t('Уже в списке', 'Already added') : t('Добавить', 'Add'), () => {
          act(() => { addToList(list.id, add); location.assign(linkFor({id:list.id})); });
        });
        place.disabled = included;
        card.append(place);
      }
      zone.append(card);
    }
    host.replaceChildren(header, form, status, zone);
  }

  function renderList(initial, shared) {
    let list = initial;
    const editable = !shared;
    const heading = element('h1', '', list.name);
    const blurb = element('p', 'fl-description', list.description);
    const progress = element('p', 'fl-muted');
    const actions = element('div', 'fl-actions');
    const next = anchor(t('Продолжить марафон', 'Continue the marathon'), '#', 'fl-primary');
    if (!editable) next.textContent = t('Следующий фильм', 'Next film');
    actions.append(next);
    const films = element('ol', 'fl-films');
    let addFilms;
    let editList;
    let paintCandidates = () => {};
    let shareArea;

    function paint() {
      heading.textContent = list.name;
      blurb.textContent = list.description;
      blurb.hidden = !list.description;
      const watched = list.films.filter(seen).length;
      progress.textContent = list.films.length ?
        t('Просмотрено ', 'Watched ') + watched + ' / ' + list.films.length : movieCount(0);
      const upcoming = list.films.find(id => !seen(id) && index.has(id));
      next.hidden = !upcoming;
      if (upcoming) next.href = filmLink(upcoming);
      films.replaceChildren(...list.films.map((id, position) => {
        const film = index.get(id);
        const item = element('li', 'fl-film');
        const number = element('span', 'fl-position', String(position + 1));
        item.append(number);
        if (film) {
          const link = element('a', 'fl-film-link');
          link.href = filmLink(id);
          const caption = element('div');
          caption.append(element('strong', '', titleOf(id)), element('small', 'fl-muted',
            [film.year, seen(id) ? t('Смотрел', 'Watched') : ''].filter(Boolean).join(' · ')));
          link.append(filmPoster(film), caption);
          item.append(link);
        } else {
          item.append(element('span', 'fl-film-link', t('Фильм пока недоступен', 'Film unavailable')));
        }
        if (editable) {
          const reorder = element('div', 'fl-reorder');
          for (const [offset, icon, label] of [[-1, '↑', t('Выше', 'Move up')], [1, '↓', t('Ниже', 'Move down')]]) {
            const move = button(icon, () => act(() => revise(current => {
              const from = current.films.indexOf(id);
              const to = from + offset;
              if (from >= 0 && to >= 0 && to < current.films.length) {
                [current.films[from], current.films[to]] = [current.films[to], current.films[from]];
              }
              return current;
            }, t('Порядок сохранён.', 'Order saved.'))));
            move.disabled = position + offset < 0 || position + offset >= list.films.length;
            move.setAttribute('aria-label', label + ' · ' + titleOf(id));
            reorder.append(move);
          }
          const remove = button('×', () => act(() => revise(current => ({
            ...current, films:current.films.filter(movie => movie !== id),
          }), t('Фильм убран из списка.', 'Film removed.'))));
          remove.setAttribute('aria-label', t('Убрать ', 'Remove ') + titleOf(id));
          reorder.append(remove);
          item.append(reorder);
        }
        return item;
      }));
      paintCandidates();
    }
    function revise(change, notice) {
      list = updateList(list.id, change);
      if (shareArea) shareArea.hidden = true;
      paint();
      status.textContent = notice || '';
    }
    if (editable) {
      shareArea = element('div', 'fl-share');
      shareArea.hidden = true;
      const shareInput = element('input');
      shareInput.readOnly = true;
      shareInput.setAttribute('aria-label', t('Ссылка на список', 'List link'));
      const copy = button(t('Копировать ссылку', 'Copy link'), async () => {
        try {
          await navigator.clipboard.writeText(shareInput.value);
          status.textContent = t('Ссылка скопирована.', 'Link copied.');
        } catch (_) {
          shareInput.select();
          status.textContent = t('Ссылка выделена для копирования.', 'Link selected for copying.');
        }
      });
      shareArea.append(shareInput, copy);
      if (navigator.share) shareArea.append(button(t('Отправить', 'Share'), () => {
        navigator.share({title:list.name, url:shareInput.value}).catch(error => {
          if (error.name !== 'AbortError') status.textContent = t('Скопируйте ссылку для отправки.', 'Copy the link to share it.');
        });
      }));
      actions.append(button(t('Поделиться списком', 'Share list'), async () => {
        const snapshot = list;
        if (!snapshot.films.length) {
          status.textContent = t('Добавьте фильм, чтобы поделиться списком.', 'Add a film before sharing this list.');
          return;
        }
        try {
          const token = await makeShareToken(snapshot);
          if (snapshot !== list || !host.isConnected) return;
          shareInput.value = listLink({shared:token});
          shareArea.hidden = false;
          shareInput.focus();
        } catch (_) {
          status.textContent = t('Не удалось создать ссылку.', 'Could not create a share link.');
        }
      }));

      const add = element('details', 'fl-editor');
      add.open = !list.films.length;
      add.append(element('summary', '', t('Добавить фильмы', 'Add films')));
      const search = element('form', 'fl-search');
      const query = field(search, t('Название, год или режиссёр', 'Title, year or director'), 'search', '', 120);
      query.type = 'search';
      query.autocomplete = 'off';
      query.enterKeyHint = 'search';
      const choices = element('ul', 'fl-candidates');
      const find = createFinder(index);
      function insert(id) {
        act(() => {
          list = addToList(list.id, id);
          shareArea.hidden = true;
          paint();
          status.textContent = t('Добавлен фильм «', 'Added “') + titleOf(id) + t('».', '”.');
        });
      }
      let candidates = [];
      paintCandidates = () => {
        candidates = query.value.trim() ? find({query:query.value}).filter(film => !list.films.includes(film.id)).slice(0, 7) : [];
        choices.replaceChildren(...candidates.map(film => {
          const item = element('li');
          const option = button(titleOf(film.id) + ' (' + film.year + ')', () => { insert(film.id); query.focus(); });
          item.append(option);
          return item;
        }));
        if (query.value.trim() && !candidates.length) choices.append(element('li', 'fl-muted',
          t('Нет новых совпадений.', 'No new matches.')));
      };
      query.addEventListener('input', paintCandidates);
      search.addEventListener('submit', event => {
        event.preventDefault();
        if (candidates[0]) insert(candidates[0].id);
      });
      search.append(choices);
      add.append(search);
      addFilms = add;

      const edit = element('details', 'fl-editor');
      edit.append(element('summary', '', t('Настройки списка', 'List settings')));
      const editForm = element('form', 'fl-search');
      const name = field(editForm, nameLabel, 'name', list.name, 80);
      name.required = true;
      const description = field(editForm, descriptionLabel, 'description', list.description, 300, true);
      const submit = element('button', 'fl-action fl-primary', t('Сохранить', 'Save'));
      submit.type = 'submit';
      editForm.append(submit, button(t('Удалить список', 'Delete list'), () => {
        if (!confirm(t('Удалить этот список?', 'Delete this list?'))) return;
        act(() => { updateList(list.id, () => null); location.assign(linkFor({})); });
      }));
      editForm.addEventListener('submit', event => {
        event.preventDefault();
        if (name.value.trim()) act(() => revise(current => ({
          ...current, name:name.value, description:description.value,
        }), t('Список обновлён.', 'List updated.')));
      });
      edit.append(editForm);
      editList = edit;
    } else {
      const save = button(t('Сохранить копию', 'Save a copy'), () => act(() => {
        const copy = createList(list);
        save.disabled = true;
        location.assign(linkFor({id:copy.id}));
      }));
      actions.append(save);
      if (!app) actions.append(anchor(t('Открыть в приложении', 'Open in the app'), listLink({shared}, true)));
    }
    const upper = [home(), heading, blurb, progress, actions];
    if (shareArea) upper.push(shareArea);
    host.replaceChildren(...upper, status);
    if (addFilms) host.append(addFilms);
    host.append(films);
    if (editList) host.append(editList);
    paint();
  }

  if (view.shared) {
    try {
      const shared = await readShareToken(view.shared);
      if (host.isConnected && activeViews.get(host) === request) renderList(shared, view.shared);
    } catch (_) {
      if (host.isConnected && activeViews.get(host) === request) {
        host.replaceChildren(home(), element('h1', '', t('Ссылка на список недоступна', 'List link unavailable')));
      }
    }
    return;
  }
  const list = view.id && readLists().find(item => item.id === view.id);
  if (list) renderList(list);
  else renderIndex(view.film && index.has(view.film) ? view.film : null);
}
