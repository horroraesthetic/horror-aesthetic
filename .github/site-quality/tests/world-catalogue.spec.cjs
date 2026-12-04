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
  await page.getByRole('button', { name: 'Хочу посмотреть' }).click();
  await expect(page.getByRole('button', { name: 'Хочу посмотреть' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Хочу посмотреть' })).toHaveAttribute('aria-pressed', 'true');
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
