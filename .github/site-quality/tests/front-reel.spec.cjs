const {test, expect} = require('@playwright/test');
const catalogue = require('../../../data/catalogue.json');
const tags = new Map(require('../../../data/daily.json').map(row=>[row[0],row[6]]));

test.beforeEach(async({page,baseURL})=>{
  await page.addInitScript(()=>{ if(!localStorage.getItem('ha-lang')) localStorage.setItem('ha-lang','ru'); });
  const origin=new URL(baseURL).origin;
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue() : r.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
});

test('the front page opens search, browses picks and links each review to its film discussion', async({page,isMobile})=>{
  if(isMobile) await page.setViewportSize({width:320,height:780});
  const requests=[];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const shelf=page.locator('#fr-list');
  const first=shelf.locator('.fr-film').first();
  await expect(shelf.locator('.fr-film')).toHaveCount(12);
  await expect(page.locator('#bigs')).toBeInViewport();
  await first.scrollIntoViewIfNeeded();
  await expect.poll(()=>first.locator('img').evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
  expect(requests.some(p=>p.endsWith('/data/catalogue.json'))).toBe(false);
  await page.locator('[data-fr-step="1"]').click();
  await expect.poll(()=>shelf.evaluate(n=>n.scrollLeft)).toBeGreaterThan(0);
  await page.locator('.fr-genres button').nth(1).click();
  await expect(page.locator('.fr-genres [aria-pressed=true]')).toHaveText('J-хоррор');
  const items=await shelf.locator('.fr-film').evaluateAll(nodes=>nodes.map(n=>[
    n.querySelector('.fr-save').dataset.slug,n.querySelector('.fr-review').getAttribute('href'),
    n.querySelector('.fr-discuss').getAttribute('href')]));
  for(const [slug,review,talk] of items) {
    expect(tags.get(slug)).toContain('j-horror');
    expect(review).toBe('reviews/'+slug+'.html');
    expect(talk).toBe('profiles/?view=feed&film='+catalogue.find(r=>r[4]===slug)[0]);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
  await page.locator('#bigs').click();
  await expect(page.locator('#ha-command-search')).toBeFocused();
  await page.keyboard.press('Escape');
  await first.locator('.fr-discuss').click();
  await expect(page.locator('.club-room strong')).toBeVisible();
  await expect(page.locator('.club-call')).toBeVisible();
});

test('watchlist changes survive reload and language selection without overwriting diary fields', async({page})=>{
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const film=page.locator('.fr-film').first();
  const button=film.locator('.fr-save');
  await expect(button).toBeVisible();
  const slug=await button.getAttribute('data-slug');
  await page.evaluate(id=>window.HA_DIARY.set(id,{note:'В субботу',l:1}),slug);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(button).toHaveAttribute('aria-pressed','true');
  await page.locator('.lang button[data-l=en]').first().click();
  await expect(button).toHaveAccessibleName(/Remove from watchlist/);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','false');
  expect(await page.evaluate(id=>window.HA_DIARY.get(id),slug)).toMatchObject({note:'В субботу',l:1,wl:0});
  await page.evaluate(id=>window.HA_DIARY.set(id,{w:'2026-01-03'}),slug);
  await expect(button).toBeDisabled();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(button).not.toHaveAttribute('data-slug',slug);
});

test('failed poster data leaves search and the editorial catalogue accessible',async({page})=>{
  await page.route('**/data/posters.json',r=>r.abort());
  await page.goto('./',{waitUntil:'domcontentloaded'});
  await expect(page.locator('#front-reel')).toHaveClass(/fr-unavailable/);
  await expect(page.locator('#fr-list a')).toBeVisible();
  await expect(page.locator('#bigs')).toBeVisible();
});

test('Tomie keeps navigation legible and the last mood survives a reload', async({page})=>{
  await page.goto('./',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>window.HASeason.choose('tomie'));
  await page.locator('.fr-genres button').last().click();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('html')).toHaveAttribute('data-tone','tomie');
  await expect(page.locator('.ha-start-links a').last()).toHaveCSS('color','rgb(247, 233, 221)');
  await expect(page.locator('.ha-route-main a').last()).toHaveCSS('color','rgb(247, 233, 221)');
  await expect(page.locator('.fr-genres button').last()).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.fr-film')).toHaveCount(12);
});
