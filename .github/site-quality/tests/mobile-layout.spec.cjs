const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, baseURL, isMobile }) => {
  test.skip(!isMobile, 'Covers the narrow mobile layout');
  const siteOrigin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === siteOrigin
      ? route.continue()
      : route.abort('blockedbyclient'));
});

test('returning visitors see clear genre cards and can still use the tone switch and Guide', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ha-lang', 'ru');
    localStorage.setItem('ha-first', String(Date.now() - 10 * 86400000));
    localStorage.setItem('ha-dlv', '7');
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const ring = page.locator('#spot-host .sp.ring');
  await ring.scrollIntoViewIfNeeded();
  await expect(ring).toBeVisible();
  await expect(page.locator('#spot-host .sp.slash')).toBeVisible();
  await expect(page.locator('#dec')).toHaveCount(0);

  await page.locator('.ha-route-effects summary').click();
  const tone = await page.locator('html').getAttribute('data-tone');
  await page.locator('#tnb').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-tone', tone);
  await page.locator('.ha-route-open').click();
  await page.getByRole('button', { name: 'Проводник', exact: true }).click();
  await expect(page.locator('#ga-box input')).toBeFocused();
  await expect(page.locator('#dec')).toHaveCount(0);
});

test('the welcome badge clears bottom navigation and tools remain in the section menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });

  const toast = page.locator('#toast');
  const dock = page.locator('.ha-route-main');
  await expect(toast).toHaveClass(/\bon\b/);
  await expect(dock).toBeVisible();
  const guide = await page.locator('ha-guide-card').boundingBox();
  const badge = await toast.boundingBox();
  expect(badge.y + badge.height <= guide.y || badge.y >= guide.y + guide.height).toBe(true);
  expect(await page.evaluate(() => {
    const toast = document.querySelector('#toast').getBoundingClientRect();
    const dock = document.querySelector('.ha-route-main').getBoundingClientRect();
    return dock.top - toast.bottom;
  })).toBeGreaterThan(0);

  const menu = page.locator('.ha-route-open');
  await menu.click();
  const sections = page.locator('.ha-route-dialog');
  await expect(sections.locator('.ha-route-quick-actions button:not([hidden])')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();

  const search = page.locator('#ha-site-search');
  const dialog = page.locator('#ha-command-search').locator('..').locator('..');
  const input = page.locator('#ha-command-search');
  await search.click();
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
  await expect(page.locator('#ga-fab')).toBeHidden();
  await expect(page.locator('.ha-shelf-trigger')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(search).toBeFocused();
  await expect(dock).toBeVisible();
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
