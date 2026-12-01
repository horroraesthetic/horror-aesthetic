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
  await expect(page).toHaveURL(/similar\/\?film=ringu$/);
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

test('the app recommends films and runs the AI picker inside the selected film screen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.route('https://horror-guide.phenomenonevil.workers.dev/', async route => {
    const {q, ctx} = route.request().postDataJSON();
    expect(q).toContain('Звонок (1998)');
    expect(q.toLowerCase()).toContain('без жести');
    expect(ctx).not.toContain('Звонок (1998)');
    await route.fulfill({json: {reply: 'F1 и F99.'}});
  });
  await page.goto('./app/#film/ringu', {waitUntil:'domcontentloaded'});
  const matcher = page.locator('#film-matcher');
  await expect(matcher.getByRole('heading', {name:'Похожие фильмы'})).toBeVisible();
  await expect(matcher.locator('a[href="#film/kairo"]')).toContainText('Техно-хоррор');
  await matcher.getByRole('button', {name:'ИИ-подбор', exact:true}).click();
  await matcher.getByRole('textbox').fill('Без жести');
  await matcher.getByRole('button', {name:'Подобрать с ИИ'}).click();
  const output = matcher.locator('.app-matcher-results');
  await expect(output.getByRole('heading', {name:'Выбор ИИ'})).toBeVisible();
  await expect(output.locator('a[href^="#film/"]')).toHaveCount(1);
  await output.getByRole('link').click();
  await expect(page).toHaveURL(/\/app\/#film\/(?!ringu$).+$/);
  await expect(matcher.getByRole('heading', {name:'Похожие фильмы'})).toBeVisible();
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
