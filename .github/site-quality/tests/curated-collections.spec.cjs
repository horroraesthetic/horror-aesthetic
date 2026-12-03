const { test, expect } = require('@playwright/test');

test('the app lists curated and original collections with working film links', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./app/#lists');

  const tiles = page.locator('.collections .cv');
  await expect(tiles).toHaveCount(23);
  const techno = tiles.getByText('Техно-хоррор', { exact: true });
  const cover = await techno.evaluate(async (label) => {
    const tile = label.closest('.cv');
    const path = tile.style.getPropertyValue('--cv').slice(4, -1);
    const image = new Image();
    image.src = path;
    await image.decode();
    return image.naturalWidth;
  });
  expect(cover).toBeGreaterThan(0);

  await techno.click();
  await expect(page.getByRole('heading', { name: 'Техно-хоррор' })).toBeVisible();
  await expect(page.locator('#cg a.pc')).toHaveCount(9);
  await page.locator('#cg a[href="#film/kairo"]').click();
  await expect(page).toHaveURL(/#film\/kairo$/);
  await expect(page.locator('.fh h1')).toBeVisible();

  await page.goto('./app/#lists');
  await page.locator('#ab-l').click();
  await tiles.getByText('J-Horror and Japan', { exact: true }).click();
  await expect(page.locator('#cg a.pc').first()).toBeVisible();
  await page.goto('./app/#lists');
  await tiles.getByText('Found footage', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Found footage' })).toBeVisible();
  await expect(page.locator('#cg a.pc')).toHaveCount(14);
});

test('the world horror collection displays the same artwork on the web and in the app', async ({ page }) => {
  const slug = 'wd5313244';
  const image = new RegExp('/img/posters/' + slug + '-archive\\.webp$');

  await page.goto('./collections/world-horror.html');
  await expect(page.locator('.ha-world-posters img')).toHaveCount(152);
  const websiteFilm = page.locator('.ha-world-posters a[href="../reviews/' + slug + '.html"]');
  await expect(websiteFilm.locator('img')).toHaveAttribute('src', image);
  await websiteFilm.click();
  await expect(page.locator('article h1')).toContainText('2018');
  await expect(page.locator('article .hpst img')).toHaveAttribute('src', image);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', image);

  await page.goto('./app/#collection/world-horror');
  await expect(page.locator('#cg .pc img')).toHaveCount(152);
  const appFilm = page.locator('#cg a[href="#film/' + slug + '"]');
  await expect(appFilm.locator('img')).toHaveAttribute('src', image);
  await appFilm.click();
  const appPoster = page.locator('.fp img');
  await expect(appPoster).toHaveAttribute('src', image);
  expect(await appPoster.evaluate(async img => {
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  })).toEqual([400, 600]);
});
