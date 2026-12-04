const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, baseURL, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
});

test('editorial viewing guides connect reviews, catalogue cards and tonight’s picks', async ({ page, isMobile }) => {
  await page.goto('./reviews/kairo.html');
  const guide = page.locator('.ha-viewing-guide');
  await expect(guide.getByRole('heading', { name: 'Как пугает фильм' })).toBeVisible();
  await expect(guide.locator('.ha-viewing-stats')).toContainText('≈ 119 мин');
  await expect(guide.locator('.ha-viewing-warnings')).not.toHaveAttribute('open', '');
  await guide.getByText('Предупреждения о содержании').click();
  await expect(guide.getByText('Суицид', { exact: true })).toBeVisible();
  await guide.getByRole('link', { name: 'Найти похожее на вечер' }).click();
  await expect(page).toHaveURL(/mode=tonight&like=kairo/);
  await expect(page.locator('.ha-tonight-reference')).toContainText('Пульс');
  await expect(page.locator('.ha-tonight-reasons').first()).toContainText('Общие мотивы');
  await expect(page.locator('.ha-tonight-card').getByRole('heading', { name: 'Пульс', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Японский техно-хоррор', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Время на фильм' })).toHaveValue('100');
  await expect(page.getByRole('combobox', { name: 'Жесть' })).toHaveValue('1');
  await expect(page.locator('.ha-tonight-card')).toHaveCount(3);
  const ring = page.locator('.ha-tonight-card').filter({ has: page.getByRole('heading', { name: 'Звонок', exact: true }) });
  await expect(ring).toContainText('≈ 95 мин');
  await ring.getByRole('button', { name: 'Хочу посмотреть — Звонок', exact: true }).click();
  await expect(ring.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pick for tonight', exact: true })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Time for a film' })).toHaveValue('100');
  await page.getByRole('button', { name: 'Русский', exact: true }).click();
  if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.goto('./catalogue/?film=ringu');
  await expect(guide.getByRole('heading', { name: 'Как пугает фильм' })).toBeVisible();
  await expect(guide.getByRole('link', { name: 'Найти похожее на вечер' })).toHaveAttribute('href', /mode=tonight&like=ringu/);
});

test('the app returns from a viewing guide to the same tonight filters', async ({ page }) => {
  await page.goto('./app/#home');
  await page.getByRole('link', { name: 'Подбери на вечер', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Подбери на вечер', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Японский техно-хоррор', exact: true }).click();
  await expect(page).toHaveURL(/#tonight\/motif=technology&country=JP&minutes=100&gore=1$/);
  const ring = page.locator('.ha-tonight-card').filter({ has: page.getByRole('heading', { name: 'Звонок', exact: true }) });
  await ring.getByRole('heading', { name: 'Звонок', exact: true }).getByRole('link').click();
  await expect(page).toHaveURL(/#film\/ringu$/);
  const guide = page.locator('.ha-viewing-guide');
  await expect(guide.getByRole('heading', { name: 'Как пугает фильм' })).toBeVisible();
  await expect(guide.getByRole('link', { name: 'Найти похожее на вечер' })).toHaveAttribute('href', '#tonight/like=ringu');
  await page.getByRole('button', { name: 'Смотрел', exact: true }).click();
  await page.getByRole('link', { name: 'К подбору на вечер' }).click();
  await expect(page.getByRole('combobox', { name: 'Страна' })).toHaveValue('JP');
  await page.getByRole('checkbox', { name: 'Скрыть просмотренные' }).check();
  await expect(ring).toHaveCount(0);
  await expect(page.locator('.ha-tonight-card')).toHaveCount(2);
});
