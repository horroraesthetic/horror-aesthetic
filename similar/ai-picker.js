import { filmName, normalize, recommendationCards, recommendFilms } from '../similar-films.js?v=3';
import { getDiary, loadGuides, paceLabels, watchlistButton } from '../viewing-data.js?v=1';

// Use the site's existing Guide endpoint. It receives a short public catalogue excerpt.
const guideURL = 'https://horror-guide.phenomenonevil.workers.dev/';
const resultLimit = 4;
const regionalLabels = ['J-Horror', 'Korean horror', 'Italian horror'];
const featureQueries = [
  [/японск|джей.?хоррор|j.horror|japanese/, ['J-Horror']],
  [/корейск|k.horror|korean/, ['Korean horror']],
  [/итальянск|italian|джалло|giallo/, ['Giallo', 'Italian horror']],
  [/призрак|привид|ghost|haunt/, ['Ghosts', 'Haunted houses']],
  [/техно|кибер|экран|кассет|интернет|techno|cyber|video tape|internet/, ['Techno-horror', 'Screens and tapes']],
  [/найденн.?.? пл[её]нк|псевдодокумент|мокьюмент|found footage|mockumentary/, ['Found footage']],
  [/фолк|фольклор|народн.?.? легенд|folk horror|folklore/, ['Folk horror']],
  [/ритуал|обряд|сект|культ[аы]?\s|ritual|cult\b/, ['Ritual horror', 'Pagan cults', 'Occult']],
  [/одержим|экзорц|possession|exorcis/, ['Possession', 'Occult']],
  [/проклят|заклят|curse/, ['Curses', 'Cursed objects']],
  [/боди|телесн|мутац|body horror|mutation/, ['Body horror']],
  [/сл[эе]шер|маньяк|slasher|serial killer/, ['Slasher', 'Serial killer horror']],
  [/вампир|vampir/, ['Vampires']],
  [/оборотн|werewol/, ['Werewolves']],
  [/зомби|мертвец|zombie/, ['Zombies']],
  [/космос|фантаст|sci.fi|space|science fiction/, ['Science fiction']],
  [/монстр|чудовищ|creature|monster/, ['Creature features']],
  [/психолог|парано|psychological|paranoi/, ['Psychological horror', 'Doubles']],
  [/готик|готич|gothic/, ['Gothic horror']],
  [/смешн|комеди|юмор|funny|comedy/, ['Horror comedy']],
  [/выживан|surviv|trap/, ['Survival horror', 'Captivity and traps']],
  [/медленн|атмосфер|тихи|slow burn|eerie|atmospheric/, ['Ghosts', 'Psychological horror', 'Gothic horror']],
];

function filmInQuery(index, query) {
  const quoted = [...query.matchAll(/[«“"]([^»”"]+)[»”"]/g)].map(match => normalize(match[1]));
  const afterLike = normalize(query).match(/(?:^| )(?:как|вроде|похож(?:ее)? на|понравил(?:ся|ось)|like|similar to) (.+)/)?.[1] || '';
  let best;
  for (const film of index.values()) {
    for (const name of film.names) {
      const withYear = name + ' ' + film.year;
      if (quoted.includes(name) || quoted.includes(withYear) || name.length >= 3 && (afterLike === name || afterLike.startsWith(name + ' '))) {
        const length = name.length + (quoted.includes(withYear) || afterLike.startsWith(withYear) ? 4 : 0);
        if (!best || length > best.length) best = {id: film.id, length};
      }
    }
  }
  return best?.id;
}

function constraints(query) {
  const text = query.toLowerCase();
  const duration = text.match(/(?:до|не (?:дольше|больше)|меньше|максимум|under|up to|no more than|at most)\s+(\d{1,3}(?:[.,]\d+)?)\s*(мин[\p{L}]*|час[\p{L}]*|minutes?|mins?|hours?)|(?:^|\s)(\d{1,3})\s*(?:мин[\p{L}]*|minutes?|mins?)\s*(?:или меньше|or less)/u);
  const limit = duration ? Number((duration[1] || duration[3]).replace(',', '.')) *
    (/^(час|hour)/.test(duration[2] || '') ? 60 : 1) : null;
  const minutes = limit ?? (/до полутора часов|не дольше полутора часов|under an hour and a half/.test(text) ? 90 : null);
  const pace = [
    ['slow', /(?:медленн|неспешн)[\p{L}]*\s+(?:[\p{L}-]+\s+){0,3}(?:темп|ритм|хоррор|ужас)|slow[ -]burn|slow[ -]paced/u],
    ['fast', /быстр[\p{L}]*\s+(?:темп|ритм)|fast[ -]paced/u],
  ].find(([, pattern]) => {
    const match = pattern.exec(text);
    return match && !/(?:не|без|no|not|without)\s+$/.test(text.slice(0, match.index));
  })?.[0] || '';
  const unseen = /не (?:смотрел[аи]?|видел[аи]?)|непросмотренн|unwatched|haven['’]t (?:seen|watched)|not (?:seen|watched)/.test(text);
  return {minutes, pace, unseen};
}

export function shortlistFilms(index, query, selectedId, {guides = {}, watched = new Set(), criteria = constraints(query)} = {}) {
  const text = query.toLowerCase();
  const noGore = /без крови|без кровищи|вообще без крови|no gore|without (?:blood|gore)|bloodless/.test(text);
  const lowGore = /без жести|мало крови|минимум крови|не слишком кровав|не очень кровав|поменьше крови|поменьше жести|мал[оы].?.? гор|low gore|less gore|little blood/.test(text);
  const goreLimit = noGore ? 0 : lowGore ? 1 : 5;
  const decade = text.match(/(?:^|\D)((?:19|20)\d0|[2-9]0)\s*[-–‑]?(?:х|е|s)(?![\p{L}\p{N}])/u);
  const start = decade ? Number(decade[1]) + (decade[1].length === 2 ? 1900 : 0) : null;
  const features = new Set();
  const excluded = new Set();
  for (const [pattern, labels] of featureQueries) {
    const match = pattern.exec(text);
    if (!match) continue;
    const negated = /(?:^|\W)(?:без|не хочу|without|no)\s+(?:[\p{L}-]+\s+)?$/u.test(text.slice(0, match.index));
    labels.forEach(label => (negated ? excluded : features).add(label));
  }
  const regions = regionalLabels.filter(label => features.has(label));
  const reference = filmInQuery(index, query) || selectedId;
  const similar = new Map(recommendFilms(index, reference, index.size).map(match => [match.film.id, match]));
  const candidates = [];
  for (const film of index.values()) {
    if (film.id === reference || start !== null && (film.year < start || film.year >= start + 10)) continue;
    const guide = guides[film.id];
    if (criteria.unseen && watched.has(film.id)) continue;
    if (criteria.minutes !== null && (!Number.isFinite(guide?.minutes) || guide.minutes > criteria.minutes)) continue;
    if (criteria.pace && guide?.pace !== criteria.pace) continue;
    if (goreLimit < 5 && (!Number.isInteger(film.reviewGore) || film.reviewGore > goreLimit)) continue;
    const records = [...film.features, ...film.collections];
    if (records.some(pair => excluded.has(pair[1]))) continue;
    if (regions.length && !records.some(pair => regions.includes(pair[1]))) continue;
    const traits = [...new Map(records.filter(pair => features.has(pair[1])).map(pair => [pair[1], pair])).values()];
    const related = similar.get(film.id);
    const facts = [];
    if (criteria.minutes !== null) facts.push(['≈ ' + guide.minutes + ' мин', '≈ ' + guide.minutes + ' min']);
    if (criteria.pace) facts.push(paceLabels[criteria.pace]);
    if (goreLimit < 5) facts.push(['Жесть ' + film.reviewGore + '/5', 'Gore ' + film.reviewGore + '/5']);
    const reason = [...new Map([...facts, ...traits, ...(related?.reasons || []), ...film.features].map(pair => [pair[1], pair])).values()];
    const score = traits.length * 14 + (related?.score || 0) * .5 + film.rating;
    candidates.push({film, guide, reasons: reason.slice(0, Math.max(2, facts.length + 1)), score});
  }
  candidates.sort((a, b) => b.score - a.score || a.film.id.localeCompare(b.film.id));
  if (features.size || reference || goreLimit < 5 || start !== null || criteria.minutes !== null || criteria.pace) {
    return {reference, candidates: candidates.slice(0, 10)};
  }

  // Give an open-ended request several distinct subgenres to choose from.
  const counts = new Map();
  const varied = candidates.filter(({film}) => {
    const genre = film.features[0]?.[1];
    const count = counts.get(genre) || 0;
    counts.set(genre, count + 1);
    return count < 2;
  });
  return {reference, candidates: varied.slice(0, 10)};
}

function promptFor(index, reference, candidates, query, language) {
  const ru = language === 'ru';
  const source = index.get(reference);
  const labels = source ? filmName(source, language).slice(0, 55) + ' (' + source.year + ')' : '';
  const q = (ru ? 'Выбери до 4 фильмов. Рядом с каждым точным названием ставь его код F1, F2 и т. д. ' :
    'Choose up to 4 films. Put its code F1, F2, etc. next to each exact title. ') +
    (source ? (ru ? 'Исходный фильм: ' : 'Reference film: ') + labels + '. ' : '') +
    (ru ? 'Запрос: ' : 'Request: ') + query;
  const ctx = candidates.map(({film, guide}, i) => {
    const region = [...film.features, ...film.collections].find(pair => regionalLabels.includes(pair[1]));
    const features = [...new Set([region, ...film.features.slice(0, 3)].filter(Boolean).map(pair => pair[ru ? 0 : 1]))];
    const gore = Number.isInteger(film.reviewGore) ? 'Gore ' + film.reviewGore + '/5' : '';
    const runtime = guide ? (ru ? '≈ ' + guide.minutes + ' мин' : '≈ ' + guide.minutes + ' min') : '';
    const pace = paceLabels[guide?.pace]?.[ru ? 0 : 1];
    const title = filmName(film, language) + ' (' + film.year + ')';
    const countries = film.catalogue?.countries.map(country => country[ru ? 2 : 1]) || [];
    const facts = [...countries, gore, ...features, runtime, pace, ...film.tags].filter(Boolean).join(', ');
    const summary = guide?.notes?.[ru ? 0 : 1] || film.logline;
    return ('F' + (i + 1) + ' ' + title + ' | ' + facts.slice(0, 120) + ' | ' + summary.slice(0, 100)).slice(0, 240);
  }).join('\n');
  return {q, lang: language, ctx, mode: 'rank'};
}

export function readGuideChoices(reply, candidates) {
  const matches = [];
  for (const match of reply.matchAll(/\bF(\d{1,2})\b/gi)) {
    const candidate = candidates[Number(match[1]) - 1];
    if (candidate && !matches.includes(candidate)) matches.push(candidate);
  }
  if (matches.length) return matches.slice(0, resultLimit);

  const text = ' ' + normalize(reply) + ' ';
  const names = new Map();
  for (const {film} of candidates) {
    for (const title of new Set([normalize(film.en), normalize(film.ru)])) names.set(title, (names.get(title) || 0) + 1);
  }
  const quoted = new Set([...reply.matchAll(/[«“"]([^»”"]+)[»”"]/g)].map(match => normalize(match[1])));
  const positions = candidates.flatMap(candidate => {
    const {film} = candidate;
    const offsets = [normalize(film.en), normalize(film.ru)].flatMap(title => {
      const positionsWithYear = [' ', ' в ', ' in '].map(join => text.indexOf(' ' + title + join + film.year + ' ')).filter(i => i >= 0);
      if (positionsWithYear.length) return positionsWithYear;
      if (names.get(title) !== 1 || !quoted.has(title) && !title.includes(' ')) return [];
      const position = text.indexOf(' ' + title + ' ');
      return position >= 0 ? [position] : [];
    });
    return offsets.length ? [{candidate, position: Math.min(...offsets)}] : [];
  });
  return positions.sort((a, b) => a.position - b.position).slice(0, resultLimit).map(match => match.candidate);
}

async function askGuide(payload, candidates, signal) {
  const response = await fetch(guideURL, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) throw new Error('Film guide unavailable');
  const {reply, codes} = await response.json();
  if (Array.isArray(codes)) {
    return [...new Set(codes.filter(code => typeof code === 'string' && /^F\d{1,2}$/.test(code)))]
      .map(code => candidates[Number(code.slice(1)) - 1]).filter(Boolean).slice(0, resultLimit);
  }
  return typeof reply === 'string' ? readGuideChoices(reply, candidates) : [];
}

export function rankRelatedFilms(index, reference, candidates, signal) {
  const source = index.get(reference);
  const motifs = source.features.slice(0, 5).map(([, en]) => en).join(', ');
  const query = 'Rank by shared themes, subgenre and atmosphere.' + (motifs ? ' Reference traits: ' + motifs + '.' : '');
  const payload = promptFor(index, reference, candidates, query, 'en');
  return askGuide({...payload, automatic: true}, candidates, signal);
}

export async function resolveGuideFilms(index, query, selectedId, language, signal) {
  const criteria = constraints(query);
  const [guides, diary] = await Promise.all([
    loadGuides().catch(() => null),
    criteria.unseen ? getDiary().catch(() => null) : null,
  ]);
  if (((criteria.minutes !== null || criteria.pace) && !guides) || (criteria.unseen && !diary)) {
    return {outcome: 'unavailable', matches: []};
  }
  const statuses = diary?.statuses() || {};
  const watched = diary ? new Set([...index.keys()].filter(id => statuses[diary.film(id)?.id || id] === 'seen')) : new Set();
  const {candidates, reference} = shortlistFilms(index, query, selectedId, {criteria, guides: guides || {}, watched});
  if (!candidates.length) return {outcome: 'empty', matches: []};
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, {once: true});
  const timeout = setTimeout(abort, 12000);
  let picks = [];
  try {
    if (navigator.onLine !== false && !controller.signal.aborted) {
      picks = await askGuide(promptFor(index, reference, candidates, query, language), candidates, controller.signal);
    }
  } catch (_) {
    // The local archive selection is available if the model times out or is offline.
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
  return picks.length ? {outcome: 'ai', matches: picks} :
    {outcome: 'fallback', matches: candidates.slice(0, resultLimit)};
}

export function mountAiPicker(choose) {
  const form = document.getElementById('similar-ai-form');
  const input = document.getElementById('similar-ai-query');
  const sourceLabel = document.getElementById('similar-ai-source');
  const sourceName = document.getElementById('similar-ai-source-name');
  const useSource = document.getElementById('similar-ai-use-source');
  const send = document.getElementById('similar-ai-send');
  const status = document.getElementById('similar-ai-status');
  const output = document.getElementById('similar-ai-results');
  const heading = document.getElementById('similar-ai-heading');
  const cards = document.getElementById('similar-ai-cards');
  let state = {};
  let request;
  let outcome = 'idle';
  let matches = [];

  const t = (ru, en) => state.language === 'ru' ? ru : en;
  function render() {
    const source = state.index?.get(state.selectedId);
    input.placeholder = t('Например, японский хоррор до 100 минут, без жести, который я ещё не смотрел',
      'For example, Japanese horror under 100 minutes, with little gore, that I haven’t seen');
    sourceLabel.hidden = !source;
    sourceName.textContent = source ? t('Учитывать «' + source.ru + '»', 'Use “' + source.en + '” as a reference') : '';
    send.disabled = !state.index || outcome === 'busy' || !input.value.trim();
    input.readOnly = outcome === 'busy';
    useSource.disabled = outcome === 'busy';
    form.setAttribute('aria-busy', String(outcome === 'busy'));
    status.textContent = ({
      idle: state.index ? '' : t('Загружаем каталог…', 'Loading the catalogue…'),
      busy: t('ИИ подбирает фильмы…', 'AI is finding films…'),
      ai: t('В подборке ' + matches.length + (matches.length === 1 ? ' фильм' : ' фильма'),
        matches.length + (matches.length === 1 ? ' film selected' : ' films selected')),
      fallback: t('ИИ не смог выбрать фильмы.', 'AI could not pick films.'),
      empty: t('В архиве нет подтверждённых совпадений. Попробуйте изменить условия.',
        'The archive has no confirmed matches. Try adjusting the request.'),
      unavailable: t('Не удалось проверить условия. Попробуйте обновить страницу.',
        'Could not verify the requested conditions. Try reloading the page.'),
    })[state.loadFailed ? 'unavailable' : outcome];
    output.hidden = !state.active || !matches.length;
    if (!output.hidden) {
      heading.textContent = outcome === 'ai' ? t('Выбор ИИ', 'AI picks') : t('Подборка из архива', 'Archive picks');
      const results = recommendationCards(matches, state.language, choose);
      const picks = matches;
      const language = state.language;
      cards.replaceChildren(results);
      getDiary().then(diary => {
        if (!diary || !results.isConnected) return;
        [...results.children].forEach((item, i) => {
          const {film} = picks[i];
          const save = watchlistButton(diary, film.id, filmName(film, language), language, () => {
            status.textContent = t('Не удалось сохранить отметку.', 'Could not save your selection.');
          });
          save.className = 'ha-similar-chain';
          item.append(save);
        });
      }).catch(() => {});
    }
  }

  input.addEventListener('input', () => { send.disabled = !state.index || outcome === 'busy' || !input.value.trim(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const query = input.value.trim().slice(0, 240);
    if (!query || !state.index || request) return;
    matches = [];
    outcome = 'busy';
    const controller = new AbortController();
    request = controller;
    render();
    const result = await resolveGuideFilms(state.index, query, useSource.checked ? state.selectedId : null, state.language, controller.signal);
    if (request !== controller) return;
    request = null;
    ({matches, outcome} = result);
    render();
  });

  return next => {
    if (state.selectedId !== next.selectedId) {
      useSource.checked = true;
      request?.abort();
      request = null;
      matches = [];
      outcome = 'idle';
    }
    state = next;
    render();
  };
}
