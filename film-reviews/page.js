import {canonicalReviewFilm, mountViewerReviews, reviewLanguage} from '../viewer-reviews.js?v=1';

let stored;
try { stored = localStorage.getItem('ha-lang'); } catch (_) {}
document.documentElement.lang = stored === 'ru' || stored === 'en' ? stored : /^ru/i.test(navigator.language) ? 'ru' : 'en';
const t = (ru, en) => reviewLanguage() === 'ru' ? ru : en;
const params = new URL(location.href).searchParams;
const fromApp = params.get('from') === 'app' || navigator.userAgent.includes('HorrorAestheticApp');
const back = document.getElementById('vr-back');
const title = document.getElementById('vr-film');
back.textContent = t('К фильмам','Back to films');
if (fromApp) back.href = '../app/#films';
title.textContent = t('Рецензии зрителей','Viewer reviews');
document.title = title.textContent + ' | HORROR AESTHETIC';
try {
  const film = await canonicalReviewFilm(params.get('film'));
  if (!film) throw new Error('Film missing');
  title.textContent = t(film.ru, film.en);
  document.title = title.textContent + ' · ' + t('Рецензии зрителей','Viewer reviews') + ' | HORROR AESTHETIC';
  if (fromApp) back.href = '../app/#film/' + encodeURIComponent(film.review || film.id);
  else if (!film.review || /^wd\d+$/.test(film.id)) back.href = '../catalogue/?film=' + encodeURIComponent(film.id);
  document.getElementById('vr-meta').textContent = [film.year || '',film.director].filter(Boolean).join(' · ');
  const editorial = document.getElementById('vr-editorial');
  if (film.review) {
    editorial.href = fromApp ? '../app/#review/' + encodeURIComponent(film.review) : '../reviews/' + encodeURIComponent(film.review) + '.html';
    editorial.textContent = t('Рецензия HORROR AESTHETIC','HORROR AESTHETIC review');
    editorial.hidden = false;
  }
  mountViewerReviews(document.getElementById('viewer-reviews'),film,{fromApp, startWriting:params.get('write') === '1'});
} catch (_) {
  document.getElementById('vr-meta').textContent = t('Фильм не найден.','Film not found.');
}
