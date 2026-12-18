const { test, expect } = require('@playwright/test');

test('New Year opens first, respects a new choice and links to the winter films in both editions', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.clock.setFixedTime(new Date(2026, 11, 26, 18));
  await page.addInitScript(() => {
    localStorage.setItem('ha-lang', 'ru');
    if (!localStorage.getItem('ha-tone')) localStorage.setItem('ha-tone', 'ringu');
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const scene = page.locator('ha-winter-scene');
  await expect(scene).toBeVisible();
  await expect(scene.locator('.ny-edition')).toHaveText('Новый год · 2027');
  await expect(scene.locator('.ny-count')).toContainText('До Нового года');
  await expect(scene.locator('a')).toHaveAttribute('href', /collections\/winter-midnight\.html$/);
  await page.locator('.ha-route-effects summary').click();
  await page.locator('#tnb').click();
  await expect(scene).toBeHidden();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'kaidan');

  await page.clock.setFixedTime(new Date(2027, 0, 1, 12));
  await page.goto('./app/#home');
  await expect(scene.locator('.ny-count')).toHaveText('С Новым годом!');
  await page.locator('#ab-l').click();
  await expect(scene.locator('.ny-count')).toHaveText('Happy New Year!');
  await scene.locator('a').click();
  await expect(page.locator('#cg .pc img')).toHaveCount(12);
  await page.goto('./app/#me');
  await page.locator('#app-season').click();
  await page.goto('./app/#home');
  await expect(scene).toBeHidden();
});

test('winter lights pause across visits and respect reduced motion', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 30, 12));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./app/#home');
  const snow = page.locator('ha-winter-scene canvas');
  const pause = page.locator('.ny-motion');
  const lights = () => page.locator('.ab').evaluate(el => getComputedStyle(el, '::before').animationName);
  await expect(snow).toHaveAttribute('width', /^\d+$/);
  expect(await lights()).toBe('ny-lights');
  await pause.click();
  await expect(snow).toBeHidden();
  expect(await lights()).toBe('none');
  await page.reload();
  await expect(pause).toBeVisible();
  await expect(snow).toBeHidden();
  await pause.click();
  await expect(snow).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause).toBeHidden();
  await expect(snow).toBeHidden();
  expect(await lights()).toBe('none');
});

test('the app lists curated and original collections with working film links', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./app/#lists');

  const tiles = page.locator('.collections .cv');
  await expect(tiles).toHaveCount(24);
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
  await expect(page.locator('.ha-world-posters img')).toHaveCount(264);
  const websiteFilm = page.locator('.ha-world-posters a[href="../reviews/' + slug + '.html"]');
  await expect(websiteFilm.locator('img')).toHaveAttribute('src', image);
  await websiteFilm.click();
  await expect(page.locator('article h1')).toContainText('2018');
  await expect(page.locator('article .hpst img')).toHaveAttribute('src', image);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', image);

  await page.goto('./app/#collection/world-horror');
  await expect(page.locator('#cg .pc img')).toHaveCount(264);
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
  await expect(filters.getByRole('status')).toHaveText('1 of 264 films');
  await query.fill('Achoura');
  await expect(filters.getByRole('status')).toHaveText('0 of 264 films');
  await country.selectOption('France');
  await expect(websiteFilms.locator('a[href="../reviews/wd107577449.html"]')).toBeVisible();
  await filters.getByRole('button', { name: 'Clear' }).click();
  await expect(websiteFilms).toHaveCount(264);
  if (isMobile) {
    expect(await filters.evaluate(form => form.scrollWidth)).toBeLessThanOrEqual(320);
  }

  await page.goto('./app/#collection/world-horror');
  await country.selectOption('Japan');
  await query.fill('Звон 2024');
  const appFilms = page.locator('#cg .pc:not([hidden])');
  await expect(appFilms).toHaveCount(1);
  await appFilms.click();
  await expect(page).toHaveURL(/#film\/wd124355779$/);
  await expect(page.locator('.fp img')).toHaveAttribute('src', /wd124355779-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Read the full review' })).toHaveAttribute('href', '#review/wd124355779');
  await page.getByRole('link', { name: 'Back to collection', exact: true }).click();
  await expect(query).toHaveValue('Звон 2024');
  await expect(country).toHaveValue('Japan');
  await expect(appFilms).toHaveCount(1);
});
