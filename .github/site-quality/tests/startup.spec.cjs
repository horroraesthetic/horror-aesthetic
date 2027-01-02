const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, context, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort('blockedbyclient'));
});

test('home builds heavy sections on demand and translates them on return', async ({page}) => {
  const requests = [];
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.goto('./', {waitUntil:'domcontentloaded'});
  await expect(page.locator('.ga-invite')).toBeVisible();
  expect(requests.some(url => url.endsWith('/data/catalogue.json'))).toBe(false);
  await expect(page.locator('#scatter circle, #dA option, #lists-host li, #gal img')).toHaveCount(0);
  const tab = name => page.evaluate(name => { location.hash = name; }, name);
  await tab('stats');
  await expect(page.locator('#scatter circle').first()).toBeVisible();
  await page.locator('#dA').selectOption('2');
  await tab('lists');
  await expect(page.locator('#lists-host li').first()).toBeVisible();
  const heading = page.locator('#lists-host h3').first();
  const before = await heading.textContent();
  await tab('stats');
  await expect(page.locator('#dA')).toHaveValue('2');
  await page.locator('.lang button[data-l=en]').click();
  await tab('lists');
  await expect(heading).not.toHaveText(before);
  await tab('art');
  await expect(page.locator('#gal img').first()).toBeVisible();
});

test('app recovers from missing startup data and keeps review access without synopsis data', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let attempts = 0, catalogueRequests = 0;
  await page.route('**/data/daily.json', route => ++attempts === 1 ?
    route.fulfill({status:503, body:'unavailable'}) : route.continue());
  await page.route('**/data/catalogue.json', route => { catalogueRequests++; return route.continue(); });
  await page.route('**/data/films.json', route => route.abort());
  await page.goto('./app/', {waitUntil:'domcontentloaded'});
  await page.getByRole('button', {name:'Повторить'}).click();
  await expect(page.locator('.ga-invite')).toBeVisible();
  expect(catalogueRequests).toBe(0);
  await page.evaluate(() => { location.hash = 'film/ringu'; });
  const reader = page.locator('#fd a[href="#review/ringu"]');
  await reader.click();
  await expect(page.locator('#review-text p').first()).toBeVisible();
  expect(catalogueRequests).toBe(1);
  expect(errors).toEqual([]);
});

test('returning app viewers see saved films without fetching the world catalogue', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('ha-diary-unified-v1', '1');
    localStorage.setItem('ha-diary-v1', JSON.stringify({ ringu: { wl: 1, note: 'Смотреть вечером' } }));
  });
  let fetched = false;
  await page.route('**/data/catalogue.json', route => { fetched = true; return route.abort(); });
  await page.goto('./app/#lists/watchlist', {waitUntil:'domcontentloaded'});
  await expect(page.locator('.grid a[href="#film/ringu"]')).toBeVisible();
  await page.locator('.app-brand').click();
  await expect(page.locator('.ga-invite')).toBeVisible();
  expect(fetched).toBe(false);
  expect(await page.evaluate(() => window.HA_DIARY.get('ringu').note)).toBe('Смотреть вечером');
});

test('a late film lookup cannot overwrite a newer app view', async ({page}) => {
  let resume;
  const waiting = new Promise(resolve => { resume = resolve; });
  await page.route('**/data/catalogue.json', async route => { await waiting; await route.continue(); });
  const lookup = page.waitForRequest('**/data/catalogue.json');
  await page.goto('./app/#film/ringu', {waitUntil:'domcontentloaded'});
  await lookup;
  await page.locator('.ha-tabs [data-v="films"]').click();
  await expect(page.locator('#q')).toBeVisible();
  await page.locator('#q').fill('Ringu');
  resume();
  await page.evaluate(() => window.HA_DIARY.ready());
  await expect(page.locator('#q')).toHaveValue('Ringu');
  await expect(page.locator('.ft h1')).toHaveCount(0);
});

test.describe('offline shell', () => {
  test.use({serviceWorkers:'allow'});
  test('the app can reopen from the current cache after a network failure', async ({page, context, isMobile}) => {
    test.skip(!isMobile, 'Android web shell');
    await page.goto('./offline.html');
    await page.evaluate(async () => {
      // A stale manual download must not shadow the current shell.
      const manual = await caches.open('ha-offline');
      await manual.put(new URL('./app/', location.href), new Response('stale'));
    });
    await page.goto('./app/', {waitUntil:'domcontentloaded'});
    await expect(page.locator('.ga-invite')).toBeVisible();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    // Both temporary HTTP failures and being completely offline should
    // keep the last valid film index usable.
    await context.route('**/data/daily.json', route => route.fulfill({status:503,body:'service unavailable'}));
    const count = await page.evaluate(async () => (await (await fetch('../data/daily.json')).json()).length);
    expect(count).toBeGreaterThan(0);
    await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('.ga-invite').click();
    await page.getByRole('button', {name:'Случайный фильм'}).click();
    await expect(page.locator('.ga-c').first()).toHaveAttribute('href', /^#film\//);
    await page.goto('./collections/winter-midnight.html');
    await expect(page.locator('.winter-tools')).toBeVisible();
    const missing = await page.locator('.winter-grid').evaluate(async grid => {
      const assets = [...grid.querySelectorAll('img, a[href*="/reviews/"]')].map(el => el.src || el.href);
      const cached = await Promise.all(assets.map(url => caches.match(url)));
      return assets.filter((_,index) => !cached[index]?.ok);
    });
    expect(missing).toEqual([]);
    await page.goto('./app/#collection/winter-midnight');
    await page.locator('.winter-tools input').fill('Countdown 2012');
    await page.locator('.winter-random').click();
    await expect(page.locator('.ft h1')).toContainText('Обратный отсчёт');
  });
});

test('the encyclopedia waits for first use and preserves the candle game', async ({page}) => {
  await page.goto('./', {waitUntil:'domcontentloaded'});
  await expect(page.locator('.ga-invite')).toBeVisible();
  await expect(page.locator('#wiki-host .wk-tabs, #wk-defs')).toHaveCount(0);

  const visit = hash => page.evaluate(value => { location.hash = value; }, hash);
  await visit('wiki');
  await page.locator('.wk-tabs [data-w="ka"]').click();
  const candles = page.locator('#wk-cg');
  await candles.press('Enter');
  await expect(page.locator('#wk-cn b')).toHaveText('99');
  await visit('home');
  await expect(candles).toBeHidden();
  await page.locator('.lang button[data-l=en]').first().click();
  await visit('wiki');
  await expect(candles).toBeVisible();
  await expect(page.locator('#wk-cn b')).toHaveText('99');
  await expect(page.locator('#wk-defs')).toHaveCount(1);

  await page.reload({waitUntil:'domcontentloaded'});
  await expect(candles).toBeVisible();
  await expect(page.locator('#wk-cn b')).toHaveText('100');
});
