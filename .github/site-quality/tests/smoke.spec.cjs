const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, baseURL }) => {
  // Make the local functional checks independent of third-party font/media
  // availability. All first-party requests remain real. Lighthouse runs separately.
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return /^https?:$/.test(url.protocol) && url.origin !== origin
      ? route.abort('blockedbyclient')
      : route.continue();
  });
});

test('homepage renders with its real assets and initialized navigation', async ({ page, baseURL }) => {
  const errors = [];
  const failedAssets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const kind = response.request().resourceType();
    if (new URL(response.url()).origin === new URL(baseURL).origin
      && ['script', 'stylesheet'].includes(kind) && response.status() >= 400) {
      failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });
  const response = await page.goto('./', { waitUntil: 'domcontentloaded' });
  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(/Horror Aesthetic/i);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('meta[name="viewport"]')).toHaveCount(1);
  await expect(page.locator('.mast .hero')).toBeVisible();
  await expect(page.locator('nav.rail')).toBeVisible();
  await expect(page.locator('#filters button').first()).toBeVisible();
  await expect(page.locator('#bigs')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(errors, errors.join('\n')).toEqual([]);
  expect(failedAssets, failedAssets.join('\n')).toEqual([]);
});

test('language buttons switch the language and persist after reload', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  // The site moves the controls from the rail to the header after initialization.
  const ru = page.locator('.lang button[data-l="ru"]');
  const en = page.locator('.lang button[data-l="en"]');
  await expect(ru).toBeVisible();
  await expect(en).toBeVisible();
  await ru.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(ru).toHaveAttribute('aria-pressed', 'true');
  await expect(en).toHaveAttribute('aria-pressed', 'false');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await en.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(en).toHaveAttribute('aria-pressed', 'true');
});

test('section navigation updates visible content', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const catalog = page.locator('#filters button[data-f="catalog"]');
  await page.locator('#fx').click();
  await expect(catalog).toBeVisible();
  await catalog.click();
  await expect(catalog).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#catalog')).toBeVisible();
  await expect(page.locator('#about')).toBeHidden();
});

test('core archive routes and assets answer at the Pages base path', async ({ request }) => {
  for (const path of ['./reviews/', './database/', './articles/', './sitemap.xml', './feed.xml', './feed-ru.xml']) {
    const response = await request.get(path);
    expect(response.ok(), `${path}: HTTP ${response.status()}`).toBe(true);
  }
});

test('similar films retain the selected review and distinguish remakes by year', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'en'));
  await page.goto('./reviews/ringu.html', { waitUntil: 'domcontentloaded' });
  await page.locator('.ha-similar-open-review').click();
  await expect(page).toHaveURL(/reviews\/ringu.html#review-related-films$/);
  await expect(page.locator('#review-related-films').getByRole('heading', {name:'Similar films'})).toBeVisible();
  await page.goto('./similar/?film=ringu', {waitUntil:'domcontentloaded'});
  await expect(page.locator('#similar-heading')).toHaveText('Ringu');
  await expect(page.locator('.ha-similar-card').first()).toContainText('Pulse');

  await page.getByRole('searchbox').fill('The Blob');
  const choices = page.locator('.ha-similar-choice');
  await expect(choices.filter({ hasText: '1958' })).toBeVisible();
  await choices.filter({ hasText: '1988' }).click();
  await expect(page).toHaveURL(/similar\/\?film=the-blob-1988$/);
  await expect(page.locator('.ha-similar-card').first()).toContainText('Original and remake');
});

test('AI picks use archive films and fall back when the guide is unavailable', async ({ page }) => {
  let attempts = 0;
  await page.route('https://horror-guide.phenomenonevil.workers.dev/', async route => {
    const {q, ctx} = route.request().postDataJSON();
    expect(q).toContain('без жести');
    expect(ctx).not.toContain('Пульс (2001)');
    const ratings = [...ctx.matchAll(/Gore (\d)\/5/g)];
    expect(ratings.length).toBeGreaterThan(0);
    expect(ratings.every(match => Number(match[1]) <= 1)).toBe(true);
    expect(ctx.split('\n').every(row => row.includes('Японский хоррор'))).toBe(true);
    await route.fulfill(++attempts === 1 ?
      {json: {reply: 'F2, F2, F99 и выдуманное название.'}} :
      {status: 502, json: {error:'unavailable'}});
  });
  await page.goto('./similar/?film=kairo&mode=ai', {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('checkbox')).toBeChecked();
  await page.locator('#similar-ai-query').fill('Тихий японский хоррор без жести');
  await page.locator('#similar-ai-send').click();
  await expect(page.locator('#similar-ai-heading')).toHaveText('Выбор ИИ');
  await expect(page.locator('#similar-ai-cards .ha-similar-card')).toHaveCount(1);
  await expect(page.locator('#similar-ai-cards .ha-similar-review')).toHaveAttribute('href', /\/reviews\/.+\.html$/);
  await page.locator('#similar-ai-send').click();
  await expect(page.locator('#similar-ai-heading')).toHaveText('Подборка из архива');
  await expect(page.locator('#similar-ai-cards .ha-similar-card')).toHaveCount(4);
});

test('AI checks the requested runtime and diary before offering films to save', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.route('https://horror-guide.phenomenonevil.workers.dev/', route => {
    const {ctx, mode, automatic} = route.request().postDataJSON();
    if (automatic) return route.fulfill({json:{codes:['F1']}});
    expect(mode).toBe('rank');
    expect(ctx).not.toContain('Звонок (1998)');
    const minutes = Array.from(ctx.matchAll(/≈ (\d+) мин/g), match => Number(match[1]));
    expect(minutes).toHaveLength(ctx.split('\n').length);
    expect(minutes.every(value => value <= 100)).toBe(true);
    return route.fulfill({json:{codes:['F1','F1','F99']}});
  });
  await page.goto('./app/#film/ringu');
  await page.getByRole('button', {name:'Смотрел', exact:true}).click();
  await page.goto('./similar/?mode=ai');
  await page.locator('#similar-ai-query').fill('Японский хоррор до 100 минут, без жести, который я ещё не смотрел');
  await page.locator('#similar-ai-send').click();
  const card = page.locator('#similar-ai-cards .ha-similar-card');
  await expect(card).toHaveCount(1);
  await expect(card.locator('.ha-similar-reasons')).toContainText(/≈ \d+ мин/);
  const film = (await card.locator('.ha-similar-review').getAttribute('href')).match(/\/reviews\/([^/]+)\.html$/)[1];
  await card.getByRole('button', {name:/Хочу посмотреть/}).click();
  await expect(card.getByRole('button', {name:/В списке/})).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./app/#lists/watchlist');
  await expect(page.locator('.grid a[href="#film/' + film + '"]')).toBeVisible();
});

test('blind screening conceals the reviews and posters until a card is revealed', async ({ page }) => {
  await page.goto('./blind/', {waitUntil:'domcontentloaded'});
  const cards = page.locator('.ha-blind-card');
  await expect(cards).toHaveCount(3);
  await expect(page.locator('#blind-content img, #blind-content a')).toHaveCount(0);
  await page.locator('#blind-level').selectOption('0-1');
  await expect(cards.locator('.ha-blind-gore')).toHaveCount(3);
  expect((await cards.locator('.ha-blind-gore').allTextContents()).every(text => /[01]\/5$/.test(text))).toBe(true);
  await cards.first().getByRole('button').click();
  await expect(page.locator('#blind-title')).toBeVisible();
  await expect(page.locator('#blind-content img')).toHaveCount(1);
  await expect(page.locator('#blind-content a[href*="reviews/"]')).toHaveCount(1);
});

test('film connections distinguish remakes, directors and motifs', async ({ page }) => {
  await page.goto('./reviews/ringu.html', {waitUntil:'domcontentloaded'});
  await page.locator('.ha-connection-open-review').click();
  await expect(page).toHaveURL(/connections\/\?film=ringu$/);
  await expect(page.locator('[data-kind="versions"] a[href$="film=thering02"]')).toBeVisible();
  await expect(page.locator('[data-kind="directors"] a[href$="film=darkwater"]')).toContainText('Hideo Nakata');
  await page.locator('[data-kind="motifs"] a[href$="film=kairo"]').click();
  await expect(page).toHaveURL(/film=kairo$/);
  await expect(page.locator('#connection-title')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#connection-title')).toHaveText(/Ringu|Звонок/);
});

test('the app automatically ranks similar films at the bottom of the selected film screen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.route('https://horror-guide.phenomenonevil.workers.dev/', async route => {
    const {q, ctx, automatic} = route.request().postDataJSON();
    expect(automatic).toBe(true);
    if (q.includes('Ringu (1998)')) expect(ctx).not.toMatch(/^F\d+ Ringu \(1998\)/m);
    await route.fulfill({json: {codes: ['F2', 'F99', 'F2']}});
  });
  await page.goto('./app/#film/ringu', {waitUntil:'domcontentloaded'});
  const shelf = page.locator('#app-related-films');
  await shelf.scrollIntoViewIfNeeded();
  await expect(shelf).toHaveAttribute('data-order', 'ai');
  await expect(shelf.getByRole('heading', {name:'Похожие фильмы'})).toBeVisible();
  await expect(shelf.locator('.ha-shelf-card')).toHaveCount(6);
  await expect(shelf.locator('a[href="#film/kairo"]')).toContainText('Техно-хоррор');
  await expect(shelf.getByRole('textbox')).toHaveCount(0);
  expect(await shelf.evaluate(node => node.previousElementSibling.id)).toBe('film-viewer-reviews');
  await shelf.locator('.ha-shelf-card').first().click();
  await expect(page).toHaveURL(/\/app\/#film\/(?!ringu$).+$/);
  await expect(shelf.getByRole('heading', {name:'Похожие фильмы'})).toBeVisible();
});

test('app header search finds a specific release and preserves the watchlist on return', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./app/#home', {waitUntil:'domcontentloaded'});
  await page.locator('#ab-s').click();
  await expect(page).toHaveURL(/\/app\/#search$/);
  const search = page.getByRole('searchbox');
  await search.fill('Капля 1988');
  const result = page.locator('.hf-result');
  await expect(result).toHaveCount(1);
  await expect(result).toContainText('1988');
  const save = result.locator('.hf-secondary');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await result.locator('.hf-film').click();
  await expect(page).toHaveURL(/#film\/the-blob-1988$/);
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('Капля 1988');
  await expect(page.locator('.hf-secondary')).toHaveAttribute('aria-pressed', 'true');
});

test('site finder combines title aliases, subgenre and gore and links to connections', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./find/', {waitUntil:'domcontentloaded'});
  await page.getByRole('combobox', {name:'Поджанр'}).selectOption('techno');
  await page.getByRole('combobox', {name:'Уровень жести'}).selectOption('0-1');
  await page.getByRole('searchbox').fill('Кайро 2001');
  const result = page.locator('.hf-result');
  await expect(result).toHaveCount(1);
  await expect(result).toContainText('Жесть 1/5');
  await result.getByRole('link', {name:'Карта связей'}).click();
  await expect(page).toHaveURL(/connections\/\?film=kairo$/);
});

test('a film list from the app keeps its order and can be copied from the site', async ({ page, browser }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./app/#film/ringu', {waitUntil:'domcontentloaded'});
  await page.getByRole('link', {name:'Добавить в список', exact:true}).click();
  await page.getByRole('textbox', {name:'Название списка'}).fill('Японские хорроры на ночь');
  await page.getByRole('button', {name:'Создать список'}).click();
  const list = page.locator('.fl-films');
  await expect(list.locator('a')).toHaveAttribute('href', '#film/ringu');
  await page.getByText('Добавить фильмы', {exact:true}).click();
  await page.getByRole('searchbox').fill('Кайро 2001');
  await page.locator('.fl-candidates button').first().click();
  await list.getByRole('button', {name:/^Выше · /}).last().click();
  await expect(list.locator('a').first()).toHaveAttribute('href', '#film/kairo');
  await page.getByRole('link', {name:'Продолжить марафон'}).click();
  await page.locator('#fact [data-fa="w"]').click();
  await page.goBack();
  await expect(page.getByText('Просмотрено 1 / 2', {exact:true})).toBeVisible();
  await expect(page.getByRole('link', {name:'Продолжить марафон'})).toHaveAttribute('href', '#film/ringu');
  await page.getByRole('button', {name:'Поделиться списком'}).click();
  const share = page.getByRole('textbox', {name:'Ссылка на список'});
  await expect(share).toHaveValue(/\/my-lists\/#list=[vz]1-/);
  const recipient = await browser.newPage({serviceWorkers:'block'});
  try {
    await recipient.goto(await share.inputValue(), {waitUntil:'domcontentloaded'});
    await expect(recipient.getByRole('heading', {name:'Японские хорроры на ночь'})).toBeVisible();
    await expect(recipient.getByText('Просмотрено 0 / 2', {exact:true})).toBeVisible();
    await expect(recipient.locator('.fl-film-link').first()).toHaveAttribute('href', /\/reviews\/kairo\.html$/);
    await recipient.getByRole('button', {name:'Сохранить копию'}).click();
    await expect(recipient).toHaveURL(/\/my-lists\/\?list=[a-f0-9]{24}$/);
    await expect(recipient.getByRole('button', {name:'Поделиться списком'})).toBeVisible();
    await expect(recipient.locator('.fl-film-link').first()).toHaveAttribute('href', /\/reviews\/kairo\.html$/);
  } finally {
    await recipient.close();
  }
});

test('a film from a site review can be added to an existing personal list', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./my-lists/', {waitUntil:'domcontentloaded'});
  await page.getByRole('textbox', {name:'Название списка'}).fill('Кассета на выходные');
  await page.getByRole('button', {name:'Создать список'}).click();
  await expect(page.getByRole('heading', {name:'Кассета на выходные'})).toBeVisible();
  await page.goto('./reviews/ringu.html', {waitUntil:'domcontentloaded'});
  await page.getByRole('link', {name:'Добавить в список', exact:true}).click();
  await expect(page).toHaveURL(/\/my-lists\/\?film=ringu$/);
  await page.getByRole('button', {name:'Добавить', exact:true}).click();
  await expect(page.locator('.fl-film-link')).toHaveAttribute('href', /\/reviews\/ringu\.html$/);
  await expect(page.getByRole('heading', {name:'Кассета на выходные'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test('double features filter both films and save the viewing order', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./', {waitUntil:'domcontentloaded'});
  await page.getByRole('link', {name:'Двойной сеанс', exact:true}).click();
  await expect(page.getByRole('heading', {name:'После помех'})).toBeVisible();
  await expect(page.locator('.df-film h3')).toHaveText(['Звонок', 'Пульс']);
  await expect(page.getByRole('heading', {name:'Почему в таком порядке'})).toBeVisible();
  await page.getByRole('combobox', {name:'Тема', exact:true}).selectOption('body');
  await page.getByRole('combobox', {name:'Уровень жести'}).selectOption('low');
  await expect(page.getByRole('status')).toHaveText('Нет пар с такими настройками.');
  await page.getByRole('combobox', {name:'Уровень жести'}).selectOption('extreme');
  await expect(page.getByRole('heading', {name:'Один эксперимент'})).toBeVisible();
  await page.getByRole('button', {name:'Другая пара'}).click();
  await expect(page).toHaveURL(/\/double-feature\/\?pair=faces-and-mirrors$/);
  const links = page.locator('.df-film a');
  await expect(links.first()).toHaveAttribute('href', /\/reviews\/eyeswithout\.html$/);
  await expect(links.last()).toHaveAttribute('href', /\/reviews\/substance\.html$/);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading', {name:'Лицо в зеркале'})).toBeVisible();
  await page.getByRole('button', {name:'Сохранить в мои списки'}).click();
  await expect(page).toHaveURL(/\/my-lists\/\?list=[a-f0-9]{24}$/);
  await expect(page.locator('.fl-film-link').first()).toHaveAttribute('href', /\/reviews\/eyeswithout\.html$/);
  await expect(page.locator('.fl-film-link').last()).toHaveAttribute('href', /\/reviews\/substance\.html$/);
});

test('double features can skip a pair with a watched film', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'en'));
  await page.goto('./double-feature/?pair=after-the-static', {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading', {name:'After the Static'})).toBeVisible();
  await page.evaluate(() => window.HA_DIARY.set('kairo', {w:'2026-11-30'}));
  await page.getByRole('checkbox', {name:'Unwatched only'}).check();
  await expect(page.getByRole('heading', {name:'Flesh and Frequency'})).toBeVisible();
  await expect(page.locator('.df-film h3')).toHaveText(['Videodrome', 'Tetsuo: The Iron Man']);
  const width = await page.evaluate(() => ({content:document.documentElement.scrollWidth, viewport:document.documentElement.clientWidth}));
  expect(width.content).toBeLessThanOrEqual(width.viewport);
});

test('daily double feature changes by UTC day and preserves a shared programme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'en'));
  await page.clock.setFixedTime(new Date('2026-12-04T20:00:00Z'));
  await page.goto('./app/', {waitUntil:'domcontentloaded'});
  await page.getByRole('link', {name:'Today’s double feature'}).click();
  await expect(page.getByRole('heading', {name:'Today’s double feature'})).toBeVisible();
  const films = page.locator('.df-film h3');
  await expect(films).toHaveCount(2);
  const firstDay = await films.allTextContents();
  await expect(page.locator('.df-film a')).toHaveCount(2);
  await expect(page.locator('.df-film-note')).toHaveCount(2);

  await page.clock.setFixedTime(new Date('2026-12-05T00:00:00Z'));
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(films).toHaveCount(2);
  expect(await films.allTextContents()).not.toEqual(firstDay);

  await page.getByRole('link', {name:'Browse double features'}).click();
  await page.getByRole('link', {name:'Open screening'}).click();
  await expect(page).toHaveURL(url => /^[a-z0-9-]+~[a-z0-9-]+~[a-z]+$/.test(url.searchParams.get('programme')));
  await expect(films).toHaveCount(2);
  const shared = await films.allTextContents();
  await page.clock.setFixedTime(new Date('2026-12-06T00:00:00Z'));
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(films).toHaveText(shared);
});

test('the catalogue opens a film and the diary preserves separate viewing dates', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./?film=ringu#catalog', {waitUntil:'domcontentloaded'});
  const card = page.locator('#catg [data-card="ringu"]');
  await expect(card.locator('img')).toHaveAttribute('src', /ringu-archive\.webp$/);
  const want = card.getByRole('button', {name:'Хочу · Звонок'});
  await want.click();
  await expect(want).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.HA_DIARY.get('ringu').wl)).toBe(1);
  await card.getByRole('link', {name:/^Звонок/}).click();
  await expect(page).toHaveURL(/\/reviews\/ringu\.html$/);
  await expect(page.locator('.ha-review-lead h1')).toContainText('Звонок');
  expect(await page.locator('.ha-review-lead h1 .l-ru').evaluate(node => parseFloat(getComputedStyle(node).fontSize)))
    .toBeGreaterThanOrEqual(24);
  await expect(page.locator('.ha-review-tools .ha-cinema-toggle')).toHaveCSS('position', 'static');
  await expect(page.locator('.ha-review-lead [data-a="wl"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', {name:'Записать просмотр', exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.locator('#sr-date').fill('2024-01-03');
  await page.locator('#sr-rating').selectOption('7');
  await page.locator('#sr-note').fill('Первый просмотр');
  await page.getByRole('button', {name:'Сохранить', exact:true}).click();
  const entry = page.locator('.sr-card[data-id="ringu"]');
  await expect(entry).toContainText('Первый просмотр');
  await expect(page.locator('#sr-viewings')).toHaveText('1');
  await entry.getByRole('button', {name:'Пересмотр'}).click();
  await page.locator('#sr-date').fill('2024-01-08');
  await page.locator('#sr-rating').selectOption('9');
  await page.getByRole('button', {name:'Сохранить', exact:true}).click();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#sr-viewings')).toHaveText('2');
  await expect(page.locator('#sr-seen')).toHaveText('1');
  await expect(entry).toContainText('3.5/5');
  await entry.getByRole('button', {name:'Изменить'}).click();
  await expect(page.locator('#sr-dates')).toContainText('8 янв.');
  await expect(page.locator('#sr-dates')).toContainText('3 янв.');
});

test('the film diary imports legacy screenings and keeps their notes and status', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'en'));
  await page.goto('./screening-room/', {waitUntil:'domcontentloaded'});
  await expect(page.locator('#sr-import')).toBeEnabled();
  await page.locator('#sr-file').setInputFiles({
    name:'old-screenings.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,items:[
      {title:'Ringu', year:1998, status:'seen', watched:'2024-02-01', rating:4.5, note:'First watch'},
      {title:'An unlisted horror', year:2020, status:'planned', note:'Find on disc'},
    ]})),
  });
  await expect(page.locator('.sr-card[data-id="ringu"]')).toContainText('First watch');
  await page.locator('#sr-filter').selectOption('planned');
  await expect(page.locator('.sr-card')).toContainText('An unlisted horror');
  await expect(page.locator('.sr-card')).toContainText('Find on disc');
});

test('mobile homepage does not have horizontal document overflow', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile viewport check only');
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#filters button').first()).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 4);
});

test('creator links open the verified profile and ordinary profiles have no creator mark', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.route('**/rest/v1/rpc/read_public_profile', route => {
    const {profile_handle: handle} = route.request().postDataJSON();
    const isCreator = handle === '@creator' || handle === 'horroraesthetic';
    return route.fulfill({ json: {
      handle: isCreator ? 'horroraesthetic' : handle,
      display_name: 'HORROR AESTHETIC',
      is_creator: isCreator,
      favorites: [], reviews: [], lists: [],
    } });
  });

  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.ha-creator-card .ha-verified-badge')).toBeVisible();
  await page.getByRole('link', {name: /Создатель и разработчик сайта/}).click();
  await expect(page).toHaveURL(/\/account\/\?creator=1$/);
  await expect(page.getByText('Создатель и разработчик HORROR AESTHETIC', {exact:true})).toBeVisible();
  await expect(page.getByText('@horroraesthetic', {exact:true})).toBeVisible();
  await expect(page.getByRole('img', {name:'Верифицированный пользователь', exact:true})).toBeVisible();
  await page.getByRole('button', {name:'English'}).click();
  await expect(page.getByText('Creator and developer of HORROR AESTHETIC', {exact:true})).toBeVisible();
  await expect(page.getByRole('img', {name:'Verified user', exact:true})).toBeVisible();

  await page.goto('./team/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('link', {name: /Создатель и разработчик сайта/})).toHaveAttribute('href', '/horror-aesthetic/account/?creator=1');
  await page.goto('./account/?u=horroraesthetic', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#acc-creator-mark')).toBeVisible();
  await page.goto('./account/?u=ordinary_profile', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', {name:'HORROR AESTHETIC', exact:true})).toBeVisible();
  await expect(page.locator('#acc-creator-mark')).toBeHidden();
  await expect(page.locator('#acc-verified-badge')).toBeHidden();
});
