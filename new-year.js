/* Shared winter theme for the homepage, Android WebView and site navigation. */
(() => {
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
  if (initialTone() === 'newyear') {
    root.dataset.tone = 'newyear';
    if (themeColor) themeColor.content = '#060f1c';
    if (!document.querySelector('link[href$="new-year.css?v=2"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = base + 'new-year.css?v=2';
      document.head.append(css);
    }
  }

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
        this.refresh();
      };
      this.observer = new MutationObserver(() => this.refresh());
      this.observer.observe(root, {attributes:true, attributeFilter:['lang', 'data-tone', 'class']});
      this.motionChanged = () => this.refresh();
      reduced.addEventListener('change', this.motionChanged);
      this.refresh();
    }

    disconnectedCallback() {
      this.observer.disconnect();
      reduced.removeEventListener('change', this.motionChanged);
      this.stopEffects?.();
      this.stopEffects = null;
      clearTimeout(this.timer);
    }

    async syncEffects() {
      const active = () => this.isConnected && root.dataset.tone === 'newyear' &&
        !root.hasAttribute('data-ny-paused') && !root.classList.contains('ha-calm') && !reduced.matches;
      if (!active()) {
        this.stopEffects?.();
        this.stopEffects = null;
        return;
      }
      if (this.stopEffects) return;
      try {
        const {startWinter} = await import('./winter-lights.js?v=1');
        if (active() && !this.stopEffects) this.stopEffects = startWinter(this.querySelector('.ny-flakes'));
      } catch {
        // The illustration and collection still work if the optional effect is unavailable.
      }
    }

    refresh() {
      this.syncEffects();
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
      this.querySelector('.ny-watch span').textContent = ru ? '12 зимних хорроров' : '12 winter horror films';
      const paused = root.hasAttribute('data-ny-paused');
      const label = paused ? (ru ? 'Включить снег и огни' : 'Play snow and lights') : (ru ? 'Остановить снег и огни' : 'Pause snow and lights');
      const control = this.querySelector('.ny-motion');
      control.setAttribute('aria-label', label);
      control.title = label;
    }
  }

  customElements.define('ha-winter-scene', WinterScene);
})();
