/* Shared winter theme for the homepage, Android WebView and site navigation. */
(() => {
  const root = document.documentElement;
  const app = location.pathname.endsWith('/app/') || location.pathname.endsWith('/app/index.html');
  const base = '/horror-aesthetic/';
  const fromApp = app || navigator.userAgent.includes('HorrorAestheticApp') || new URLSearchParams(location.search).get('from') === 'app';
  const key = fromApp ? 'ha-app-tone' : 'ha-tone';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const defaultColor = themeColor?.content;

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
    if (!document.querySelector('link[href$="new-year.css?v=1"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = base + 'new-year.css?v=1';
      document.head.append(css);
    }
  }

  class WinterScene extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `
        <div class="ny-flakes" aria-hidden="true"></div>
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
      try { this.classList.toggle('ny-still', localStorage.getItem('ha-snow') === 'off'); } catch {}
      motion.onclick = () => {
        const paused = this.classList.toggle('ny-still');
        try { localStorage.setItem('ha-snow', paused ? 'off' : 'on'); } catch {}
        this.refresh();
      };
      this.observer = new MutationObserver(() => this.refresh());
      this.observer.observe(root, {attributes:true, attributeFilter:['lang', 'data-tone']});
      this.refresh();
    }

    disconnectedCallback() {
      this.observer.disconnect();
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
      this.querySelector('.ny-watch span').textContent = ru ? '12 зимних хорроров' : '12 winter horror films';
      const paused = this.classList.contains('ny-still');
      const label = paused ? (ru ? 'Включить снег' : 'Start snowfall') : (ru ? 'Остановить снег' : 'Pause snowfall');
      this.querySelector('.ny-motion').setAttribute('aria-label', label);
    }
  }

  customElements.define('ha-winter-scene', WinterScene);
})();
