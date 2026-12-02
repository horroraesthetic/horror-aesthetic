const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, baseURL, isMobile }) => {
  test.skip(!isMobile, 'Covers the narrow mobile layout');
  const siteOrigin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === siteOrigin
      ? route.continue()
      : route.abort('blockedbyclient'));
});

test('the first-visit badge clears the dock and site search hides floating controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });

  const toast = page.locator('#toast');
  const dock = page.locator('.ha-command-trigger');
  const guide = page.locator('#ga-fab');
  await expect(toast).toHaveClass(/\bon\b/);
  await expect(dock).toBeVisible();
  expect(await page.evaluate(() => {
    const toast = document.querySelector('#toast').getBoundingClientRect();
    const dock = document.querySelector('.ha-command-trigger').getBoundingClientRect();
    return dock.top - toast.bottom;
  })).toBeGreaterThan(0);

  const search = page.locator('#sbtn');
  const dialog = page.getByRole('dialog');
  const input = page.locator('#ha-command-search');
  await expect(guide).toBeVisible();
  await search.click();
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
  await expect(guide).toBeHidden();
  await expect(dock).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(search).toBeFocused();
  await expect(guide).toBeVisible();

  await dock.click();
  await expect(input).toBeFocused();
  await expect(guide).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dock).toBeFocused();
});

for (const scenario of [
  { width: 320, missingImages: false },
  { width: 390, missingImages: true },
]) {
  test(`journal stays inside a ${scenario.width}px viewport${scenario.missingImages ? ' with unavailable art' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width: scenario.width, height: 844 });
    if (scenario.missingImages) {
      await page.route('**/img/mag/**', route => route.abort('failed'));
    }
    await page.goto('./magazine/', { waitUntil: 'domcontentloaded' });
    const firstFrame = page.locator('.mt-fr img').first();
    await firstFrame.scrollIntoViewIfNeeded();
    await expect.poll(() => firstFrame.evaluate((img, missing) => img.complete && (img.naturalWidth === 0) === missing, scenario.missingImages)).toBe(true);
    for (const language of ['en', 'ru']) {
      const languageControl = page.locator(`header .lang [data-l="${language}"]`);
      await languageControl.click();
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(scenario.width);
    }
  });
}
