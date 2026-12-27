(() => {
  const root = document.documentElement;
  const language = document.getElementById('locale');
  const diary = window.HA_DIARY;
  const buttons = document.querySelectorAll('#prints [data-save]');
  const notice = document.getElementById('notice');
  const app = new URLSearchParams(location.search).get('from') === 'app' ||
    navigator.userAgent.includes('HorrorAestheticApp');
  if (app) {
    for (const link of document.querySelectorAll('#prints [data-arrivals]')) {
      link.href = '../app/#catalogue/coverage=arrivals';
    }
  }
  const text = (ru, en) => root.lang === 'ru' ? ru : en;
  let saved;
  try { saved = localStorage.getItem('ha-lang'); } catch {}
  root.lang = ['ru', 'en'].includes(saved) ? saved : /^ru/i.test(navigator.language) ? 'ru' : 'en';

  function refresh() {
    language.textContent = text('EN', 'RU');
    language.setAttribute('aria-label', text('Switch to English', 'На русском'));
    if (!diary) return;
    const entries = diary.all();
    for (const button of buttons) {
      const entry = diary.get(button.dataset.save, entries);
      const title = button.closest('article').querySelector('h3 [lang="' + root.lang + '"]').textContent;
      button.disabled = Boolean(entry.w);
      button.setAttribute('aria-pressed', String(!entry.w && Boolean(entry.wl)));
      button.textContent = entry.w ? text('✓ Просмотрено', '✓ Watched') :
        entry.wl ? text('✓ В списке', '✓ On watchlist') : text('＋ Хочу посмотреть', '＋ Watchlist');
      button.setAttribute('aria-label', button.textContent + ' · ' + title);
      button.hidden = false;
    }
  }

  for (const button of buttons) {
    const id = button.dataset.save;
    if (app) button.closest('article').querySelector('a').href = '../app/#review/' + id;
    button.addEventListener('click', () => {
      const entry = diary.get(id);
      if (entry.w) return refresh();
      notice.textContent = diary.set(id, {wl: entry.wl ? 0 : 1}) ? '' :
        text('Не удалось сохранить фильм. Проверьте доступ к хранилищу.', 'Could not save this film. Check storage access.');
    });
  }
  language.hidden = false;
  language.addEventListener('click', () => {
    root.lang = text('en', 'ru');
    try { localStorage.setItem('ha-lang', root.lang); } catch {}
    refresh();
  });
  document.addEventListener('ha-diary', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();
})();
