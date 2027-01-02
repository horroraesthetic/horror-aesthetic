/* HORROR AESTHETIC — offline-first shell, network-first pages */
const CACHE_VERSION = 'ha-v408';
const MAX_RUNTIME_ENTRIES = 180;
const BASE = '/horror-aesthetic/';
const OFFLINE_URL = BASE + 'offline.html';
const SHELL = [
  BASE, BASE + 'index.html', OFFLINE_URL, BASE + 'posters/',
  BASE + 'manifest.webmanifest', BASE + 'favicon-48.png',
  BASE + 'home.css?v=210', BASE + 'enhancements.css?v=198', BASE + 'visual-refresh.css?v=3', BASE + 'enhancements.js?v=208',
  BASE + 'site-navigation.css?v=1', BASE + 'site-navigation.js?v=1', BASE + 'site-navigation.js?v=2', BASE + 'site-navigation.js?v=3', BASE + 'site-navigation.js?v=4', BASE + 'site-navigation.js?v=6',
  BASE + 'vote/', BASE + 'vote/index.html', BASE + 'vote/night.css?v=1', BASE + 'vote/night.js?v=1',
  BASE + 'main-site-upgrade.css?v=4', BASE + 'creator-profile.css?v=1', BASE + 'verified-badge.css?v=1', BASE + 'reviews-lite.js?v=4', BASE + 'home.js?v=228',
  BASE + 'lollipop.js?v=4', BASE + 'footer-scene.js?v=1', BASE + 'ambient.js?v=4', BASE + 'psy-banner.js?v=1', BASE + 'yokai.js?v=12', BASE + 'yokai-hd.js?v=12', BASE + 'yokai.css?v=4', BASE + 'daily.js?v=6', BASE + 'front-reel.js?v=3', BASE + 'home-picks.js?v=1', BASE + 'front-reel.css?v=6', BASE + 'diary.js?v=7', BASE + 'data/updates.json', BASE + 'data/daily.json', BASE + 'data/films.json', BASE + 'data/posters.json', BASE + 'data/gore.json', BASE + 'data/collections.json', BASE + 'listen.js?v=1', BASE + 'story-sound.js?v=1', BASE + 'daily.css?v=3', BASE + 'psy-banner.css?v=1', BASE + 'ambient.css?v=4', BASE + 'footer-scene.css?v=1', BASE + 'guide-yokai.js?v=1', BASE + 'assistant.js?v=7', BASE + 'assistant.css?v=7', BASE + 'tone-fixes.css?v=3', BASE + 'mag-gallery.css?v=1', BASE + 'lollipop.css?v=1', BASE + 'flashlight.css?v=1', BASE + 'flashlight.js?v=2', BASE + 'ha-effects.css?v=5', BASE + 'ha-effects.js?v=4', BASE + 'mobile-dock-fix.css?v=5',
  BASE + 'new-year.js?v=7', BASE + 'new-year.css?v=5', BASE + 'winter-lights.js?v=4', BASE + 'winter-lights.js?v=5',
  BASE + 'site-navigation.js?v=5', BASE + 'data/posters.json',
  BASE + 'night-prints-32/', BASE + 'night-prints-31/', BASE + 'night-prints/', BASE + 'night-prints/prints.css?v=3', BASE + 'night-prints/prints.js?v=2',
  BASE + 'express/', BASE + 'express/index.html', BASE + 'express/express.css?v=1',
  BASE + 'express/express.js?v=1', BASE + 'express/program.js?v=1',
  BASE + 'express/platform.webp', BASE + 'express/carriage.webp',
  BASE + 'img/winter-midnight.webp', BASE + 'collections/winter-midnight.html',
  BASE + 'new-year.js?v=3', BASE + 'collections/winter.css?v=1', BASE + 'collections/winter.js?v=2',
  BASE + 'comments.css?v=2', BASE + 'comments.js?v=2', BASE + 'diary.js?v=5',
  BASE + 'enhancements.js', BASE + 'enhancements.css',
  BASE + 'journeys.css?v=1', BASE + 'share-links.js?v=1',
  BASE + 'apk-card.css?v=2', BASE + 'apk-card.js?v=1', BASE + 'img/brand/android-launcher.webp',
  BASE + 'app/', BASE + 'app/index.html', BASE + 'app/app.css?v=19', BASE + 'app/app.js?v=64', BASE + 'diary.js?v=14', BASE + 'diary.js?v=15', BASE + 'diary.js?v=16', BASE + 'diary.js?v=17', BASE + 'diary.js?v=18',
  BASE + 'catalogue/', BASE + 'catalogue/index.html', BASE + 'catalogue/catalogue.js?v=18', BASE + 'catalogue/ai-picks.js?v=3',
  BASE + 'catalogue/catalogue.css?v=6', BASE + 'img/mag/tv-ghost.webp', BASE + 'film-library.js?v=4', BASE + 'film-library.js?v=9',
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
  BASE + 'account/bell.js?v=1', BASE + 'account/bell.css?v=1', BASE + 'profiles/search.js?v=3',
  BASE + 'profiles/directory.css?v=2', BASE + 'profiles/community.css?v=2', BASE + 'profiles/feed.js?v=3', BASE + 'profiles/films.js?v=1',
  BASE + 'img/mag/lantern-lane.webp',
  BASE + 'profiles/', BASE + 'profiles/index.html', BASE + 'profiles/page.js?v=6',
  BASE + 'profiles/social-media.css?v=1', BASE + 'profiles/stories.js?v=1', BASE + 'account/voice.js?v=1',
  BASE + 'profiles/clubs.js?v=1', BASE + 'profiles/clubs.css?v=1', BASE + 'profiles/unread.js?v=2',
  BASE + 'profiles/search.js?v=1', BASE + 'profiles/search-api.js?v=1', BASE + 'profiles/directory.css?v=1',
  BASE + 'film-library.js?v=1', BASE + 'film-library.js?v=2', BASE + 'data/catalogue.json', BASE + 'data/search-index.json',
  BASE + 'screening-room/index.html', BASE + 'screening-room/screening-room.js?v=4', BASE + 'screening-room/screening-room.css?v=3',
  BASE + 'diary.js?v=9', BASE + 'review-layout.css?v=1',
  BASE + 'diary.js?v=10', BASE + 'account/', BASE + 'account/index.html',
  BASE + 'account/config.js?v=1', BASE + 'account/page.js?v=15', BASE + 'account/account.css?v=4',
  BASE + 'account/profile-verification.js?v=1',
  BASE + 'account/connections.css?v=1', BASE + 'account/profile-connections.js?v=1',
  BASE + 'account/profile-hub.css?v=1', BASE + 'account/notifications.js?v=2',
  BASE + 'account/social.css?v=3', BASE + 'account/profile-art.js?v=1', BASE + 'account/inbox.js?v=6',
  BASE + 'account/profile-labels.js?v=1', BASE + 'img/mag/stairwell-red.webp',
  BASE + 'account/sync.js?v=1', BASE + 'account/sync-state.js?v=1', BASE + 'account/vendor/supabase-2.120.0.js',
  BASE + 'data/poster-rights.json', BASE + 'data/film-strip.json',
  BASE + 'viewer-reviews.js?v=1', BASE + 'viewer-reviews.js?v=2', BASE + 'viewer-reviews.css?v=1',
  BASE + 'film-reviews/', BASE + 'film-reviews/index.html', BASE + 'film-reviews/page.js?v=3',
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
  ].map(path => BASE + path),
  // Save winter artwork and editorial pages at low priority after the core shell.
  ...[
    'gremlins', 'wd122623143-archive', 'wd577360-archive', 'hansel-and-gretel-2007-archive',
    'wd121464794-archive', 'n2krampus15', 'rare-exports-2010-archive',
    'the-day-of-the-beast-1995-archive', 'inside', 'n2betterwatch16-archive',
    'calvaire-2004-archive', 'x2018-archive', 'wd1180803-archive', 'wd1190492-archive',
    'x3168-archive', 'wd5368033-archive', 'wd7514615-archive', 'wd107191803-archive',
    'wd115678089-archive', 'wd122974345-archive', 'wd60761713-archive', 'wd129039-archive',
    'wd4344590-archive', 'wd584506-archive', 'sheitan-archive', 'hellhouse-archive',
    'wd5889042-archive', 'tales-from-the-crypt-1972-archive', 'dead-of-night-1945-archive',
    'the-curse-of-the-cat-people-1944-archive', 'wd125473287-archive', 'wd35547853-archive',
    'winter-deadly-games-1989-archive', 'winter-the-nightmare-before-christmas-1993-archive',
    'winter-a-christmas-tale-2005-archive', 'winter-a-christmas-horror-story-2015-archive',
    'winter-anna-and-the-apocalypse-2017-archive',
    'winter-await-further-instructions-2018-archive',
    'winter-all-the-creatures-were-stirring-2018-archive',
    'winter-the-advent-calendar-2021-archive', 'winter-silent-night-2021-archive',
    'winter-the-leech-2022-archive', 'winter-the-apology-2022-archive',
    'winter-the-christmas-tapes-2022-archive', 'winter-a-creature-was-stirring-2023-archive',
    'winter-blood-beat-1983-archive', 'winter-adult-swim-yule-log-2022-archive',
    'winter-adult-swim-yule-log-2-branchin-out-2024-archive',
    'winter-a-christmas-carol-1984-archive', 'winter-a-christmas-carol-2009-archive',
    'winter-a-cadaver-christmas-2011-archive', 'winter-krampus-the-reckoning-2015-archive',
    'winter-krampus-unleashed-2016-archive', 'winter-mother-krampus-2017-archive',
    'winter-i-trapped-the-devil-2019-archive', 'winter-red-snow-2021-archive', 'blackxmas',
    'silent-night-deadly-night-1984-archive', 'terrifier3-archive', 'x3110-archive',
    'wd64760036-archive', 'wd115762254-archive', 'wd1254001-archive', 'x3023-archive',
    'x3092-archive', 'wd2532172-archive', 'x3095-archive', 'x3096-archive', 'x3097-archive',
    'wd3072245-archive', 'wd134386480-archive', 'x2971-archive', 'x2757-archive',
    'wd26720471-archive', 'wd125548682-archive', 'wd137321660-archive', 'wd5245639-archive',
    'wd7722760-archive', 'x1699-archive', 'wd20649221-archive',
    'winter-while-she-was-out-2008-archive', 'winter-secret-santa-2015-archive',
    'winter-good-tidings-2016-archive', 'winter-christmas-blood-2017-archive',
    'winter-secret-santa-2018-archive', 'winter-the-nights-before-christmas-2020-archive',
    'winter-the-killing-tree-2022-archive', 'winter-santa-isn-t-real-2023-archive',
    'winter-red-christmas-2016-archive', 'the-phantom-carriage-1921-archive',
    'terror-train-1980-archive', 'x3027-archive', 'x3009-archive', 'y2k-archive',
    'wd599861-archive', 'wd1391425-archive', 'wd17478856-archive', 'wd849656-archive',
    'wd779545-archive', 'winter-ghostbusters-ii-1989-archive', 'winter-countdown-2012-archive',
    'winter-new-year-new-you-2018-archive', 'winter-midnight-kiss-2019-archive',
    'winter-terror-train-2-2022-archive', 'winter-all-my-friends-are-dead-2020-archive',
    'thing-archive', 'the-thing-from-another-world-1951-archive', 'x1996-archive',
    'n2days30_07-archive', 'wd2471068-archive', 'wd2331577-archive', 'wd28864081-archive',
    'wd4655997-archive', 'wd5250193-archive', 'wd3520333-archive', 'wd6166723-archive',
    'wd555995-archive', 'wd4191895-archive', 'wd97181122-archive', 'wd155163-archive',
    'wd16251026-archive', 'wd124426106-archive', 'x2539-archive',
    'winter-antarctic-journal-2005-archive', 'winter-whiteout-2009-archive',
    'winter-terror-in-the-midnight-sun-1959-archive', 'winter-virus-1980-archive',
    'dead-snow-2009-archive', 'cold-prey-2006-archive', 'wd887961-archive',
    'blood-glacier-2013-archive', 'wd4449955-archive', 'wd1107829-archive', 'wd1107833-archive',
    'wd15733825-archive', 'x1886-archive', 'wd12127555-archive', 'wd537475-archive',
    'wd2483735-archive', 'wd7765018-archive', 'wd3491557-archive', 'wd7282867-archive',
    'wd17651417-archive', 'wd1583455-archive', 'wd5985339-archive', 'wd117714376-archive',
    'wd2583583-archive', 'x1739-archive', 'horror-express-1972-archive', 'x535-archive',
    'wd2228994-archive', 'wd25999859-archive', 'winter-the-grey-2011-archive',
    'winter-cold-ground-2017-archive', 'winter-break-2019-archive',
    'winter-let-it-snow-2020-archive', 'winter-the-retreat-2020-archive',
    'winter-cold-meat-2023-archive', 'winter-dead-in-3-days-2-2008-archive', 'shining-archive',
    'thelodge', 'misery', 'wd19427405-archive', 'x974-archive', 'wd98139865-archive',
    'wd2278469-archive', 'wd906578-archive', 'wd1145427-archive', 'x1810-archive',
    'x2759-archive', 'wd21528113-archive', 'crimsonpeak-archive', 'ghoststory-archive',
    'we-are-still-here-2015-archive', 'climax-2018-archive', 'pontypool', 'wd1256231-archive',
    'orphan-archive', 'brood', 'ginger-snaps-2-2004-archive', 'wd105986042-archive',
    'n2werewolveswithin21-archive', 'wd1962131-archive', 'blackphone2-archive', 'x2545-archive',
    'winter-the-chill-factor-1992-archive', 'winter-the-frozen-2012-archive',
    'winter-i-m-thinking-of-ending-things-2020-archive', 'winter-the-oak-room-2020-archive',
    'winter-no-exit-2022-archive', 'wd1060517-archive', 'kwaidan-archive', 'letmein',
    'wd1767142-archive', 'wd519594-archive', 'wd627295-archive', 'x3120-archive', 'n3letmein10',
    'trollhunter-2010-archive', 'wd101245207-archive', 'ginger-snaps-back-2004-archive',
    'wd815608-archive', 'x2686-archive', 'wd98925323-archive', 'wd21148916-archive',
    'winter-the-snow-woman-1968-archive', 'winter-snow-woman-2016-archive',
    'november-2017-archive', 'ravenous-1999-archive', 'isawdevil', 'wd1199722-archive',
    'wd22350825-archive', 'deadzone', 'wd6163904-archive', 'x1830-archive',
    'the-invisible-man-1933-archive', 'wd15728071-archive', 'wd589713-archive', 'x851-archive',
    'winter-hold-the-dark-2018-archive'
  ].flatMap(poster => [
    BASE + 'img/posters/' + poster + '.webp',
    BASE + 'reviews/' + poster.replace(/-archive$/, '') + '.html'
  ])
];

// Compare full request URLs so query-versioned shell assets are never evicted as runtime entries.
const SHELL_URLS = new Set(SHELL.map(url => new URL(url, self.location.origin).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // Let foreground navigation take priority over offline artwork and archives.
    // Share a small queue instead of competing for hundreds of connections.
    const urls = [...new Set([BASE, OFFLINE_URL, BASE + 'app/', BASE + 'data/daily.json', ...SHELL])];
    let next = 0;
    async function download() {
      while (next < urls.length) {
        const url = urls[next++];
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000);
        try {
          const refresh = url.endsWith('/') || /\.(html|xml|json)$/.test(url) ||
            url.startsWith(BASE + 'new-year.js') || url.startsWith(BASE + 'enhancements.js') ||
            url.startsWith(BASE + 'review-tools.js') || url.startsWith(BASE + 'site-navigation.') ||
            url.startsWith(BASE + 'film-library.js');
          await cache.add(new Request(url, {
            cache: refresh ? 'no-cache' : 'default', priority: 'low', signal: controller.signal,
          }));
        } catch {
          // A temporary outage during an update must not discard the last good copy.
          try {
            const previous = await caches.match(url);
            if (previous) await cache.put(url, previous);
          } catch { /* Optional asset, or storage is full. */ }
        } finally { clearTimeout(timer); }
      }
    }
    await Promise.all(Array.from({length: self.navigator.connection?.saveData ? 2 : 4}, download));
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
  if (SHELL_URLS.has(request.url)) return;
  const keys = await cache.keys();
  const runtimeKeys = keys.filter(key => !SHELL_URLS.has(new URL(key.url).href));
  if (runtimeKeys.length > MAX_RUNTIME_ENTRIES) {
    await Promise.all(runtimeKeys.slice(0, runtimeKeys.length - MAX_RUNTIME_ENTRIES).map(key => cache.delete(key)));
  }
}

// A manual offline download can be older than the active application shell.
// Only consult it for files absent from the current release.
async function saved(request) {
  try {
    return await caches.match(request, {cacheName: CACHE_VERSION}) ||
      await caches.match(request, {cacheName: 'ha-offline'});
  } catch { return undefined; }
}

const unavailable = () => new Response('', {status: 504, statusText: 'Gateway Timeout'});

async function fetchPageOrData(event, url) {
  const request = event.request;
  const page = request.mode === 'navigate';
  const fallback = (async () => {
    const exact = await saved(request);
    if (exact || !page || !url.search) return exact;
    // The static page reads filters, film IDs and app return links from location.
    if (url.pathname.endsWith('/') || url.pathname.endsWith('.html')) return saved(url.pathname);
  })();
  const network = (async () => {
    const response = await fetch(request);
    if (response.status >= 500 || [408, 429].includes(response.status)) {
      return (await fallback) || response;
    }
    if (response.ok && response.status !== 206) {
      // Do not replace good JSON with a portal's HTML sign-in/error page.
      if (url.pathname.endsWith('.json') && response.headers.get('content-type')?.includes('text/html')) {
        return (await fallback) || unavailable();
      }
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_VERSION).then(cache => storeBounded(cache, request, copy)).catch(() => {}));
    }
    return response;
  })().catch(async () => (await fallback) || (page && await saved(OFFLINE_URL)) || unavailable());

  // Always refresh, but a stalled network shouldn't freeze a return visit.
  event.waitUntil(network.then(() => {}));
  let timer;
  const slow = new Promise(resolve => {
    timer = setTimeout(async () => resolve((await fallback) || network), 2000);
  });
  try { return await Promise.race([network, slow]); }
  finally { clearTimeout(timer); }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE) ||
      url.pathname.startsWith(BASE + 'media/')) return;

  if (request.mode === 'navigate' || url.pathname.startsWith(BASE + 'data/') || url.pathname.endsWith('.xml')) {
    event.respondWith(fetchPageOrData(event, url));
    return;
  }

  event.respondWith((async () => {
    const cached = await saved(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.status !== 206) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_VERSION).then(cache => storeBounded(cache, request, copy)).catch(() => {}));
      }
      return response;
    } catch { return unavailable(); }
  })());
});
