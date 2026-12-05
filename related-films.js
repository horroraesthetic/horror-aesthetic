import {createFilmIndex, element, filmName, filmPoster, loadFilmIndex, normalize, recommendFilms, reviewURL} from './similar-films.js?v=3';
import {getDiary, watchlistButton} from './viewing-data.js?v=1';

const stylesheet = new URL('./related-films.css?v=1', import.meta.url).href;
const limit = 6;
const requests = new Map();

async function filmIndex(id, reference) {
  const reviewed = await loadFilmIndex();
  if (reviewed.has(id) || !reference) return reviewed;
  const [{loadCatalogue}, {catalogueIndex}] = await Promise.all([
    import('./film-library.js?v=4'), import('./catalogue/ai-picks.js?v=3'),
  ]);
  const rows = await loadCatalogue();
  return catalogueIndex(rows.filter(film => reviewed.has(film.review || film.id) && film.id !== reference.id),
    reference, reviewed, createFilmIndex, normalize);
}

function chooseCandidates(index, id) {
  const ranked = recommendFilms(index, id, 40);
  const source = index.get(id);
  if (!ranked.length && source?.year) {
    for (const film of index.values()) {
      if (film.id === id || Math.abs(film.year - source.year) > 8) continue;
      ranked.push({film, reasons: [['Близкий год выпуска', 'Released around the same time']]});
    }
    ranked.sort((a, b) => Math.abs(a.film.year - source.year) - Math.abs(b.film.year - source.year) ||
      b.film.rating - a.film.rating);
  }
  const illustrated = ranked.filter(({film}) => film.poster);
  const remaining = ranked.filter(({film}) => !film.poster);
  return [...illustrated, ...remaining].slice(0, 8);
}

function ranking(index, id, candidates) {
  const key = 'ha-related-v1:' + id + ':' + candidates.map(({film}) => film.id).join(',');
  if (requests.has(key)) return requests.get(key);
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
  if (Array.isArray(saved)) {
    const matches = saved.map(filmId => candidates.find(({film}) => film.id === filmId)).filter(Boolean);
    if (matches.length) return Promise.resolve(matches);
  }
  if (navigator.onLine === false || candidates.length < 2) return Promise.resolve([]);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4700);
  const pending = import('./similar/ai-picker.js?v=5')
    .then(({rankRelatedFilms}) => rankRelatedFilms(index, id, candidates, controller.signal))
    .then(matches => {
      if (matches.length) {
        try { sessionStorage.setItem(key, JSON.stringify(matches.map(({film}) => film.id))); } catch {}
      }
      return matches;
    }).catch(() => []).finally(() => clearTimeout(timeout));
  requests.set(key, pending);
  if (requests.size > 24) requests.delete(requests.keys().next().value);
  return pending;
}

export function mountRelatedShelf(host, {id, reference, language, fromApp = false}) {
  if (!document.querySelector('link[href="' + stylesheet + '"]')) {
    const css = element('link');
    css.rel = 'stylesheet';
    css.href = stylesheet;
    document.head.append(css);
  }
  host.classList.add('ha-related-shelf');
  let activeLanguage = language;
  const t = (ru, en) => activeLanguage === 'ru' ? ru : en;
  const header = element('header', 'ha-shelf-head');
  const heading = element('h2');
  const controls = element('div', 'ha-shelf-controls');
  const previous = element('button', '', '‹');
  const next = element('button', '', '›');
  previous.type = next.type = 'button';
  controls.append(previous, next);
  controls.hidden = true;
  header.append(heading, controls);
  const status = element('p', 'ha-shelf-status');
  status.setAttribute('role', 'status');
  const track = element('ul', 'ha-shelf-track');
  host.replaceChildren(header, status, track);
  let matches = [];
  let observer;
  let size;
  let closed = false;

  function scrollControls() {
    const end = track.scrollWidth - track.clientWidth;
    controls.hidden = end <= 4;
    previous.disabled = track.scrollLeft <= 3;
    next.disabled = track.scrollLeft >= end - 3;
  }
  track.addEventListener('scroll', scrollControls, {passive: true});
  for (const [direction, button] of [[-1, previous], [1, next]]) {
    button.addEventListener('click', () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({left: direction * track.clientWidth * .85, behavior: reduced ? 'auto' : 'smooth'});
    });
  }
  if ('ResizeObserver' in window) {
    size = new ResizeObserver(() => {
      if (!host.isConnected) size.disconnect();
      else scrollControls();
    });
    size.observe(track);
  }

  function paint() {
    heading.textContent = t('Похожие фильмы', 'Similar films');
    host.setAttribute('aria-label', heading.textContent);
    previous.setAttribute('aria-label', t('Предыдущие фильмы', 'Previous films'));
    next.setAttribute('aria-label', t('Следующие фильмы', 'Next films'));
    status.textContent = matches.length ? '' : t('Подбираем похожие фильмы…', 'Finding similar films…');
    const cards = matches.map(({film, reasons}) => {
      const item = element('li', 'ha-shelf-item');
      const card = element('a', 'ha-shelf-card');
      card.href = fromApp ? '#film/' + encodeURIComponent(film.id) : reviewURL(film.id);
      const art = filmPoster(film);
      art.className = 'ha-shelf-art';
      if (!film.poster) art.append(element('span', '', filmName(film, activeLanguage)));
      const copy = element('div', 'ha-shelf-copy');
      copy.append(element('strong', '', filmName(film, activeLanguage)),
        element('span', 'ha-shelf-year', String(film.year)));
      const why = reasons.slice(0, 2).map(([ru, en]) => t(ru, en)).join(' · ');
      if (why) copy.append(element('span', 'ha-shelf-reason', why));
      card.append(art, copy);
      item.append(card);
      return item;
    });
    track.replaceChildren(...cards);
    scrollControls();
    if (!cards.length) return;
    const currentLanguage = activeLanguage;
    getDiary().then(diary => {
      if (!diary || closed) return;
      cards.forEach((card, i) => {
        if (!card.isConnected) return;
        const {film} = matches[i];
        const save = watchlistButton(diary, film.id, filmName(film, currentLanguage), currentLanguage,
          () => { status.textContent = t('Не удалось сохранить отметку.', 'Could not save your selection.'); });
        save.className = 'ha-shelf-save';
        card.append(save);
      });
    }).catch(() => {});
  }

  const load = async () => {
    try {
      const sourceId = reference?.review || id;
      const index = await filmIndex(sourceId, reference);
      if (closed || !host.isConnected) return;
      const candidates = chooseCandidates(index, sourceId);
      if (!candidates.length) { host.hidden = true; return; }
      const ranked = await ranking(index, sourceId, candidates);
      if (closed || !host.isConnected) return;
      matches = [...new Set([...ranked, ...candidates])].slice(0, limit);
      host.dataset.order = ranked.length ? 'ai' : 'catalogue';
      paint();
    } catch {
      if (host.isConnected) host.hidden = true;
    }
  };
  paint();
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      if (!host.isConnected) { observer.disconnect(); return; }
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, {rootMargin:'350px'});
    observer.observe(host);
  } else load();

  return {
    localize(nextLanguage) {
      if (nextLanguage === activeLanguage) return;
      activeLanguage = nextLanguage;
      paint();
    },
    close() {
      closed = true;
      observer?.disconnect();
      size?.disconnect();
    },
  };
}
