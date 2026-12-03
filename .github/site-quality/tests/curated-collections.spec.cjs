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
  await expect(page.locator('.ha-world-posters img')).toHaveCount(240);
  const websiteFilm = page.locator('.ha-world-posters a[href="../reviews/' + slug + '.html"]');
  await expect(websiteFilm.locator('img')).toHaveAttribute('src', image);
  await websiteFilm.click();
  await expect(page.locator('article h1')).toContainText('2018');
  await expect(page.locator('article .hpst img')).toHaveAttribute('src', image);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', image);

  await page.goto('./app/#collection/world-horror');
  await expect(page.locator('#cg .pc img')).toHaveCount(240);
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

test('the world horror filters find bilingual titles and keep selections when returning from a film', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'en'));
  await page.goto('./collections/world-horror.html');

  const filters = page.locator('.ha-world-filters');
  const country = filters.getByRole('combobox', { name: 'Country of production' });
  const query = filters.getByRole('searchbox', { name: 'Find a film in this collection' });
  const websiteFilms = page.locator('.ha-world-posters li:not([hidden])');
  await country.selectOption('Brazil');
  await expect(websiteFilms.locator('a[href="../reviews/wd77999190.html"]')).toBeVisible();
  await query.fill('Friendly Beast 2017');
  await expect(websiteFilms).toHaveCount(1);
  await expect(filters.getByRole('status')).toHaveText('1 of 240 films');
  await query.fill('Achoura');
  await expect(filters.getByRole('status')).toHaveText('0 of 240 films');
  await country.selectOption('France');
  await expect(websiteFilms.locator('a[href="../reviews/wd107577449.html"]')).toBeVisible();
  await filters.getByRole('button', { name: 'Clear' }).click();
  await expect(websiteFilms).toHaveCount(240);
  if (isMobile) {
    expect(await filters.evaluate(form => form.scrollWidth)).toBeLessThanOrEqual(320);
  }

  await page.goto('./app/#collection/world-horror');
  await country.selectOption('United Kingdom');
  await query.fill('Пиковая дама 1949');
  const appFilms = page.locator('#cg .pc:not([hidden])');
  await expect(appFilms).toHaveCount(1);
  await appFilms.click();
  await expect(page).toHaveURL(/#film\/wd7759019$/);
  await expect(page.locator('.fp img')).toHaveAttribute('src', /wd7759019-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Read the full review' })).toHaveAttribute('href', '#review/wd7759019');
  await page.getByRole('link', { name: 'Back to collection', exact: true }).click();
  await expect(query).toHaveValue('Пиковая дама 1949');
  await expect(country).toHaveValue('United Kingdom');
  await expect(appFilms).toHaveCount(1);
});
