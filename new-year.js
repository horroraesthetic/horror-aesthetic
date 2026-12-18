/* Shared winter theme for the homepage, Android WebView and site navigation. */
(() => {
  if (window.HASeason) return;
  const root = document.documentElement;
  const app = location.pathname.endsWith('/app/') || location.pathname.endsWith('/app/index.html');
  const base = '/horror-aesthetic/';
  const fromApp = app || navigator.userAgent.includes('HorrorAestheticApp') || new URLSearchParams(location.search).get('from') === 'app';
  const key = fromApp ? 'ha-app-tone' : 'ha-tone';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const defaultColor = themeColor?.content;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  try {
    root.toggleAttribute('data-ny-paused', localStorage.getItem('ha-snow') === 'off');
    if (localStorage.getItem('ha-calm') === 'true') root.classList.add('ha-calm');
  } catch {}

  function season(date) {
    if (date.getMonth() === 11) return String(date.getFullYear() + 1);
    if (date.getMonth() === 0 && date.getDate() <= 14) return String(date.getFullYear());
    return '';
  }

  function initialTone() {
    const year = season(new Date());
    try {
      // A manual selection made this season takes precedence on return visits.
      if (!year || localStorage.getItem(key + '-season') === year) {
        return localStorage.getItem(key) || 'kaidan';
      }
    } catch {}
    return year ? 'newyear' : 'kaidan';
  }

  function choose(tone) {
    root.dataset.tone = tone;
    if (themeColor) themeColor.content = tone === 'newyear' ? '#060f1c' : defaultColor;
    try {
      localStorage.setItem(key + '-season', season(new Date()));
      localStorage.setItem(key, tone);
    } catch {}
  }

  window.HASeason = {choose, initialTone};
  function ensureStyles() {
    if (document.querySelector('link[href$="new-year.css?v=3"]')) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = base + 'new-year.css?v=3';
    document.head.append(css);
  }
  if (initialTone() === 'newyear') {
    root.dataset.tone = 'newyear';
    if (themeColor) themeColor.content = '#060f1c';
    ensureStyles();
  }

  // The weather belongs to the document. Only the shrine comes and goes
  // when the app replaces its main view or the homepage changes tabs.
  let effects, scene;
  const active = () => root.dataset.tone === 'newyear' && !reduced.matches &&
    !root.hasAttribute('data-ny-paused') && !root.classList.contains('ha-calm');
  async function syncEffects() {
    if (!active()) {
      effects?.stop();
      effects = null;
      return;
    }
    if (effects || !document.body) return;
    ensureStyles();
    try {
      const {startWinter} = await import('./winter-lights.js?v=2');
      if (active() && !effects) {
        effects = startWinter();
        effects?.setScene(scene);
      }
    } catch {
      // Artwork and navigation still work when the optional animation is unavailable.
    }
  }
  new MutationObserver(syncEffects).observe(root, {
    attributes:true, attributeFilter:['data-tone', 'data-ny-paused', 'class']
  });
  reduced.addEventListener('change', syncEffects);
  window.addEventListener('storage', event => {
    if (event.key === 'ha-snow') root.toggleAttribute('data-ny-paused', event.newValue === 'off');
    if (event.key === 'ha-calm') root.classList.toggle('ha-calm', event.newValue === 'true');
  });
  if (document.body) syncEffects();
  else document.addEventListener('DOMContentLoaded', syncEffects, {once:true});

  class WinterScene extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
        <canvas class="ny-flakes" aria-hidden="true"></canvas>
        <div class="ny-copy">
          <div class="ny-edition"></div>
          <div class="ny-logo" lang="en">Horror<br>Aesthetic</div>
          <div class="ny-count" aria-live="off"></div>
          <a class="ny-watch"><span></span><i aria-hidden="true">→</i></a>
        </div>
        <button type="button" class="ny-motion"><span aria-hidden="true"></span></button>`;
      const watch = this.querySelector('.ny-watch');
      watch.href = app ? '#collection/winter-midnight' : base + 'collections/winter-midnight.html';
      const motion = this.querySelector('.ny-motion');
      motion.onclick = () => {
        const paused = root.toggleAttribute('data-ny-paused');
        try { localStorage.setItem('ha-snow', paused ? 'off' : 'on'); } catch {}
      };
      scene = this.querySelector('.ny-flakes');
      effects?.setScene(scene);
      this.observer = new MutationObserver(() => this.refresh());
      this.observer.observe(root, {attributes:true, attributeFilter:['lang', 'data-tone', 'data-ny-paused']});
      this.refresh();
    }

    disconnectedCallback() {
      this.observer.disconnect();
      if (this.contains(scene)) {
        scene = null;
        effects?.setScene(null);
      }
      clearTimeout(this.timer);
    }

    refresh() {
      clearTimeout(this.timer);
      if (root.dataset.tone !== 'newyear' || !this.isConnected) return;
      const ru = root.lang.startsWith('ru');
      const now = new Date();
      const year = season(now);
      const edition = this.querySelector('.ny-edition');
      const count = this.querySelector('.ny-count');
      edition.textContent = (ru ? 'Новый год' : 'New Year') + (year ? ' · ' + year : '');
      count.hidden = !year;
      if (year && now.getMonth() === 11) {
        const total = Math.ceil((new Date(+year, 0, 1) - now) / 60000);
        const days = Math.floor(total / 1440);
        const hours = Math.floor(total / 60) % 24;
        const minutes = total % 60;
        const time = ru ? [days + ' д', hours + ' ч', minutes + ' мин'] : [days + 'd', hours + 'h', minutes + 'm'];
        count.textContent = (ru ? 'До Нового года  ' : 'Until New Year  ') + time.slice(days ? 0 : hours ? 1 : 2).join('  ');
        this.timer = setTimeout(() => this.refresh(), 60000 - now.getTime() % 60000);
      } else {
        count.textContent = ru ? 'С Новым годом!' : 'Happy New Year!';
      }
      const films = Number(this.dataset.count);
      const forms = {one:'зимний хоррор', few:'зимних хоррора', many:'зимних хорроров'};
      this.querySelector('.ny-watch span').textContent = films
        ? films + ' ' + (ru ? forms[new Intl.PluralRules('ru').select(films)] : 'winter horror films')
        : (ru ? 'Зимние хорроры' : 'Winter horror films');
      const paused = root.hasAttribute('data-ny-paused');
      const label = paused ? (ru ? 'Включить снег и огни' : 'Play snow and lights') : (ru ? 'Остановить снег и огни' : 'Pause snow and lights');
      const control = this.querySelector('.ny-motion');
      control.setAttribute('aria-label', label);
      control.title = label;
    }
  }

  customElements.define('ha-winter-scene', WinterScene);
})();
