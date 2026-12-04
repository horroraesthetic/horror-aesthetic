import {loadCatalogue} from '../film-library.js?v=4';

const base = '/horror-aesthetic/';
const regionalTags = {Q17: 'japanese horror', Q884: 'korean horror', Q38: 'italian horror'};
const countryWords = {
  Q17: /japan\w*|япони[\p{L}]*|японск[\p{L}]*/u,
  Q30: /сша|американск[\p{L}]*|american/u,
  Q38: /italy|italian|итали[\p{L}]*|итальянск[\p{L}]*/u,
  Q43: /turkish|турецк[\p{L}]*|турци[\p{L}]*/u,
  Q96: /mexican|мексиканск[\p{L}]*/u,
  Q142: /french|французск[\p{L}]*/u,
  Q148: /chinese|китайск[\p{L}]*/u,
  Q252: /indonesia\w*|индонези[\p{L}]*/u,
  Q668: /indian|индийск[\p{L}]*/u,
  Q869: /thai|таиланд[\p{L}]*|тайск[\p{L}]*/u,
  Q884: /korean|корейск[\p{L}]*|коре[\p{L}]*/u,
};

function countryScope(rows, query, normalize) {
  const words = normalize(query.replace(/[«“"][^»”"]*[»”"]/g, '')).split(' ');
  const requested = new Set();
  for (const [id, pattern] of Object.entries(countryWords)) {
    const word = new RegExp('^(?:' + pattern.source + ')$', 'u');
    if (words.some((value, i) => word.test(value) && !/^(?:без|не|кроме|no|not|without|except)$/.test(words[i - 1]))) {
      requested.add(id);
    }
  }
  return requested.size ? rows.filter(film => film.countries.some(([id]) => requested.has(id))) : rows;
}

function catalogueIndex(rows, reference, reviewed, createFilmIndex, normalize) {
  const films = new Map();
  for (const film of rows) {
    const key = film.source || film.id;
    const current = films.get(key);
    if (!current || (film.review && !current.review)) films.set(key, film);
  }
  if (reference) films.set(reference.source || reference.id, reference);
  const records = [...films.values()];
  const index = createFilmIndex(records.map(film => {
    const id = film.review || film.id;
    const review = reviewed.get(id);
    const tags = [...new Set([
      ...(review?.tags || []), ...film.genres.map(([, en]) => en),
      ...film.countries.flatMap(([qid, en]) => [regionalTags[qid], en]).filter(Boolean),
    ])];
    return [id, film.en, film.ru, film.year, film.director, review?.rating || 0,
      tags, review?.logline, review?.reviewGore, film.directorRu];
  }));
  const countries = new Map();
  for (const film of records) {
    const item = index.get(film.review || film.id);
    const review = reviewed.get(item.id);
    item.catalogue = film;
    item.poster = review?.poster;
    item.gore = review?.gore;
    item.collections = review?.collections || [];
    item.names = [...new Set([...item.names, ...[film.original, ...film.aliases].filter(Boolean).map(normalize)])];
    for (const [qid, en, ru] of film.countries) {
      if (!countries.has(qid)) countries.set(qid, [ru, en, 5]);
      item.features.push(countries.get(qid));
    }
  }
  return index;
}

function node(tag, className = '', label = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = label;
  return element;
}

export function mountCatalogueAI(host, {language, reference, getFilms = loadCatalogue, fromApp = false}) {
  const t = (ru, en) => language === 'ru' ? ru : en;
  const box = node('details', 'wc-ai');
  const summary = node('summary', '', reference ?
    t('Похожие фильмы с ИИ', 'Similar films with AI') : t('Подбор с ИИ', 'AI picks'));
  const form = node('form', 'wc-ai-form');
  const label = node('label');
  label.append(node('span', '', reference ? t('Что важно в подборе?', 'What should the picks match?') :
    t('Какой хоррор хочется посмотреть?', 'What horror are you looking for?')));
  const input = node('textarea');
  input.rows = 2;
  input.maxLength = 200;
  input.placeholder = reference ?
    t('Например, в таком же духе, но до 100 минут', 'For example, the same mood but under 100 minutes') :
    t('Например, фолк-хоррор с медленным темпом', 'For example, slow-burn folk horror');
  label.append(input);
  const send = node('button', 'wc-primary', t('Подобрать', 'Find films'));
  send.type = 'submit';
  form.append(label, send);
  const status = node('p', 'wc-ai-status');
  status.setAttribute('role', 'status');
  const results = node('div', 'wc-ai-results');
  if (!reference) form.prepend(node('p', 'wc-credits',
    t('Подбирает среди фильмов, которые подходят под текущие фильтры и поиск.',
      'Picks from films that match the current filters and search.')));
  box.append(summary, form, status, results);
  host.append(box);
  let request;

  function busy(value) {
    form.setAttribute('aria-busy', String(value));
    send.disabled = input.readOnly = value;
  }

  function invalidate() {
    const hasResult = request || results.childElementCount || status.textContent;
    request?.abort();
    request = null;
    busy(false);
    results.replaceChildren();
    if (hasResult) status.textContent = t('Фильтры изменились. Подбери фильмы заново.',
      'Filters changed. Find films again.');
  }

  function display(matches, outcome) {
    const heading = node('h2', '', outcome === 'ai' ? t('Выбор ИИ', 'AI picks') :
      t('Подборка каталога', 'Catalogue picks'));
    const list = node('ul', 'wc-results');
    for (const {film, reasons} of matches) {
      const {id, review, countries, director, directorRu} = film.catalogue;
      const pick = node('a', 'wc-film');
      if (fromApp) pick.href = '#film/' + encodeURIComponent(review || id);
      else {
        const url = new URL(base + 'catalogue/' + location.search, location.origin);
        url.searchParams.set('film', id);
        pick.href = url.href;
      }
      if (film.poster) {
        const image = node('img', 'wc-poster');
        image.src = base + 'img/posters/' + encodeURIComponent(film.poster);
        image.alt = '';
        image.loading = 'lazy';
        image.width = 48;
        image.height = 72;
        pick.append(image);
      }
      const copy = node('span', 'wc-film-copy');
      const detail = [film.year, ...countries.map(tuple => t(tuple[2], tuple[1])),
        t(directorRu || director, director)].filter(Boolean);
      const tags = reasons.map(([ru, en]) => t(ru, en)).filter(reason => !detail.includes(reason));
      copy.append(node('strong', '', t(film.ru, film.en)), node('span', 'wc-credits', detail.join(' · ')));
      if (tags.length) copy.append(node('span', 'wc-tags', tags.slice(0, 3).join(' · ')));
      pick.append(copy);
      const item = node('li');
      item.append(pick);
      list.append(item);
    }
    results.append(heading, list);
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (request) return;
    const query = input.value.trim() || (reference ?
      t('Подбери по поджанру и атмосфере исходного фильма.', 'Match this film’s subgenre and mood.') :
      t('Выбери разные интересные хорроры из этой выборки.', 'Pick a varied set of horror films from this selection.'));
    const controller = new AbortController();
    request = controller;
    busy(true);
    results.replaceChildren();
    status.textContent = t('ИИ подбирает фильмы…', 'AI is finding films…');
    try {
      const [rows, library, {resolveGuideFilms}] = await Promise.all([
        getFilms(), import('../similar-films.js?v=3'), import('../similar/ai-picker.js?v=4'),
      ]);
      const reviewed = await library.loadFilmIndex().catch(() => new Map());
      if (controller.signal.aborted || !host.isConnected) return;
      const candidates = countryScope(rows, query, library.normalize);
      const index = catalogueIndex(candidates, reference, reviewed, library.createFilmIndex, library.normalize);
      const referenceId = reference && (reference.review || reference.id);
      const {matches, outcome} = await resolveGuideFilms(index, query, referenceId, language, controller.signal);
      if (controller.signal.aborted || !host.isConnected) return;
      status.textContent = ({
        ai: '',
        fallback: t('ИИ сейчас недоступен. Вот совпадения из каталога.',
          'AI is unavailable right now. Here are catalogue matches.'),
        empty: t('Подходящих фильмов нет. Попробуй изменить запрос или фильтры.',
          'No matching films. Try changing the request or the filters.'),
        unavailable: t('Не удалось проверить условия. Попробуй ещё раз.',
          'Could not verify the requested conditions. Try again.'),
      })[outcome];
      if (matches.length) display(matches, outcome);
    } catch {
      if (!controller.signal.aborted && host.isConnected) {
        status.textContent = t('Не удалось загрузить подбор. Попробуй ещё раз.', 'Could not load picks. Try again.');
      }
    } finally {
      if (request === controller) {
        request = null;
        busy(false);
      }
    }
  });
  return invalidate;
}
