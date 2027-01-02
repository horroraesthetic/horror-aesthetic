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

test('personal picks use diary signals locally and keep recent reviews and editorial picks separate',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('ha-diary-v1',JSON.stringify({
    ringu:{w:'2026-01-02',r:10,note:'private text'},cure:{w:'2026-01-03',r:8}
  })));
  const requests=[];
  page.on('request',r=>requests.push(r.url()+' '+(r.postData()||'')));
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const shelf=page.locator('#fr-list');
  await expect(shelf.locator('.fr-film')).toHaveCount(12);
  await expect(shelf.locator('.fr-reason').first()).toHaveText(/Звонок|Исцеление/);
  await expect(shelf.locator('[data-slug="ringu"],[data-slug="cure"]')).toHaveCount(0);
  await page.locator('.fr-tabs [data-view="reviews"]').click();
  await expect(shelf.locator('.fr-reason').first()).toContainText(/\d/);
  const review=await page.evaluate(async()=>{
    const rss=new DOMParser().parseFromString(await (await fetch('feed-reviews.xml')).text(),'application/xml');
    return rss.querySelector('item link').textContent;
  });
  expect(review).toContain(await shelf.locator('.fr-review').first().getAttribute('href'));
  await page.locator('.fr-tabs [data-view="weekly"]').click();
  await expect(page.locator('.fr-context')).toContainText('Выбор редакции');
  await expect(shelf.locator('.fr-film')).toHaveCount(12);
  await page.locator('.fr-tabs [data-view="friends"]').click();
  await expect(page.locator('.fr-signin')).toHaveAttribute('href','account/');
  expect(requests.some(r=>/private text|home_activity/.test(r))).toBe(false);
  // A nonempty diary already loads the shared catalogue to resolve legacy IDs.
  expect(requests.filter(r=>/data\/catalogue\.json/.test(r)).length).toBeLessThanOrEqual(1);
  await page.locator('.fr-tabs [data-view="personal"]').click();
  await expect(shelf.locator('.fr-reason').first()).toBeVisible();
});

test('community panels hide spoilers, resolve catalogue keys and clear on logout',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('ha-account-auth-v1',JSON.stringify({
    access_token:'fixture-access',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,
    token_type:'bearer',user:{id:'00000000-0000-0000-0000-000000000001',aud:'authenticated'}
  })));
  await page.route('**/rest/v1/account_sync**',r=>r.fulfill({json:null}));
  await page.route('**/rpc/list_profile_notifications',r=>r.fulfill({json:{items:[],news_seen:[],unread:0}}));
  const post={kind:'post',handle:'ghost',display_name:'Фантом',id:'72',created_at:'2026-12-24T11:00:00Z',
    film_id:'onecut',excerpt:'Do not display',spoiler:true};
  await page.route('**/rpc/home_activity',r=>r.fulfill({json:{
    friends:[post,{...post,id:'4',kind:'review',spoiler:false,excerpt:'An excellent film'}],
    weekly:[{film_id:'onecut',viewers:3}]
  }}));
  await page.goto('./',{waitUntil:'domcontentloaded'});
  await page.locator('.fr-tabs [data-view="weekly"]').click();
  await expect(page.locator('.fr-reason').first()).toContainText('Зрителей: 3');
  await expect(page.locator('.fr-review').first()).toHaveAttribute('href','reviews/one-cut-of-the-dead.html');
  await page.locator('.fr-tabs [data-view="friends"]').click();
  await expect(page.locator('.fr-post')).toHaveCount(2);
  await expect(page.locator('.fr-post').first()).not.toContainText('Do not display');
  await expect(page.locator('.fr-open').first()).toHaveAttribute('href','profiles/?view=feed&post=72');
  await expect(page.locator('.fr-open').last()).toHaveAttribute('href','film-reviews/?film=onecut');
  await page.evaluate(()=>{
    localStorage.removeItem('ha-account-auth-v1');
    document.dispatchEvent(new CustomEvent('ha-account-session'));
  });
  await expect(page.locator('.fr-post')).toHaveCount(0);
  await expect(page.locator('.fr-context')).toContainText('Войти');
});

test('night pick changes film, follows language and saves without losing diary notes', async ({page,isMobile}) => {
  if(isMobile) await page.setViewportSize({width:320,height:780});
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const pick=page.locator('#night-pick');
  const review=pick.locator('.np-read');
  const save=pick.locator('.np-save');
  await expect(save).toBeVisible();
  await expect(pick.locator('.np-summary')).not.toBeEmpty();
  await expect(page.locator('#bigs')).toBeInViewport();
  const first=await review.getAttribute('href');
  expect(first).toMatch(/^reviews\/[a-z0-9_-]+\.html$/);
  const slug=first.split('/')[1].slice(0,-5);
  await page.evaluate(id=>window.HA_DIARY.set(id,{note:'Пятница'}),slug);
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed','true');
  await page.locator('.lang [data-l=en]').first().click();
  await expect(save).toContainText('Saved');
  await expect(review).toHaveAttribute('href',first);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(save).toHaveAttribute('aria-pressed','true');
  await save.click();
  expect(await page.evaluate(id=>window.HA_DIARY.get(id),slug)).toMatchObject({note:'Пятница',wl:0});
  await pick.locator('.np-next').click();
  await expect(review).not.toHaveAttribute('href',first);
  await expect.poll(()=>pick.locator('img').evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
  await expect(pick.locator('.np-cover')).toHaveAttribute('href',await review.getAttribute('href'));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
  await review.click();
  await expect(page.locator('h1').first()).toBeVisible();
});
