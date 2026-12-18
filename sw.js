/* HORROR AESTHETIC — offline-first shell, network-first pages */
const CACHE_VERSION = 'ha-v370';
const MAX_RUNTIME_ENTRIES = 180;
const BASE = '/horror-aesthetic/';
const OFFLINE_URL = BASE + 'offline.html';
const SHELL = [
  BASE, BASE + 'index.html', OFFLINE_URL, BASE + 'posters/',
  BASE + 'manifest.webmanifest', BASE + 'favicon-48.png',
  BASE + 'home.css?v=210', BASE + 'enhancements.css?v=195', BASE + 'visual-refresh.css?v=3', BASE + 'enhancements.js?v=204',
  BASE + 'site-navigation.css?v=1', BASE + 'site-navigation.js?v=1', BASE + 'site-navigation.js?v=2',
  BASE + 'main-site-upgrade.css?v=4', BASE + 'creator-profile.css?v=1', BASE + 'verified-badge.css?v=1', BASE + 'reviews-more.js?v=27', BASE + 'home.js?v=222',
  BASE + 'lollipop.js?v=4', BASE + 'footer-scene.js?v=1', BASE + 'ambient.js?v=2', BASE + 'psy-banner.js?v=1', BASE + 'yokai.js?v=10', BASE + 'yokai-hd.js?v=10', BASE + 'yokai.css?v=4', BASE + 'daily.js?v=3', BASE + 'diary.js?v=7', BASE + 'data/updates.json', BASE + 'data/daily.json', BASE + 'data/films.json', BASE + 'data/posters.json', BASE + 'data/gore.json', BASE + 'data/collections.json', BASE + 'listen.js?v=1', BASE + 'story-sound.js?v=1', BASE + 'daily.css?v=3', BASE + 'psy-banner.css?v=1', BASE + 'ambient.css?v=2', BASE + 'footer-scene.css?v=1', BASE + 'guide-yokai.js?v=1', BASE + 'assistant.js?v=7', BASE + 'assistant.css?v=7', BASE + 'tone-fixes.css?v=3', BASE + 'mag-gallery.css?v=1', BASE + 'lollipop.css?v=1', BASE + 'flashlight.css?v=1', BASE + 'flashlight.js?v=2', BASE + 'ha-effects.css?v=5', BASE + 'ha-effects.js?v=4', BASE + 'mobile-dock-fix.css?v=5',
  BASE + 'new-year.js?v=2', BASE + 'new-year.css?v=2', BASE + 'winter-lights.js?v=1', BASE + 'img/new-year.webp',
  BASE + 'img/new-year-portrait.webp', BASE + 'img/winter-midnight.webp', BASE + 'collections/winter-midnight.html',
  BASE + 'comments.css?v=2', BASE + 'comments.js?v=2', BASE + 'diary.js?v=5',
  BASE + 'enhancements.js', BASE + 'enhancements.css',
  // Keep the 12 winter reviews and their artwork available after the first online visit.
  ...[
    'gremlins', 'blackxmas', 'n2krampus15', 'silent-night-deadly-night-1984-archive',
    'shining-archive', 'thelodge', 'misery', 'wd19427405-archive', 'kwaidan-archive',
    'letmein', 'dead-snow-2009-archive', 'ravenous-1999-archive'
  ].flatMap(poster => [
    BASE + 'img/posters/' + poster + '.webp',
    BASE + 'reviews/' + poster.replace(/-archive$/, '') + '.html'
  ]),
  BASE + 'journeys.css?v=1', BASE + 'share-links.js?v=1',
  BASE + 'apk-card.css?v=2', BASE + 'apk-card.js?v=1', BASE + 'img/brand/android-launcher.webp',
  BASE + 'app/', BASE + 'app/index.html', BASE + 'app/app.css?v=18', BASE + 'app/app.js?v=45', BASE + 'diary.js?v=14',
  BASE + 'catalogue/', BASE + 'catalogue/index.html', BASE + 'catalogue/catalogue.js?v=9', BASE + 'catalogue/ai-picks.js?v=3',
  BASE + 'catalogue/catalogue.css?v=4', BASE + 'img/ha-film-database-hero.webp', BASE + 'film-library.js?v=4',
  BASE + 'related-films.js?v=1', BASE + 'related-films.css?v=1', BASE + 'diary.js?v=11', BASE + 'data/curated-collections.json',
  BASE + 'collections/', BASE + 'collections/world-horror.html', BASE + 'collections/world-horror.css?v=2',
  BASE + 'collections/world-horror-filter.js?v=1', BASE + 'data/world-horror-filters.json',
  BASE + 'app/android-notifications.js?v=1', BASE + 'app/creator-badge.js?v=1',
  BASE + 'app/rituals.css?v=1', BASE + 'app/rituals.js?v=1', BASE + 'app/wrapped.js?v=1',
  BASE + 'app/night-data/rituals.json?v=1', BASE + 'app/night-data/stories.json?v=1',
  BASE + 'app/night-data/yokai.webp?v=1', BASE + 'app/night-data/challenge.webp?v=1',
  BASE + 'img/mag/lamp-cup.webp', BASE + 'img/mag/radio-stairs.webp', BASE + 'img/mag/vhs-ribbon.webp', BASE + 'img/mag/tv-vcr.webp',
  BASE + 'app/extreme-j-horror.webp', BASE + 'app/torii-mark.webp', BASE + 'app/startup-illustration.webp',
  BASE + 'app/fonts/playfair-latin.woff2', BASE + 'app/fonts/playfair-cyrillic.woff2', BASE + 'feed-reviews.xml',
  ...[
    'haunted-houses', 'cursed-objects', 'forests-wilderness', 'ghost-children', 'screens-and-tapes',
    'folk-horror', 'water', 'mirrors-and-doubles', 'possession', 'j-horror'
  ].map(name => BASE + 'app/cov/' + name + '.webp'),
  ...[
    'img/editorial/journal-articles/technology-as-a-modern-curse.webp',
    'img/editorial/articles/found-footage-language.webp',
    'img/mag/family-photo.webp', 'img/mag/darkroom-mirror.webp',
    'img/editorial/journal-articles/body-as-an-unstable-boundary.webp',
    'img/editorial/library/h-p-lovecraft.webp',
    'img/editorial/field-notes/body-and-identity.webp', 'img/mag/door-hand.webp',
    'img/editorial/articles/giallo-colour-of-fear.webp', 'img/mag/train-rain.webp',
    'img/editorial/journal-articles/ritual-repetition-and-fear.webp',
    'img/editorial/library/bram-stoker.webp'
  ].map(path => BASE + path),
  BASE + 'reference.css', BASE + 'reference.js', BASE + 'reference.js?v=2',
  BASE + 'editorial-covers.css?v=1', BASE + 'editorial-covers.css?v=2', BASE + 'editorial-covers.css?v=3',
  BASE + 'img/achievements/achievement-icons.webp',
  BASE + 'profiles/', BASE + 'profiles/index.html', BASE + 'profiles/page.js?v=2',
  BASE + 'profiles/search.js?v=1', BASE + 'profiles/search-api.js?v=1', BASE + 'profiles/directory.css?v=1',
  BASE + 'film-library.js?v=1', BASE + 'film-library.js?v=2', BASE + 'data/catalogue.json', BASE + 'data/search-index.json',
  BASE + 'screening-room/index.html', BASE + 'screening-room/screening-room.js?v=4', BASE + 'screening-room/screening-room.css?v=3',
  BASE + 'diary.js?v=9', BASE + 'review-layout.css?v=1',
  BASE + 'diary.js?v=10', BASE + 'account/', BASE + 'account/index.html',
  BASE + 'account/config.js?v=1', BASE + 'account/page.js?v=10', BASE + 'account/account.css?v=4',
  BASE + 'account/profile-verification.js?v=1',
  BASE + 'account/connections.css?v=1', BASE + 'account/profile-connections.js?v=1',
  BASE + 'account/profile-hub.css?v=1', BASE + 'account/notifications.js?v=1',
  BASE + 'account/social.css?v=3', BASE + 'account/profile-art.js?v=1', BASE + 'account/inbox.js?v=3',
  BASE + 'account/profile-labels.js?v=1', BASE + 'img/mag/stairwell-red.webp',
  BASE + 'account/sync.js?v=1', BASE + 'account/sync-state.js?v=1', BASE + 'account/vendor/supabase-2.120.0.js',
  BASE + 'data/poster-rights.json', BASE + 'data/film-strip.json',
  BASE + 'viewer-reviews.js?v=1', BASE + 'viewer-reviews.css?v=1',
  BASE + 'film-reviews/', BASE + 'film-reviews/index.html', BASE + 'film-reviews/page.js?v=2',
  BASE + 'review-tools.js', BASE + 'review-tools.js?v=2', BASE + 'reviews-index.js?v=2',
  BASE + 'similar/', BASE + 'similar/index.html', BASE + 'similar/picker.js?v=6', BASE + 'similar/ai-picker.js?v=3',
  BASE + 'similar/ai-picker.js?v=4', BASE + 'similar/ai-picker.js?v=5',
  BASE + 'viewing-data.js?v=1', BASE + 'viewing-data.js?v=2', BASE + 'viewing-guide.js?v=2', BASE + 'viewing-guide.css?v=1', BASE + 'data/viewing-guides.json',
  BASE + 'similar-films.js?v=3', BASE + 'similar-films.css?v=3',
  BASE + 'find/', BASE + 'find/index.html', BASE + 'find/picker.js?v=2', BASE + 'film-finder.js?v=1',
  BASE + 'similar-films.js?v=4', BASE + 'film-finder.css?v=1',
  BASE + 'similar-films.js?v=5', BASE + 'similar-films.js?v=8',
  BASE + 'similar-films.css?v=4', BASE + 'similar-films.css?v=5', BASE + 'diary.js?v=8',
  BASE + 'my-lists/', BASE + 'my-lists/index.html', BASE + 'my-lists/page.js?v=2',
  BASE + 'film-lists.js?v=2', BASE + 'film-list-store.js?v=2', BASE + 'film-lists.css?v=1', BASE + 'cinema-system.css?v=2',
  BASE + 'blind/', BASE + 'connections/', BASE + 'connections/index.html',
  BASE + 'double-feature/', BASE + 'double-feature/index.html', BASE + 'double-feature/page.js?v=3',
  BASE + 'double-feature/pairs.js?v=1', BASE + 'double-feature/double-feature.css?v=2', BASE + 'img/mag/red-chair.webp',
  BASE + 'data/daily-programme.json',
  BASE + 'discovery.js?v=1', BASE + 'discovery-data.js?v=1', BASE + 'discovery.css?v=1',
  ...[
    'archives/','directors/','timeline/','library/','folklore/','reviews/','articles/',
    'culture/','j-horror/','games/','visual-archive/','creepypasta/','team/','database/',
    'bestiarum/','journal/','screening-room/','field-notes/','glossary/','nightmare-archive/'
  ].map(path => BASE + path),
  ...[
    'img/ha-home-hero-v2.jpg','img/ha-folklore-hero-v2.jpg','img/editorial/nightmare-archive/hero.webp',
    'img/ha-jhorror-hero-v2.jpg','img/ha-reviews-cover-v2.jpg',
    'img/ha-jhorror-poster-v2.jpg','img/ha-dark-archive-cover-v2.jpg',
    'img/ha-library-cover-v2.jpg','img/posters/onibaba-archive.webp','img/posters/kuroneko-archive.webp','img/posters/hausu.webp','img/posters/ringu-archive.webp','img/posters/audition-archive.webp','img/posters/cure-archive.webp','img/posters/perfectblue-archive.webp','img/ha-games-cover-v2.jpg','img/ha-directors-cover-v2.jpg','img/ha-culture-cover-v2.jpg','img/ha-timeline-cover-v2.jpg'
  ].map(path => BASE + path)
];

// Compare full request URLs so query-versioned shell assets are never evicted as runtime entries.
const SHELL_URLS = new Set(SHELL.map(url => new URL(url, self.location.origin).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // Cache each shell entry independently: one missing optional page must
    // not prevent the new worker from installing.
    await Promise.all(SHELL.map(url => {
      // These stable URLs can change together when new reviews are published.
      const needsRefresh = url.startsWith(BASE + 'data/') || url === BASE + 'feed-reviews.xml' ||
        [BASE, BASE + 'index.html', BASE + 'app/', BASE + 'app/index.html'].includes(url) ||
        url.startsWith(BASE + 'review-tools.js') || url.startsWith(BASE + 'site-navigation.js') ||
        url.startsWith(BASE + 'film-library.js') || url.startsWith(BASE + 'site-navigation.css');
      const request = needsRefresh ? new Request(url, {cache: 'reload'}) : url;
      return cache.add(request).catch(() => null);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('ha-v') && key !== CACHE_VERSION)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function storeBounded(cache, request, response) {
  if (!response || !response.ok || response.type === 'opaque' || response.status === 206) return;
  await cache.put(request, response);
  const keys = await cache.keys();
  const runtimeKeys = keys.filter(key => !SHELL_URLS.has(new URL(key.url).href));
  if (runtimeKeys.length > MAX_RUNTIME_ENTRIES) {
    await Promise.all(runtimeKeys.slice(0, runtimeKeys.length - MAX_RUNTIME_ENTRIES).map(key => cache.delete(key)));
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(BASE + 'media/')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_VERSION);
          storeBounded(cache, request, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const cachedPage = await caches.match(request);
        if (cachedPage) return cachedPage;
        if ((url.pathname === BASE || url.pathname === BASE + 'index.html') && url.searchParams.has('film')) {
          const cataloguePage = await caches.match(BASE);
          if (cataloguePage) return cataloguePage;
        }
        if (url.search && ['reviews/', 'archives/', 'similar/', 'similar/index.html', 'connections/', 'connections/index.html',
          'my-lists/', 'my-lists/index.html', 'double-feature/', 'double-feature/index.html',
          'screening-room/', 'screening-room/index.html', 'account/', 'account/index.html', 'profiles/', 'profiles/index.html', 'find/', 'find/index.html',
          'film-reviews/', 'film-reviews/index.html']
          .some(path => url.pathname === BASE + path)) {
          const indexPage = await caches.match(url.pathname);
          if (indexPage) return indexPage;
        }
        const offlinePage = await caches.match(OFFLINE_URL);
        if (offlinePage) return offlinePage;
        return new Response('Offline', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  if (url.pathname.startsWith(BASE + 'data/') || url.pathname.endsWith('.xml')) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_VERSION);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request);
        return cached || new Response('', { status: 504 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_VERSION);
        storeBounded(cache, request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      return new Response('', { status: 504, statusText: 'Gateway Timeout' });
    }
  })());
});
