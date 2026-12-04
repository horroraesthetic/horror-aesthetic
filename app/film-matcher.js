import {createFilmIndex, element, filmName, recommendFilms} from '../similar-films.js?v=3';
import {resolveGuideFilms} from '../similar/ai-picker.js?v=3';
import {watchlistButton} from '../viewing-data.js?v=1';

let index;
let indexedCollections;

export function mountFilmMatcher(host, {rows, collections, posters, gore, id, language, card}) {
  if (!index || collections !== indexedCollections) {
    index = createFilmIndex(rows, collections, posters, gore);
    indexedCollections = collections;
  }
  const film = index.get(id);
  if (!film) return;

  const t = (ru, en) => language === 'ru' ? ru : en;
  const title = element('h2', 'sh', t('Похожие фильмы', 'Similar films'));
  title.id = 'app-matcher-title';
  host.setAttribute('aria-labelledby', title.id);
  const controls = element('div', 'app-matcher-switch');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', t('Режим подбора', 'Recommendation mode'));
  const byFilm = element('button', '', t('По фильму', 'By film'));
  const byAI = element('button', '', t('ИИ-подбор', 'AI picks'));
  byFilm.type = byAI.type = 'button';
  controls.append(byFilm, byAI);

  const related = element('div', 'app-matcher-related');
  related.id = 'app-matcher-related';
  byFilm.setAttribute('aria-controls', related.id);
  function row(matches) {
    const block = element('div', 'row');
    block.innerHTML = matches.map(({film: match, reasons}) =>
      card(match.id, reasons.map(pair => t(pair[0], pair[1])).join(' · '))).join('');
    return block;
  }
  const matches = recommendFilms(index, id, 6);
  related.append(matches.length ? row(matches) :
    element('p', 'app-matcher-status', t('В архиве пока мало похожих фильмов.', 'Few related films are recorded in the archive.')));

  const ai = element('div', 'app-matcher-ai');
  ai.id = 'app-matcher-ai';
  byAI.setAttribute('aria-controls', ai.id);
  const form = element('form', 'app-matcher-form');
  const label = element('label', '', t('Что уточнить в подборе?', 'What would you like to refine?'));
  const input = element('textarea');
  input.id = 'app-matcher-prompt';
  input.rows = 2;
  input.maxLength = 200;
  input.placeholder = t('Например, до 100 минут, без жести и только то, что я ещё не смотрел',
    'For example, under 100 minutes, with little gore, that I haven’t seen');
  label.htmlFor = input.id;
  const reference = element('p', 'app-matcher-reference',
    t('На основе фильма «' + filmName(film, language) + '»', 'Based on “' + filmName(film, language) + '”'));
  const submit = element('button', 'btn', t('Подобрать с ИИ', 'Find films with AI'));
  submit.type = 'submit';
  form.append(reference, label, input, submit);
  const status = element('p', 'app-matcher-status');
  status.setAttribute('role', 'status');
  const output = element('div', 'app-matcher-results');
  ai.append(form, status, output);

  function switchMode(useAI) {
    related.hidden = useAI;
    ai.hidden = !useAI;
    byFilm.setAttribute('aria-pressed', String(!useAI));
    byAI.setAttribute('aria-pressed', String(useAI));
  }
  byFilm.addEventListener('click', () => switchMode(false));
  byAI.addEventListener('click', () => switchMode(true));
  let request;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (request) return;
    const controller = new AbortController();
    request = controller;
    input.readOnly = submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = t('ИИ подбирает фильмы…', 'AI is finding films…');
    output.replaceChildren();
    const query = input.value.trim() || t('Подбери по атмосфере и поджанру.', 'Match the atmosphere and subgenre.');
    const result = await resolveGuideFilms(index, query, id, language, controller.signal);
    if (controller.signal.aborted || !host.isConnected) return;
    request = null;
    input.readOnly = submit.disabled = false;
    form.setAttribute('aria-busy', 'false');
    if (!result.matches.length) {
      status.textContent = result.outcome === 'unavailable' ?
        t('Не удалось проверить условия. Попробуй ещё раз.', 'Could not verify the requested conditions. Try again.') :
        t('В архиве нет подтверждённых совпадений. Попробуй изменить условия.',
          'The archive has no confirmed matches. Try adjusting the request.');
      return;
    }
    status.textContent = result.outcome === 'ai' ? '' : t('ИИ не смог выбрать фильмы.', 'AI could not pick films.');
    const heading = element('h3', '', result.outcome === 'ai' ?
      t('Выбор ИИ', 'AI picks') : t('Подборка из архива', 'Archive picks'));
    const films = row(result.matches);
    const diary = window.HA_DIARY;
    if (diary) {
      [...films.children].forEach((link, index) => {
        const {film: match} = result.matches[index];
        const save = watchlistButton(diary, match.id, filmName(match, language), language, () => {
          status.textContent = t('Не удалось сохранить отметку.', 'Could not save your selection.');
        });
        const item = element('div', 'app-matcher-pick');
        save.className = 'btn';
        link.replaceWith(item);
        item.append(link, save);
      });
    }
    output.append(heading, films);
  });
  host.replaceChildren(title, controls, related, ai);
  switchMode(false);
  host.hidden = false;
  return () => request?.abort();
}
