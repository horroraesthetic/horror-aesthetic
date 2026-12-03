const { test, expect } = require('@playwright/test');

test('the app lists curated and original collections with working film links', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.goto('./app/#lists');

  const tiles = page.locator('.collections .cv');
  await expect(tiles).toHaveCount(22);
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
