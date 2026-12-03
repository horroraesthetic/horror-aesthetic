(() => {
  const base = '/horror-aesthetic/';
  const root = document.documentElement;
  const path = location.pathname.slice(base.length).replace(/index\.html$/, '');
  if (!location.pathname.startsWith(base) || path === 'app/' || document.querySelector('.ha-route-shell')) return;

  const nativeApp = navigator.userAgent.includes('HorrorAestheticApp');
  const fromApp = nativeApp || new URLSearchParams(location.search).get('from') === 'app';
  const primary = [
    ['', 'Главная', 'Home', 'home', 'M3 11l9-8 9 8v9h-6v-6H9v6H3z'],
    ['catalogue/', 'Фильмы', 'Films', 'films', 'M4 4h16v16H4zm4 0v16m8-16v16M4 9h4m-4 6h4m8-6h4m-4 6h4'],
    ['screening-room/', 'Дневник', 'Diary', 'diary', 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zm0 13a3 3 0 0 1 3-3h11'],
    ['collections/', 'Списки', 'Lists', 'lists', 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'],
    ['account/', 'Профиль', 'Profile', 'me', 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21c0-4 4-6 8-6s8 2 8 6'],
  ];
  const groups = [
    ['Кино', 'Cinema', [
      ['catalogue/', 'Мировой каталог', 'World catalogue'],
      ['reviews/', 'Рецензии редакции', 'Editorial reviews'],
      ['film-reviews/', 'Рецензии зрителей', 'Viewer reviews'],
      ['directors/', 'Режиссёры', 'Directors'],
      ['timeline/', 'Хронология', 'Timeline'],
    ]],
    ['Что посмотреть', 'What to watch', [
      ['collections/', 'Подборки', 'Collections'],
      ['similar/?mode=ai', 'ИИ-подбор', 'AI picks'],
      ['blind/', 'Слепой сеанс', 'Blind screening'],
      ['double-feature/', 'Двойной сеанс', 'Double feature'],
      ['connections/', 'Карта связей', 'Film connections'],
    ]],
    ['Личное и общение', 'You and the community', [
      ['screening-room/', 'Дневник', 'Diary'],
      ['my-lists/', 'Мои списки', 'My lists'],
      ['account/', 'Мой профиль', 'My profile'],
      ['profiles/', 'Люди', 'People'],
      ['account/?messages=1', 'Сообщения', 'Messages'],
      ['account/?notifications=1', 'Уведомления', 'Notifications'],
    ]],
    ['Мир хоррора', 'Horror culture', [
      ['j-horror/', 'Японский хоррор', 'Japanese horror'],
      ['magazine/', 'Журнал', 'Magazine'],
      ['articles/', 'Статьи', 'Articles'],
      ['folklore/', 'Фольклор и ёкаи', 'Folklore and yōkai'],
      ['creepypasta/', 'Крипипасты', 'Creepypastas'],
      ['library/', 'Книги', 'Books'],
      ['games/', 'Игры', 'Games'],
      ['visual-archive/', 'Иллюстрации', 'Illustrations'],
      ['team/', 'Команда', 'The team'],
    ]],
  ];
  const appLinks = {'catalogue/':'catalogue', 'collections/':'lists', 'my-lists/':'my-lists', 'screening-room/':'diary'};
  const icon = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const lang = () => (root.dataset.l || root.lang).toLowerCase().startsWith('ru') ? 0 : 1;
  const t = (ru, en) => lang() === 0 ? ru : en;
  const exactPath = path.includes('/') ? path.split('/')[0] + '/' : path;
  const sections = {
    'screening-room/': 'diary', 'collections/': 'lists', 'my-lists/': 'lists', 'themes/': 'lists',
    'account/': 'me', 'profiles/': 'me',
    'catalogue/': 'films', 'reviews/': 'films', 'film-reviews/': 'films', 'find/': 'films', 'archives/': 'films', 'database/': 'films',
    'similar/': 'films', 'connections/': 'films', 'blind/': 'films', 'double-feature/': 'films',
    'directors/': 'films', 'timeline/': 'films',
  };
  const activeSection = () => sections[exactPath] ||
    (!path && /^#(?:catalog|reviews|duel)(?:$|-)/.test(location.hash) ? 'films' : 'home');
  function urlFor(page) {
    if (!fromApp) return base + page;
    if (appLinks[page]) return base + 'app/#' + appLinks[page];
    const url = new URL(base + page, location.origin);
    url.searchParams.set('from', 'app');
    return url.pathname + url.search + url.hash;
  }
  const element = (tag, className) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  };
  const shell = element('header', 'ha-route-shell');
  if (fromApp) shell.dataset.mode = 'app';
  const row = element('div', 'ha-route-row');
  const brand = element('a', 'ha-route-brand');
  brand.href = base + (fromApp ? 'app/#home' : '');
  brand.innerHTML = '<img src="' + base + 'app/torii-mark.webp" alt="" width="34" height="34"><span>HORROR AESTHETIC</span>';
  const navigation = element('nav', 'ha-route-main');
  const links = primary.map(([page, ru, en, view, drawing]) => {
    const link = element('a');
    link.href = fromApp ? base + 'app/#' + view : base + page;
    link.innerHTML = icon(drawing) + '<span></span>';
    navigation.append(link);
    return {link, ru, en, view};
  });
  const actions = element('div', 'ha-route-actions');
  const search = element('a', 'ha-route-search');
  search.id = 'ha-site-search';
  search.href = fromApp ? base + 'app/#search' : base + 'find/';
  search.innerHTML = icon('M15.5 15.5l5 5M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0');
  const open = element('button', 'ha-route-open');
  open.type = 'button';
  open.setAttribute('aria-haspopup', 'dialog');
  open.setAttribute('aria-controls', 'ha-section-directory');
  open.innerHTML = icon('M5 6h14M5 12h14M5 18h14') + '<span></span>';
  actions.append(search, open);
  row.append(brand, navigation, actions);
  shell.append(row);

  const dialog = element('dialog', 'ha-route-dialog');
  dialog.id = 'ha-section-directory';
  dialog.setAttribute('aria-labelledby', 'ha-directory-title');
  const panel = element('div', 'ha-route-panel');
  const heading = element('div', 'ha-route-heading');
  const title = element('h2');
  title.id = 'ha-directory-title';
  const close = element('button', 'ha-route-close');
  close.type = 'button';
  close.innerHTML = icon('M6 6l12 12M18 6 6 18');
  heading.append(title, close);
  const directory = element('div', 'ha-route-directory');
  const translations = [];
  groups.forEach(([ru, en, pages]) => {
    const group = element('div', 'ha-route-group');
    const label = element('h3');
    translations.push([label, ru, en]);
    group.append(label);
    pages.forEach(([page, ru, en]) => {
      const link = element('a');
      link.href = urlFor(page);
      translations.push([link, ru, en]);
      group.append(link);
    });
    directory.append(group);
  });
  panel.append(heading, directory);
  dialog.append(panel);
  const homeTools = document.getElementById('hdtools');
  const homeHero = document.querySelector('.mast > .hero');
  if (!path && homeTools && homeHero) {
    const effects = element('details', 'ha-route-effects');
    const summary = element('summary');
    translations.push([summary, 'Атмосфера', 'Atmosphere']);
    effects.append(summary, homeTools);
    homeHero.after(effects);
  }
  open.addEventListener('click', () => {
    dialog.showModal();
    close.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
    const link = event.target.closest('a');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
  });
  dialog.addEventListener('close', () => open.focus({preventScroll:true}));

  const parents = {
    'reviews/': ['Все рецензии', 'All reviews'],
    'collections/': ['Все подборки', 'All collections'],
    'directors/': ['Все режиссёры', 'All directors'],
    'articles/': ['Все статьи', 'All articles'],
    'creepypasta/': ['Все истории', 'All stories'],
    'magazine/': ['Журнал', 'Magazine'],
  };
  const parent = path !== exactPath && parents[exactPath];
  if (parent) {
    const trail = element('nav', 'ha-route-trail');
    const link = element('a');
    link.href = urlFor(exactPath);
    link.innerHTML = icon('M15 5l-7 7 7 7') + '<span></span>';
    trail.append(link);
    translations.push([link.lastElementChild, ...parent]);
    document.body.prepend(trail);
  }
  document.body.prepend(shell);
  document.body.append(dialog);
  document.body.classList.add('ha-route-ready');

  function localize() {
    navigation.setAttribute('aria-label', t('Основная навигация', 'Main navigation'));
    search.setAttribute('aria-label', t('Поиск', 'Search'));
    close.setAttribute('aria-label', t('Закрыть меню разделов', 'Close the section menu'));
    open.lastElementChild.textContent = t('Разделы', 'Sections');
    title.textContent = t('Разделы сайта', 'Site sections');
    translations.forEach(([node, ru, en]) => { node.textContent = t(ru, en); });
    links.forEach(({link, view, ru, en}) => {
      link.lastElementChild.textContent = t(ru, en);
      if (view === activeSection()) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  localize();
  addEventListener('hashchange', localize);
  document.getElementById('filters')?.addEventListener('click', () => queueMicrotask(localize));
  new MutationObserver(localize).observe(root, {attributes:true, attributeFilter:['lang', 'data-l']});

  if (fromApp && !nativeApp) document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.download || link.target || link.getAttribute('href').startsWith('#')) return;
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin || !target.pathname.startsWith(base) || target.pathname.startsWith(base + 'app/')) return;
    if (!target.pathname.endsWith('/') && !target.pathname.endsWith('.html')) return;
    target.searchParams.set('from', 'app');
    link.href = target.href;
  }, true);
})();
