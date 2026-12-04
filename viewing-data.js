const base = new URL('./', import.meta.url);
let guidesPromise;

export function loadGuides() {
  guidesPromise ||= fetch(new URL('data/viewing-guides.json', base)).then(response => {
    if (!response.ok) throw new Error('Viewing guide unavailable');
    return response.json();
  }).catch(error => {
    guidesPromise = null;
    throw error;
  });
  return guidesPromise;
}

export const paceLabels = {
  slow: ['Медленный', 'Slow burn'],
  steady: ['Постепенный', 'Steady'],
  fast: ['Быстрый', 'Fast'],
};

export async function getDiary() {
  if (!window.HA_DIARY) await import('./diary.js?v=14');
  return await window.HA_DIARY?.ready() ? window.HA_DIARY : null;
}

export function watchlistButton(diary, id, title, language, onError) {
  const control = document.createElement('button');
  control.type = 'button';
  const ru = language === 'ru';
  function update() {
    const status = diary.status(diary.get(id));
    control.textContent = status === 'seen' ? (ru ? 'Смотрел' : 'Watched') :
      status === 'want' ? (ru ? 'В списке' : 'In watchlist') : (ru ? 'Хочу посмотреть' : 'Watchlist');
    control.setAttribute('aria-label', control.textContent + ' — ' + title);
    control.disabled = status === 'seen';
    control.setAttribute('aria-pressed', String(status === 'want'));
  }
  control.addEventListener('click', () => {
    if (diary.status(diary.get(id)) === 'seen') return;
    if (diary.toggleStatus(id, 'want') === false) onError();
    update();
  });
  update();
  return control;
}
