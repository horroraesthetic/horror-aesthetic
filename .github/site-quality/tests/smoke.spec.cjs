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
