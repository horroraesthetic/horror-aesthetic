const { test, expect } = require('@playwright/test');

const primary = ['Главная', 'Фильмы', 'Дневник', 'Списки', 'Профиль'];

test.beforeEach(async ({ page, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
});

test('the website keeps five sections and links collections to films and back', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./');
  const nav = page.locator('.ha-route-main');
  await expect(nav.getByRole('link')).toHaveText(primary);
  await nav.getByRole('link', { name: 'Фильмы', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Мировой каталог хоррора' })).toBeVisible();
  await expect(page).toHaveURL(/catalogue\/$/);
  await expect(nav.locator('[aria-current]')).toHaveText('Фильмы');

  await nav.getByRole('link', { name: 'Списки', exact: true }).click();
  await expect(page.locator('.ha-collection-grid li')).toHaveCount(23);
  await page.getByRole('link', { name: /Техно-хоррор/ }).click();
  await expect(page.locator('.ha-collection-films li')).toHaveCount(9);
  await expect(nav.locator('[aria-current]')).toHaveText('Списки');
  await page.locator('.ha-collection-films a[href="../reviews/kairo.html"]').click();
  await expect(nav.locator('[aria-current]')).toHaveText('Фильмы');
  await expect(page.locator('.ha-route-trail')).toHaveText('Все рецензии');

  const menu = page.getByRole('button', { name: 'Разделы', exact: true });
  await menu.click();
  const directory = page.getByRole('dialog', { name: 'Разделы сайта' });
  await expect(directory.getByRole('link', { name: 'Люди', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the app returns to the same collection tile and keeps app navigation on site pages', async ({ page }) => {
  await page.goto('./app/#lists');
  await expect(page.locator('.ha-tabs a')).toHaveText(primary);
  const lists = page.locator('.app-list-nav');
  await lists.getByRole('link', { name: /Хочу посмотреть/ }).click();
  await expect(page).toHaveURL(/#lists\/watchlist$/);
  await expect(lists.locator('[aria-current]')).toContainText('Хочу посмотреть');
  await lists.getByRole('link', { name: /Подборки/ }).click();

  const tile = page.locator('.collections [href="#collection/vampires"]');
  await tile.scrollIntoViewIfNeeded();
  const offset = await page.evaluate(() => scrollY);
  expect(offset).toBeGreaterThan(0);
  await tile.click();
  await expect(page.getByRole('heading', { name: 'Вампиры', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'К подборкам' }).click();
  await expect(page).toHaveURL(/#lists$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(offset, 0);

  await page.goto('./collections/');
  await page.goto('./app/#film/kairo');
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page).toHaveURL(/#films$/);
  await page.locator('.ha-tabs a[data-v="me"]').click();
  await page.getByRole('link', { name: 'Уведомления', exact: true }).click();
  await expect(page).toHaveURL(/account\/\?notifications=1&from=app$/);
  const nav = page.locator('.ha-route-shell[data-mode="app"] .ha-route-main');
  await expect(nav.locator('[aria-current]')).toHaveText('Профиль');
  await nav.getByRole('link', { name: 'Списки', exact: true }).click();
  await expect(page).toHaveURL(/app\/#lists$/);
  await expect(page.locator('.collections .cv')).toHaveCount(23);
});
