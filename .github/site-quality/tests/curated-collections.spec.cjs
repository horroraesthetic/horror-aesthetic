const { test, expect } = require('@playwright/test');
const winter = require('../../../data/curated-collections.json').find(c => c.id === 'winter-midnight');
const posters = require('../../../data/posters.json');
const reviewed = new Set(require('../../../data/daily.json').map(([id]) => id));

test('New Year opens first, respects a new choice and links to the winter films in both editions', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.clock.setFixedTime(new Date(2026, 11, 26, 18));
  await page.addInitScript(() => {
    localStorage.setItem('ha-lang', 'ru');
    if (!localStorage.getItem('ha-tone')) localStorage.setItem('ha-tone', 'ringu');
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const scene = page.locator('ha-winter-scene');
  const sky = page.locator('body > canvas.ny-snowfall');
  await expect(scene).toBeVisible();
  await expect(sky).toBeVisible();
  await expect(scene.locator('.ny-edition')).toHaveText('Новый год · 2027');
  await expect(scene.locator('.ny-count')).toContainText('До Нового года');
  await expect(scene.locator('a')).toHaveAttribute('href', /collections\/winter-midnight\.html$/);
  await expect(scene.locator('.ny-watch span')).toHaveText(winter.films.length + ' зимних хорроров');
  await page.locator('.ha-route-effects summary').click();
  await page.locator('#tnb').click();
  await expect(scene).toBeHidden();
  await expect(sky).toHaveCount(0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'kaidan');

  await page.clock.setFixedTime(new Date(2027, 0, 1, 12));
  await page.goto('./app/#home');
  await expect(scene.locator('.ny-count')).toHaveText('С Новым годом!');
  await page.locator('#ab-l').click();
  await expect(scene.locator('.ny-count')).toHaveText('Happy New Year!');
  await expect(scene.locator('.ny-watch span')).toHaveText(winter.films.length + ' winter horror films');
  await scene.locator('a').click();
  await expect(page.locator('#cg .pc img')).toHaveCount(winter.films.filter(id => posters[id]).length);
  await expect(page.locator('.winter-tools .winter-reviewed')).toHaveText('New reviews');
  await expect(sky).toBeVisible();
  await page.goto('./app/#me');
  await page.locator('#app-season').click();
  await expect(sky).toHaveCount(0);
  await page.goto('./app/#home');
  await expect(scene).toBeHidden();
});

for (const app of [false, true]) {
  test('winter catalogue filters, opens and restores films on ' + (app ? 'Android' : 'web'), async ({page, baseURL}) => {
    const origin = new URL(baseURL).origin;
    await page.route('**/*', route =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
    await page.goto(app ? './app/#collection/winter-midnight' : './collections/winter-midnight.html');
    const tools = page.locator('.winter-tools');
    const entries = page.locator('.winter-grid > [data-world-film]');
    const visible = page.locator('.winter-grid > [data-world-film]:visible');
    await expect(tools).toBeVisible();
    expect(winter.films.length).toBeGreaterThanOrEqual(220);
    expect(await entries.evaluateAll(nodes => nodes.map(n => n.dataset.worldFilm).sort())).toEqual([...winter.films].sort());
    await expect(visible).toHaveCount(24);
    await page.locator('.winter-more').click();
    await expect(visible).toHaveCount(48);
    const latest = require('../../../scripts/review-batches/batch27.json').map(r => r.id);
    expect(winter.latestReviews).toEqual(latest);
    const toggle = tools.locator('.winter-reviewed');
    await expect(toggle).toHaveText('Новые рецензии');
    await toggle.click();
    await expect(tools.locator('[role=status]')).toHaveText('Найдено ' + latest.length + ' из ' + winter.films.length);
    const more = page.locator('.winter-more');
    for (let count = 24; count < latest.length; count += 24) await more.click();
    expect(await visible.evaluateAll(nodes => nodes.map(n => n.dataset.worldFilm).sort())).toEqual([...latest].sort());
    await toggle.click();
    const reviewCount = winter.films.filter(id => reviewed.has(id)).length;
    expect(reviewCount).toBe(winter.films.length);
    await expect(tools.locator('[role=status]')).toHaveText('Найдено ' + reviewCount + ' из ' + winter.films.length);
    for (const {id} of winter.chapters) {
      const start = winter.chapters.findIndex(chapter => chapter.id === id);
      const next = winter.chapters[start + 1];
      const batch = winter.films.slice(winter.films.indexOf(winter.chapters[start].first),
        next ? winter.films.indexOf(next.first) : winter.films.length);
      await tools.locator('select[name=chapter]').selectOption(id);
      for (let count = 24; count < batch.length; count += 24) await more.click();
      await expect(visible.locator('img')).toHaveCount(batch.length);
      expect(await visible.evaluateAll(nodes => nodes.map(n => n.dataset.worldFilm).sort())).toEqual(batch.sort());
    }
    await tools.locator('button[type=reset]').click();
    const search = tools.locator('input');
    await search.fill('The Snow Woman 1968');
    await expect(visible).toHaveAttribute('data-world-film', 'winter-the-snow-woman-1968');
    await search.fill('Снежная женщина 1968');
    await expect(visible).toHaveAttribute('data-world-film', 'winter-the-snow-woman-1968');
    await search.fill('no-matching-film-9999');
    const pick = tools.locator('.winter-random');
    await expect(pick).toBeDisabled();
    await search.fill('');
    await tools.locator('select[name=chapter]').selectOption('midnight');
    const country = tools.locator('select[name=country]');
    await country.selectOption('Thailand');
    await expect(visible).toHaveAttribute('data-world-film','winter-countdown-2012');
    await pick.click();
    await expect(page.locator(app ? '.ft h1' : 'article h1')).toContainText('Обратный отсчёт');
    if (app) {
      await page.locator('#fd [href="#review/winter-countdown-2012"]').click();
      await expect(page.locator('#review-text p')).toHaveCount(3);
      await page.goBack({waitUntil:'domcontentloaded'});
      await expect(page.locator('.ft h1')).toBeVisible();
    } else {
      await expect(page.locator('article .body.l-ru p')).toHaveCount(3);
      await expect(page.locator('article .body.l-en p')).toHaveCount(3);
    }
    await page.goBack({waitUntil:'domcontentloaded'});
    await expect(country).toHaveValue('Thailand');
    await expect(visible).toHaveCount(1);
    await tools.locator('button[type=reset]').click();
    await expect(visible).toHaveCount(24);
  });
}

test('winter lights pause across visits and respect reduced motion', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 30, 12));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./app/#home');
  const snow = page.locator('ha-winter-scene canvas');
  const sky = page.locator('body > canvas.ny-snowfall');
  const pause = page.locator('.ny-motion');
  const lights = () => page.locator('.ab').evaluate(el => getComputedStyle(el, '::before').animationName);
  await expect(snow).toHaveAttribute('width', /^\d+$/);
  expect(await lights()).toBe('ny-lights');
  await pause.click();
  await expect(snow).toBeHidden();
  await expect(sky).toHaveCount(0);
  expect(await lights()).toBe('none');
  await page.reload();
  await expect(pause).toBeVisible();
  await expect(snow).toBeHidden();
  await expect(sky).toHaveCount(0);
  await pause.click();
  await expect(snow).toBeVisible();
  await expect(sky).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause).toBeHidden();
  await expect(snow).toBeHidden();
  await expect(sky).toHaveCount(0);
  expect(await lights()).toBe('none');
});

test('snow falls below the hero, on standalone pages and across app tabs', async ({page, baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.clock.setFixedTime(new Date(2026, 11, 28, 12));
  await page.emulateMedia({ reducedMotion:'no-preference' });
  const sky = page.locator('body > canvas.ny-snowfall');
  async function checkWeather() {
    await expect(sky).toBeVisible();
    await expect(sky).toHaveCSS('pointer-events','none');
    await expect(sky).toHaveAttribute('aria-hidden','true');
    await expect.poll(() => sky.boundingBox()).toEqual({ x:0, y:0, ...page.viewportSize() });
    // Sample the lower half. A transparent canvas or a frozen frame must fail.
    const sample = () => sky.evaluate(canvas => {
      const {width, height} = canvas;
      const pixels = canvas.getContext('2d').getImageData(0, height >> 1, width, height >> 1).data;
      let sum = 0;
      for (let i=3; i<pixels.length; i+=4) sum += pixels[i];
      return sum;
    });
    await expect.poll(sample).toBeGreaterThan(0);
    const initial = await sample();
    await expect.poll(sample).not.toEqual(initial);
  }
  await page.goto('./', {waitUntil:'domcontentloaded'});
  await expect(page.locator('.ga-invite')).toBeVisible();
  await page.evaluate(() => window.scrollTo({top:innerHeight*2,behavior:'instant'}));
  await expect(page.locator('ha-winter-scene')).not.toBeInViewport();
  await checkWeather();
  await page.evaluate(() => document.documentElement.classList.add('ha-calm'));
  await expect(sky).toHaveCount(0);
  await page.evaluate(() => document.documentElement.classList.remove('ha-calm'));
  await expect(sky).toHaveCount(1);
  for (const path of ['reviews/ringu.html','directors/alfred-hitchcock.html','app/#lists']) {
    await page.goto('./' + path, {waitUntil:'domcontentloaded'});
    await checkWeather();
  }
  const original = await sky.elementHandle();
  await page.locator('.ha-tabs [data-v=home]').click();
  await expect(page.locator('ha-winter-scene canvas')).toHaveAttribute('width', /^\d+$/);
  await page.locator('.ha-tabs [data-v=films]').click();
  await page.locator('#q').fill('Ringu');
  await expect(page.locator('#q')).toHaveValue('Ringu');
  expect(await original.evaluate(node => node.isConnected)).toBe(true);
  await expect(sky).toHaveCount(1);
});

test('the app lists curated and original collections with working film links', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./app/#lists');

  const tiles = page.locator('.collections .cv');
  await expect(tiles).toHaveCount(24);
  const techno = tiles.getByText('Техно-хоррор', { exact: true });
  const cover = await techno.evaluate(async (label) => {
    const tile = label.closest('.cv');
    const path = tile.style.getPropertyValue('--cv').slice(4, -1);
    const image = new Image();
    image.src = path;
    await image.decode();
    return image.naturalWidth;
  });
  expect(cover).toBeGreaterThan(0);

  await techno.click();
  await expect(page.getByRole('heading', { name: 'Техно-хоррор' })).toBeVisible();
  await expect(page.locator('#cg a.pc')).toHaveCount(9);
  await page.locator('#cg a[href="#film/kairo"]').click();
  await expect(page).toHaveURL(/#film\/kairo$/);
  await expect(page.locator('.fh h1')).toBeVisible();

  await page.goto('./app/#lists');
  await page.locator('#ab-l').click();
  await tiles.getByText('J-Horror and Japan', { exact: true }).click();
  await expect(page.locator('#cg a.pc').first()).toBeVisible();
  await page.goto('./app/#lists');
  await tiles.getByText('Found footage', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Found footage' })).toBeVisible();
  await expect(page.locator('#cg a.pc')).toHaveCount(14);
});

test('the world horror collection displays the same artwork on the web and in the app', async ({ page }) => {
  const slug = 'wd5313244';
  const image = new RegExp('/img/posters/' + slug + '-archive\\.webp$');

  await page.goto('./collections/world-horror.html');
  await expect(page.locator('.ha-world-posters img')).toHaveCount(264);
  const websiteFilm = page.locator('.ha-world-posters a[href="../reviews/' + slug + '.html"]');
  await expect(websiteFilm.locator('img')).toHaveAttribute('src', image);
  await websiteFilm.click();
  await expect(page.locator('article h1')).toContainText('2018');
  await expect(page.locator('article .hpst img')).toHaveAttribute('src', image);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', image);

  await page.goto('./app/#collection/world-horror');
  await expect(page.locator('#cg .pc img')).toHaveCount(264);
  const appFilm = page.locator('#cg a[href="#film/' + slug + '"]');
  await expect(appFilm.locator('img')).toHaveAttribute('src', image);
  await appFilm.click();
  const appPoster = page.locator('.fp img');
  await expect(appPoster).toHaveAttribute('src', image);
  expect(await appPoster.evaluate(async img => {
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  })).toEqual([400, 600]);
});

test('the world horror filters find bilingual titles and keep selections when returning from a film', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'en'));
  await page.goto('./collections/world-horror.html');

  const filters = page.locator('.ha-world-filters');
  const country = filters.getByRole('combobox', { name: 'Country of production' });
  const query = filters.getByRole('searchbox', { name: 'Find a film in this collection' });
  const websiteFilms = page.locator('.ha-world-posters li:not([hidden])');
  await country.selectOption('Brazil');
  await expect(websiteFilms.locator('a[href="../reviews/wd77999190.html"]')).toBeVisible();
  await query.fill('Friendly Beast 2017');
  await expect(websiteFilms).toHaveCount(1);
  await expect(filters.getByRole('status')).toHaveText('1 of 264 films');
  await query.fill('Achoura');
  await expect(filters.getByRole('status')).toHaveText('0 of 264 films');
  await country.selectOption('France');
  await expect(websiteFilms.locator('a[href="../reviews/wd107577449.html"]')).toBeVisible();
  await filters.getByRole('button', { name: 'Clear' }).click();
  await expect(websiteFilms).toHaveCount(264);
  if (isMobile) {
    expect(await filters.evaluate(form => form.scrollWidth)).toBeLessThanOrEqual(320);
  }

  await page.goto('./app/#collection/world-horror');
  await country.selectOption('Japan');
  await query.fill('Звон 2024');
  const appFilms = page.locator('#cg .pc:not([hidden])');
  await expect(appFilms).toHaveCount(1);
  await appFilms.click();
  await expect(page).toHaveURL(/#film\/wd124355779$/);
  await expect(page.locator('.fp img')).toHaveAttribute('src', /wd124355779-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Read the full review' })).toHaveAttribute('href', '#review/wd124355779');
  await page.getByRole('link', { name: 'Back to collection', exact: true }).click();
  await expect(query).toHaveValue('Звон 2024');
  await expect(country).toHaveValue('Japan');
  await expect(appFilms).toHaveCount(1);
});
