const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
});

test('world catalogue filters source records and preserves the diary and filter links', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./catalogue/');
  await expect(page.locator('.wc-totals')).toHaveText(/\d{2}\s\d{3} фильмов/);
  await expect(page.locator('.wc-film')).toHaveCount(30);
  await page.getByRole('button', { name: 'Показать ещё' }).click();
  await expect(page.locator('.wc-film')).toHaveCount(60);
  await page.getByRole('combobox', { name: 'Страна', exact: true }).selectOption('Q30');
  await page.getByRole('combobox', { name: 'Десятилетие', exact: true }).selectOption('2000');
  await page.getByRole('combobox', { name: 'Поджанр', exact: true }).selectOption('Q10663882');
  await page.getByRole('searchbox').fill('Alien Raiders');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await page.locator('.wc-film').click();
  await expect(page.getByRole('heading', { name: 'Чужеродное вторжение' })).toBeVisible();
  await expect(page.locator('.wc-credits')).toContainText('2008 · США · Бен Рок');
  await expect(page.locator('.wc-detail img')).toHaveAttribute('src', /wd3208-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Читать рецензию' })).toHaveAttribute('href', /reviews\/wd3208\.html$/);
  await expect(page.getByRole('link', { name: 'Рецензии зрителей' })).toHaveAttribute('href', /film=wd3208$/);
  await page.getByRole('button', { name: 'Хочу посмотреть', exact:true }).click();
  await expect(page.getByRole('button', { name: 'Хочу посмотреть', exact:true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Хочу посмотреть', exact:true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Все фильмы' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('Alien Raiders');
  await expect(page.getByRole('combobox', { name: 'Страна', exact: true })).toHaveValue('Q30');
  await page.getByRole('combobox', { name: 'Мои отметки' }).selectOption('want');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await expect(page.locator('.wc-personal')).toHaveText('Хочу посмотреть');
  await page.getByRole('button', { name: 'Убрать фильтр «США»' }).click();
  await expect(page.getByRole('combobox', { name: 'Страна', exact: true })).toHaveValue('');
  if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the app can open an imported film, save it and return to the same catalogue', async ({ page }) => {
  await page.goto('./app/#films');
  await page.getByRole('link', { name: 'Весь мировой каталог' }).click();
  await expect(page.locator('.ha-tabs [aria-current]')).toHaveText('Фильмы');
  await page.getByRole('combobox', { name: 'Страна', exact: true }).selectOption('Q252');
  await page.getByRole('searchbox').fill('Kuntilanak 2006');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await page.locator('.wc-film').click();
  await expect(page).toHaveURL(/#film\/wd6445089$/);
  await expect(page.getByRole('heading', { name: 'Кунтиланак', exact: true })).toBeVisible();
  await expect(page.locator('.fp img')).toHaveAttribute('src', /wd6445089-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Читать полную рецензию' })).toHaveAttribute('href', '#review/wd6445089');
  await page.getByRole('button', { name: 'Хочу', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Хочу', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const facets = page.getByRole('navigation', { name: 'Открыть в каталоге' });
  await facets.getByRole('link', { name: '2006', exact: true }).click();
  await expect(page).toHaveURL(/#catalogue\/year=2006$/);
  await expect(page.getByRole('combobox', { name: 'Год выпуска' })).toHaveValue('2006');
  await page.getByRole('combobox', { name: 'Мои отметки' }).selectOption('want');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await page.locator('.wc-film').click();
  await expect(page).toHaveURL(/#film\/wd6445089$/);
  await page.getByRole('link', { name: 'В мировой каталог' }).click();
  await expect(page.getByRole('combobox', { name: 'Мои отметки' })).toHaveValue('want');
  await page.goto('./app/#catalogue');
  await expect(page.getByRole('searchbox')).toHaveValue('Kuntilanak 2006');
  await expect(page.getByRole('combobox', { name: 'Страна', exact: true })).toHaveValue('Q252');
  await page.goto('./app/#lists/watchlist');
  await expect(page.locator('.grid a[href="#film/wd6445089"]')).toBeVisible();
});

test('a corrected release year keeps the existing catalogue and review links', async ({ page }) => {
  await page.goto('./catalogue/?film=wd5313244');
  await expect(page.getByRole('heading', { name: 'Дукун', exact: true })).toBeVisible();
  await expect(page.locator('.wc-credits')).toContainText('2018 · Малайзия');
  await expect(page.locator('.wc-detail img')).toHaveAttribute('src', /wd5313244-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Читать рецензию' }))
    .toHaveAttribute('href', /reviews\/wd5313244\.html$/);
  await page.getByRole('navigation', { name: 'Открыть в каталоге' })
    .getByRole('link', { name: '2018', exact: true }).click();
  await expect(page).toHaveURL(/\?year=2018$/);
  await expect(page.getByRole('combobox', { name: 'Год выпуска' })).toHaveValue('2018');
});

test('a new Letterboxd-linked film is available in both catalogues', async ({ page }) => {
  const search = 'A Terrible Night 1896';
  const letterboxd = 'https://letterboxd.com/film/a-terrible-night/';
  await page.goto('./catalogue/?source=letterboxd&q=' + encodeURIComponent(search));
  await expect(page.getByRole('combobox', { name: 'Кинобаза' })).toHaveValue('letterboxd');
  const result = page.locator('.wc-film');
  await expect(result).toHaveCount(1);
  await result.click();
  await expect(page.getByRole('heading', { name: 'Ужасная ночь', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'На Letterboxd' })).toHaveAttribute('href', letterboxd);
  await page.getByRole('link', { name: 'Все фильмы' }).click();
  await expect(page.getByRole('combobox', { name: 'Кинобаза' })).toHaveValue('letterboxd');

  await page.goto('./app/#catalogue/source=letterboxd&q=' + encodeURIComponent(search));
  await expect(result).toHaveCount(1);
  await result.click();
  await expect(page.getByRole('heading', { name: 'Ужасная ночь', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'На Letterboxd' })).toHaveAttribute('href', letterboxd);
});

test('catalogue AI only ranks films in the current filters and clears stale picks', async ({ page }) => {
  const guide = 'https://horror-guide.phenomenonevil.workers.dev/';
  let prompt;
  await page.route(guide, async route => {
    prompt = route.request().postDataJSON();
    await route.fulfill({json: {codes: ['F2', 'F99', 'F1', 'F1']}});
  });
  await page.goto('./catalogue/?country=Q17&year=2025');
  const panel = page.locator('.wc-ai');
  await panel.getByText('Подбор с ИИ', {exact:true}).click();
  await panel.getByRole('textbox').fill('Посоветуй фильмы на вечер');
  expect(prompt).toBeUndefined();
  await panel.getByRole('button', {name:'Подобрать', exact:true}).click();
  await expect(panel.getByRole('heading', {name:'Выбор ИИ'})).toBeVisible();
  const rows = prompt.ctx.split('\n');
  expect(prompt.mode).toBe('rank');
  expect(rows.length).toBeGreaterThanOrEqual(2);
  expect(rows.every(row => /\(2025\)/.test(row) && /J-Horror|Японский хоррор/.test(row))).toBe(true);
  await expect(panel.locator('.wc-film')).toHaveCount(2);
  await expect(panel.locator('.wc-film').first()).toHaveAttribute('href', /country=Q17&year=2025&film=/);
  await page.getByRole('combobox', {name:'Год выпуска'}).selectOption('2024');
  await expect(panel.locator('.wc-film')).toHaveCount(0);
  await expect(panel.getByRole('status')).toContainText('Фильтры изменились');
});

test('imported film facts and artwork appear on the website and in the app', async ({ page }) => {
  const film = 'wd133844433';
  await page.route('**/data/imported-editorial.json', route => route.fulfill({ json: {
    [film]: { source:'Q133844433', release:'2025-03-31', imdb:'tt32433566', minutes:115,
      languages:[['Indonesian', 'индонезийский язык']], cover:`${film}.webp` },
  } }));

  for (const [url, coverSelector] of [
    [`./catalogue/?film=${film}`, '.wc-detail img'],
    [`./app/#film/${film}`, '.fp img'],
  ]) {
    await page.goto(url);
    const facts = page.locator('.wc-film-facts');
    await expect(facts.getByRole('heading', { name:'Сведения о фильме' })).toBeVisible();
    await expect(facts.getByText('31 марта 2025', { exact:false })).toBeVisible();
    await expect(facts.getByText('115 мин')).toBeVisible();
    await expect(facts.getByText('индонезийский язык')).toBeVisible();
    await expect(facts.getByRole('link', { name:'IMDb' })).toHaveAttribute('href', 'https://www.imdb.com/title/tt32433566/');
    await expect(page.locator(coverSelector)).toHaveAttribute('src', new RegExp(`/img/imported-covers/${film}\\.webp$`));
    await expect(page.getByText('Обложка каталога HORROR AESTHETIC', { exact:true })).toBeVisible();
  }
});

test('the Android catalogue-only film automatically shows real films if AI is unavailable', async ({ page }) => {
  const guide = 'https://horror-guide.phenomenonevil.workers.dev/';
  let prompt;
  await page.route(guide, async route => {
    prompt = route.request().postDataJSON();
    await route.fulfill({status: 503, json: {error:'unavailable'}});
  });
  await page.goto('./app/#film/wd133844433');
  const panel = page.locator('#app-related-films');
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toHaveAttribute('data-order','catalogue');
  expect(prompt.q).toContain('Qodrat 2 (2025)');
  expect(prompt.ctx).not.toMatch(/^F\d+ Qodrat 2 \(2025\)/m);
  expect(prompt.ctx).toContain('Indonesia');
  await expect(panel.locator('.ha-shelf-card').first()).toHaveAttribute('href', /^#film\//);
  await expect(panel.getByRole('textbox')).toHaveCount(0);
});

test('the editorial review fills a poster shelf at the bottom', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({width:320,height:800});
  const guide = 'https://horror-guide.phenomenonevil.workers.dev/';
  await page.route(guide, async route => {
    const prompt = route.request().postDataJSON();
    expect(prompt.automatic).toBe(true);
    expect(prompt.q).toContain('(2001)');
    await route.fulfill({json: {codes: ['F1', 'F3']}});
  });
  await page.goto('./reviews/kairo.html');
  const panel = page.locator('#review-related-films');
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toHaveAttribute('data-order','ai');
  await expect(panel.locator('.ha-shelf-card')).toHaveCount(6);
  await expect(panel.locator('.ha-shelf-art img')).toHaveCount(6);
  await expect(panel.locator('.ha-shelf-reason').first()).toBeVisible();
  await expect(page.getByRole('link', {name:'Подобрать с ИИ', exact:true})).toHaveCount(0);
  expect(await panel.evaluate(node => node.previousElementSibling.className)).toBe('rel');
  if (isMobile) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await panel.getByRole('button', {name:'Следующие фильмы'}).click();
    await expect.poll(() => panel.locator('.ha-shelf-track').evaluate(track => track.scrollLeft)).toBeGreaterThan(0);
  }
});
