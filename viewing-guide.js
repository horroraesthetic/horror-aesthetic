import {element, filmName, filmPoster, loadFilmIndex, reviewURL} from './similar-films.js?v=5';

const base = new URL('./', import.meta.url);
const sizes = [70, 90, 100, 120];
const labels = {
  technology: ['Техно-хоррор', 'Techno-horror'], ghosts: ['Призраки', 'Ghosts'],
  curses: ['Проклятия', 'Curses'], isolation: ['Изоляция', 'Isolation'],
  home: ['Зловещий дом', 'Uncanny homes'], family: ['Семейный кошмар', 'Family horror'],
  found: ['Найденная плёнка', 'Found footage'], rituals: ['Обряды и культы', 'Rituals and cults'],
  paranoia: ['Паранойя', 'Paranoia'], body: ['Боди-хоррор', 'Body horror'],
  surreal: ['Сюрреализм', 'Surreal horror'], comedy: ['Чёрный юмор', 'Dark comedy'],
  possession: ['Одержимость', 'Possession'], creatures: ['Чудовища', 'Creatures'],
  gothic: ['Готика', 'Gothic horror'], survival: ['Выживание', 'Survival'],
  outbreak: ['Эпидемии', 'Outbreaks'], bereavement: ['Утрата', 'Grief'],
  doubles: ['Двойники', 'Doubles'], slasher: ['Убийца и преследование', 'Killers and pursuit'],
};
const paces = {
  slow: ['Медленный', 'Slow burn'], steady: ['Постепенный', 'Steady'], fast: ['Быстрый', 'Fast'],
};
const warnings = {
  'child-harm': ['Насилие над детьми или угроза детям', 'Child harm or endangerment'],
  'animal-harm': ['Гибель или жестокое обращение с животными', 'Animal death or cruelty'],
  'sexual-violence': ['Сексуализированное насилие', 'Sexual violence'],
  'body-horror': ['Графические телесные изменения', 'Graphic bodily transformations'],
  'mental-health': ['Тяжёлые темы психического здоровья', 'Distressing mental health themes'],
  suicide: ['Суицид', 'Suicide'], abuse: ['Жестокое обращение и принуждение', 'Abuse and coercion'],
  medical: ['Тревожные медицинские сцены', 'Distressing medical scenes'],
  bereavement: ['Утрата близких', 'Bereavement'], violence: ['Жестокие сцены', 'Violence'],
  torture: ['Пытки', 'Torture'], claustrophobia: ['Клаустрофобные сцены', 'Claustrophobic scenes'],
  war: ['Война и её последствия', 'War and its aftermath'],
};
const filterKeys = ['motif', 'country', 'minutes', 'pace', 'tension', 'gore', 'unseen', 'like'];
const tt = (language, pair) => pair[language === 'ru' ? 0 : 1];
let guidesPromise;

function loadGuides() {
  guidesPromise ||= fetch(new URL('data/viewing-guides.json', base)).then(response => {
    if (!response.ok) throw new Error('Viewing guide unavailable');
    return response.json();
  }).catch(error => {
    guidesPromise = null;
    throw error;
  });
  return guidesPromise;
}

function style() {
  if (document.getElementById('ha-viewing-style')) return;
  const css = element('link');
  css.id = 'ha-viewing-style';
  css.rel = 'stylesheet';
  css.href = new URL('viewing-guide.css?v=1', base);
  document.head.append(css);
}

function link(text, href, className = '') {
  const anchor = element('a', className, text);
  anchor.href = href;
  return anchor;
}

function button(text, className = '') {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

export function tonightURL(params = {}, fromApp = false) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  if (fromApp) return '#tonight' + (query.size ? '/' + query : '');
  const url = new URL('similar/', base);
  url.search = new URLSearchParams([['mode', 'tonight'], ...query]);
  return url.href;
}

export async function mountViewingGuide(host, {id, language, fromApp = false, gore}) {
  const guides = await loadGuides();
  const guide = Object.hasOwn(guides, id) && guides[id];
  if (!guide || !host.isConnected) return false;
  const score = gore ?? (await loadFilmIndex()).get(id)?.reviewGore;
  if (!host.isConnected) return false;
  style();
  const t = (ru, en) => language === 'ru' ? ru : en;
  const section = element('section', 'ha-viewing-guide');
  section.append(element('h2', '', t('Как пугает фильм', 'How it scares')), element('p', '', tt(language, guide.notes)));
  const stats = element('dl', 'ha-viewing-stats');
  const values = [
    [t('Тревога', 'Dread'), guide.tension + ' / 5'],
    [t('Жесть', 'Gore'), Number.isInteger(score) ? score + ' / 5' : '—'],
    [t('Темп', 'Pace'), tt(language, paces[guide.pace])],
    [t('Хронометраж', 'Runtime'), link(t('≈ ' + guide.minutes + ' мин', '≈ ' + guide.minutes + ' min'), guide.source)],
  ];
  for (const [label, value] of values) {
    const pair = element('div');
    const definition = element('dd');
    definition.append(value);
    pair.append(element('dt', '', label), definition);
    stats.append(pair);
  }
  stats.title = t('Тревога и жесть — оценки редакции. Хронометраж может отличаться в разных версиях.', 'Dread and gore are editorial ratings. Runtime can vary by edition.');
  section.append(stats);
  const topics = element('div', 'ha-viewing-motifs');
  for (const motif of guide.motifs) topics.append(link(tt(language, labels[motif]), tonightURL({motif}, fromApp)));
  section.append(topics);
  if (guide.warnings.length) {
    const details = element('details', 'ha-viewing-warnings');
    const list = element('ul');
    for (const key of guide.warnings) list.append(element('li', '', tt(language, warnings[key])));
    details.append(element('summary', '', t('Предупреждения о содержании', 'Content notes')), list);
    section.append(details);
  }
  section.append(link(t('Найти похожее на вечер', 'Find something similar tonight'),
    tonightURL({like:id}, fromApp), 'ha-viewing-action'));
  host.replaceChildren(section);
  return true;
}

async function getDiary() {
  if (!window.HA_DIARY) await import('./diary.js?v=14');
  return await window.HA_DIARY?.ready() ? window.HA_DIARY : null;
}

export async function mountTonight(host, {language, index, params, fromApp = false, update}) {
  const [guides, films, diary] = await Promise.all([
    loadGuides(), index || loadFilmIndex(), getDiary().catch(() => null),
  ]);
  if (!host.isConnected) return;
  style();
  const t = (ru, en) => language === 'ru' ? ru : en;
  const items = Object.entries(guides).flatMap(([id, guide]) => {
    const film = films.get(id);
    return film ? [{guide, film}] : [];
  });
  const criteria = Object.fromEntries(filterKeys.map(key => [key, params.get(key) || '']));
  const names = new Intl.DisplayNames(language, {type:'region'});
  const countryName = code => ({SU:t('СССР', 'USSR'), HK:t('Гонконг', 'Hong Kong'), TW:t('Тайвань', 'Taiwan')})[code] || names.of(code);
  const countries = [...new Set(items.flatMap(({guide}) => guide.countries))].map(code => [code, countryName(code)]);
  countries.sort((a, b) => a[1].localeCompare(b[1], language));
  const options = Object.entries(labels).map(([id, text]) => [id, tt(language, text)]);
  options.sort((a, b) => a[1].localeCompare(b[1], language));

  host.classList.add('ha-tonight');
  const form = element('form', 'ha-tonight-form');
  form.setAttribute('aria-label', t('Условия подбора', 'Pick preferences'));
  const reference = element('div', 'ha-tonight-reference');
  const fields = element('div', 'ha-tonight-fields');
  const selects = {};
  function select(key, title, values, any = t('Любой', 'Any')) {
    const label = element('label', '', title);
    const field = element('select');
    for (const [id, name] of [['', any], ...values]) field.add(new Option(name, id));
    field.value = criteria[key];
    criteria[key] = field.value;
    selects[key] = field;
    label.append(field);
    fields.append(label);
  }
  select('motif', t('Мотив', 'Theme'), options);
  select('country', t('Страна', 'Country'), countries, t('Любая', 'Any'));
  select('minutes', t('Время на фильм', 'Time for a film'), sizes.map(size =>
    [String(size), t('До ' + size + ' мин', 'Up to ' + size + ' min')]), t('Любое', 'Any'));
  select('pace', t('Темп', 'Pace'), Object.entries(paces).map(([id, text]) => [id, tt(language, text)]));
  select('tension', t('Тревога', 'Dread'), [['3', t('От 3 из 5', '3 out of 5 or higher')], ['4', t('От 4 из 5', '4 out of 5 or higher')], ['5', '5 / 5']], t('Любая', 'Any'));
  select('gore', t('Жесть', 'Gore'), [
    ['0', t('0 из 5', '0 out of 5')], ['1', t('До 1 из 5', 'Up to 1 out of 5')],
    ['2', t('До 2 из 5', 'Up to 2 out of 5')], ['3', t('До 3 из 5', 'Up to 3 out of 5')],
  ], t('Любая', 'Any'));
  const actions = element('div', 'ha-tonight-actions');
  const unseen = element('label', 'ha-tonight-unseen');
  const check = element('input');
  check.type = 'checkbox';
  check.checked = Boolean(diary) && criteria.unseen === '1';
  criteria.unseen = check.checked ? '1' : '';
  unseen.append(check, t('Скрыть просмотренные', 'Hide watched films'));
  unseen.hidden = !diary;
  const clear = button(t('Сбросить', 'Clear'), 'ha-viewing-action');
  const preset = button(t('Японский техно-хоррор', 'Japanese techno-horror'), 'ha-viewing-action');
  actions.append(unseen, preset, clear);
  form.append(reference, fields, actions);

  const count = element('p', 'ha-tonight-count');
  count.setAttribute('role', 'status');
  const results = element('ul', 'ha-tonight-results');
  const more = button(t('Показать ещё', 'Show more'), 'ha-viewing-action ha-tonight-more');
  host.replaceChildren(form, count, results, more);
  let matches = [];
  let rendered = 0;
  const removeReference = button(t('Убрать исходный фильм', 'Clear reference film'), 'ha-viewing-action');
  removeReference.addEventListener('click', () => {
    criteria.like = '';
    refresh();
    selects.motif.focus();
  });
  function refresh() {
    for (const [key, field] of Object.entries(selects)) criteria[key] = field.value;
    criteria.unseen = check.checked ? '1' : '';
    const source = Object.hasOwn(guides, criteria.like) && films.get(criteria.like);
    const referenceGuide = source && guides[source.id];
    if (!referenceGuide) criteria.like = '';
    reference.replaceChildren();
    reference.hidden = !source;
    if (source) reference.append(element('strong', '', t('На основе фильма «' + filmName(source, language) + '»',
      'Based on “' + filmName(source, language) + '”')), removeReference);
    const marks = diary?.all();
    matches = [];
    for (const {film, guide} of items) {
      if (film.id === criteria.like ||
        (criteria.motif && !guide.motifs.includes(criteria.motif)) ||
        (criteria.country && !guide.countries.includes(criteria.country)) ||
        (criteria.minutes && guide.minutes > Number(criteria.minutes)) ||
        (criteria.pace && guide.pace !== criteria.pace) ||
        (criteria.tension && guide.tension < Number(criteria.tension)) ||
        (criteria.gore && (!Number.isInteger(film.reviewGore) || film.reviewGore > Number(criteria.gore))) ||
        (criteria.unseen && diary.status(marks[film.id]) === 'seen')) continue;
      const shared = referenceGuide ? guide.motifs.filter(motif => referenceGuide.motifs.includes(motif)) : [];
      if (referenceGuide && !shared.length) continue;
      matches.push({film, guide, shared});
    }
    matches.sort((a, b) => b.shared.length - a.shared.length ||
      b.film.rating - a.film.rating || b.guide.tension - a.guide.tension || a.film.id.localeCompare(b.film.id));
    count.textContent = matches.length ? t('Подходит фильмов: ' + matches.length, matches.length + ' matching films') :
      t('По этим условиям фильмов нет. Попробуй изменить один из фильтров.', 'No films match these preferences. Try changing one filter.');
    results.replaceChildren();
    rendered = 0;
    append();
    clear.hidden = !Object.values(criteria).some(Boolean);
    update?.(criteria);
  }

  function append() {
    for (const {film, guide, shared} of matches.slice(rendered, rendered + 6)) {
      const item = element('li', 'ha-tonight-card');
      const href = fromApp ? '#film/' + encodeURIComponent(film.id) : reviewURL(film.id);
      const image = link('', href, 'ha-tonight-poster');
      image.setAttribute('aria-hidden', 'true');
      image.tabIndex = -1;
      image.append(filmPoster(film));
      const copy = element('div', 'ha-tonight-copy');
      const name = element('h3');
      name.append(link(filmName(film, language), href));
      const metadata = [film.year, '≈ ' + guide.minutes + t(' мин', ' min'), tt(language, paces[guide.pace]),
        t('Тревога', 'Dread') + ' ' + guide.tension + '/5', t('Жесть', 'Gore') + ' ' + film.reviewGore + '/5'];
      const reasons = shared.length ? shared : criteria.motif ? [criteria.motif] : guide.motifs.slice(0, 3);
      copy.append(name, element('p', 'ha-tonight-meta', metadata.join(' · ')),
        element('p', 'ha-tonight-reasons', (shared.length ? t('Общие мотивы · ', 'Shared themes · ') : '') +
          reasons.map(motif => tt(language, labels[motif])).join(' · ')),
        element('p', 'ha-tonight-note', tt(language, guide.notes)));
      if (diary) {
        const save = button('', 'ha-viewing-action ha-tonight-save');
        const updateSave = () => {
          const status = diary.status(diary.get(film.id));
          save.textContent = status === 'seen' ? t('Смотрел', 'Watched') :
            status === 'want' ? t('В списке', 'In watchlist') : t('Хочу посмотреть', 'Watchlist');
          save.setAttribute('aria-label', save.textContent + ' — ' + filmName(film, language));
          save.disabled = status === 'seen';
          save.setAttribute('aria-pressed', String(status === 'want'));
        };
        save.addEventListener('click', () => {
          if (diary.status(diary.get(film.id)) === 'seen') return;
          if (diary.toggleStatus(film.id, 'want') === false) {
            count.textContent = t('Не удалось сохранить отметку.', 'Could not save your selection.');
          }
          updateSave();
        });
        updateSave();
        copy.append(save);
      }
      item.append(image, copy);
      results.append(item);
    }
    rendered = results.childElementCount;
    more.hidden = rendered >= matches.length;
  }
  form.addEventListener('change', refresh);
  form.addEventListener('submit', event => { event.preventDefault(); refresh(); });
  more.addEventListener('click', () => {
    const first = rendered;
    append();
    results.children[first]?.querySelector('h3 a')?.focus();
  });
  clear.addEventListener('click', () => {
    for (const field of Object.values(selects)) field.value = '';
    check.checked = false;
    criteria.like = '';
    refresh();
    selects.motif.focus();
  });
  preset.addEventListener('click', () => {
    for (const [key, field] of Object.entries(selects)) {
      field.value = {motif:'technology', country:'JP', minutes:'100', gore:'1'}[key] || '';
    }
    criteria.like = '';
    refresh();
  });
  refresh();
}
