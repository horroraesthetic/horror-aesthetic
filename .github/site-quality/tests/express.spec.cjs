const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const winter = require('../../../data/curated-collections.json').find(c => c.id === 'winter-midnight');

test.beforeEach(async ({page, baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(() => {
    if (!localStorage.getItem('ha-lang')) localStorage.setItem('ha-lang', 'ru');
  });
});

test('Midnight Express follows the local date, shares one night and keeps tickets and watchlist separate', async ({page, isMobile}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 26, 19));
  if (isMobile) await page.setViewportSize({width:320,height:780});
  await page.goto('./', {waitUntil:'domcontentloaded'});
  await page.locator('.ny-ride').click();
  await expect(page.locator('#theme')).toHaveText('Вагон без выхода');
  await expect(page.locator('#stops button')).toHaveCount(14);
  await expect(page.locator('#stops [aria-current]')).toBeInViewport();
  await expect(page.locator('canvas.ny-snowfall')).toHaveCount(0);
  await page.locator('#films [data-save]').first().click();
  await page.locator('#open').click();
  await expect(page.locator('#gift h3')).toHaveText('Возница');
  await page.locator('#gift [data-save]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#progress')).toContainText('01 / 14');
  await page.locator('#next').click();
  await expect(page.locator('#theme')).toHaveText('Обещание Юки-онны');
  await page.locator('#invite').click();
  await expect(page.locator('.ha-share-url')).toHaveValue('https://horroraesthetic.github.io/horror-aesthetic/express/?night=3');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#theme')).toHaveText('Обещание Юки-онны');
  await page.locator('#today').click();
  await expect(page.locator('#films [data-save]').first()).toHaveAttribute('aria-pressed','true');
  await page.locator('#open').click();
  await expect(page.locator('#gift [data-save]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#continue').click();
  await expect(page.locator('#pages')).not.toContainText('Эпилог');
  await expect(page.locator('#chapter')).toContainText('01 / 14');
  await page.locator('#collect').click();
  await expect(page.locator('#theme')).toHaveText('Не открывать после полуночи');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('all 42 screenings lead to winter reviews and unlock a season-specific ending in the app', async ({page}) => {
  await page.clock.setFixedTime(new Date(2027, 0, 1, 15));
  await page.goto('./app/#home');
  await page.locator('.ny-ride').click();
  await expect(page).toHaveURL(/express\/\?from=app$/);
  await expect(page.locator('#number')).toContainText('08');
  await page.locator('#language').click();
  await expect(page.locator('#theme')).toHaveText('Calendar glitch');
  await expect(page.locator('#winter')).toHaveAttribute('href','../app/#collection/winter-midnight');
  const ids = await page.evaluate(() => {
    const ids = [];
    for (const stop of document.querySelectorAll('#stops button')) {
      stop.click();
      document.querySelector('#open').click();
      ids.push(...Array.from(document.querySelectorAll('.film .review'), a => a.hash.replace('#review/', '')));
      document.querySelector('#gift').close();
    }
    return ids;
  });
  expect(new Set(ids).size).toBe(42);
  for (const id of ids) {
    expect(winter.films).toContain(id);
    expect(fs.existsSync(path.resolve(__dirname, '../../../reviews', id + '.html'))).toBe(true);
  }
  await page.locator('#read').click();
  await expect(page.locator('#pages')).toContainText('Epilogue');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#progress')).toContainText('14 / 14');
  await page.clock.setFixedTime(new Date(2027, 11, 25, 16));
  await page.goto('./express/?night=999');
  await expect(page.locator('#progress')).toContainText('00 / 14');
  await expect(page.locator('#number')).toContainText('25 December');
});
