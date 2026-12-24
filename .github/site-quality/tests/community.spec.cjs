const {test,expect} = require('@playwright/test');
const api = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const owner = '00000000-0000-0000-0000-000000000001';
const date = '2026-12-20T14:01:00Z';
const entry = {id:'12',handle:'cinema',display_name:'Киноман',created_at:date,body:'Обсудим «Кайдан»?',spoiler:true,
  liked:false,likes:2,replies:0,can_delete:false};

test.beforeEach(async({page,baseURL})=>{
  await page.addInitScript(()=>{ if(!localStorage.getItem('ha-lang')) localStorage.setItem('ha-lang','ru'); });
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(baseURL).origin ? r.continue() : r.abort());
  await page.route('**/data/updates.json',r=>r.fulfill({json:{news:[]}}));
});

async function signIn(page){
  await page.addInitScript(id=>localStorage.setItem('ha-account-auth-v1',JSON.stringify({
    access_token:'fixture-access',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,
    token_type:'bearer',user:{id,email:'person@example.test',aud:'authenticated'},
  })),owner);
  await page.route(api+'/rest/v1/account_sync**',r=>r.fulfill({json:null}));
  await page.route(api+'/rest/v1/rpc/list_profile_notifications',r=>r.fulfill({json:{
    checked_at:date,news_seen:[],unread:1,items:[{kind:'reply',event_at:date,event_key:'reply:12:'+owner,unread:true,handle:'cinema'}],
  }}));
}

test('the community keeps a private feed and public profile directory, with optional listing on registration',async({page})=>{
  await page.route(api+'/rest/v1/rpc/search_public_profiles',r=>r.fulfill({json:[entry]}));
  await page.goto('./profiles/?from=app',{waitUntil:'domcontentloaded'});
  await expect(page.locator('.pd-card-links a').last()).toHaveAttribute('href',/view=feed&author=cinema&from=app/);
  await page.locator('#pd-feed').click();
  await expect(page.locator('.club-call')).toHaveAttribute('href',/return_feed=1&from=app/);
  await expect(page.locator('.club-compose')).toBeHidden();
  await page.locator('.club-call').click();
  const option=page.locator('input[name=join_community]');
  await expect(option).toBeChecked();
  await option.uncheck();
  await page.fill('#acc-email','person@example.test');
  await page.fill('#acc-password','test-only-no-account');
  await page.route(api+'/auth/v1/signup**',r=>r.fulfill({json:{}}));
  const signup=page.waitForRequest(api+'/auth/v1/signup**');
  await page.locator('#acc-signup').click();
  expect((await signup).postDataJSON().data.community_profile).toBe(false);
});

test('feed handles spoiler posts, replies, likes, deletion, language changes and app routing', async({page})=>{
  await signIn(page);
  let rows=[{...entry}];
  await page.route(api+'/rest/v1/rpc/community_feed',r=>{
    const {thread_id,scope}=r.request().postDataJSON();
    const items=rows.filter(x=>thread_id ? x.id===thread_id||x.parent===thread_id : !x.parent && (scope!=='mine'||x.mine));
    return r.fulfill({json:{items,can_post:true,more:false}});
  });
  await page.route(api+'/rest/v1/rpc/community_action',r=>{
    const {operation,target_id,request_nonce,content,has_spoiler}=r.request().postDataJSON();
    if (operation==='post'||operation==='reply') {
      expect(request_nonce).toHaveLength(36);
      rows.push({...entry,id:String(rows.length+12),body:content,spoiler:has_spoiler,parent:target_id,mine:true,can_delete:true});
    } else if (operation==='delete') rows=rows.filter(x=>x.id!==target_id);
    else { rows[0].liked=operation==='like';rows[0].likes+=rows[0].liked?1:-1; }
    return r.fulfill({json:'12'});
  });
  await page.goto('./profiles/?view=feed&from=app',{waitUntil:'domcontentloaded'});
  const root=page.locator('[data-entry="12"]');
  await expect(root.locator('.club-body')).toBeHidden();
  await root.locator('summary').click();
  await expect(root.locator('.club-body')).toHaveText(entry.body);
  await root.locator('.club-heart').click();
  await expect(root.locator('.club-heart')).toHaveText('♥ 3');
  const composer=page.locator('.club-compose textarea');
  await composer.fill('<img src=x> Новая запись');
  await page.locator('.club-send').click();
  await expect(page.getByText('<img src=x> Новая запись',{exact:true})).toBeVisible();
  expect(await page.locator('.club-body img').count()).toBe(0);
  await page.locator('[data-language=en]').click();
  await expect(page.locator('.club-send')).toHaveText('Post');
  await root.locator('.club-tools a').click();
  await expect(page).toHaveURL(/view=feed&post=12&from=app/);
  await expect(page.locator('.club-send')).toHaveText('Reply');
  await composer.fill('My reply');
  await page.locator('.club-send').click();
  await expect(page.getByText('My reply',{exact:true})).toBeVisible();
  page.once('dialog',d=>d.accept());
  await page.locator('.club-delete').click();
  await expect(page.getByText('My reply',{exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
});

test('app bell and notification link lead to the relevant thread',async({page})=>{
  await signIn(page);
  await page.route(api+'/rest/v1/rpc/list_profile_threads**',r=>r.fulfill({json:[]}));
  await page.goto('./app/#me',{waitUntil:'domcontentloaded'});
  await expect(page.locator('.ha-social-bell')).toContainText('1');
  await expect(page.getByRole('link',{name:'Лента зрителей'})).toHaveAttribute('href',/view=feed&from=app$/);
  await page.locator('.ha-social-bell').click();
  await expect(page.locator('.acc-notice-body')).toHaveAttribute('href',/profiles\/\?view=feed&post=12&from=app/);
  await expect(page.locator('.acc-notice-body')).toContainText('Ответ на запись');
});

test('film posts keep their attachment through a retry, language changes, replies and app deep links', async({page})=>{
  await signIn(page);
  const rows=[];
  let nonce;
  await page.route(api+'/rest/v1/rpc/community_feed',r=>{
    const {thread_id}=r.request().postDataJSON();
    return r.fulfill({json:{items:rows.filter(x=>thread_id ? x.id===thread_id||x.parent===thread_id : !x.parent),can_post:true,more:false}});
  });
  await page.route(api+'/rest/v1/rpc/community_film_feed',r=>{
    expect(r.request().postDataJSON()).toEqual({film_key:'ringu',before_id:null});
    return r.fulfill({json:{items:rows.filter(x=>x.film_id==='ringu'),can_post:true,more:false}});
  });
  await page.route(api+'/rest/v1/rpc/community_film_post',r=>{
    const {film_key,content,has_spoiler,request_nonce}=r.request().postDataJSON();
    expect(film_key).toBe('ringu');
    if (!nonce) {
      nonce=request_nonce;
      return r.fulfill({status:503,json:{message:'Offline'}});
    }
    expect(request_nonce).toBe(nonce);
    rows.push({...entry,allow_messages:true,film_id:film_key,body:content,spoiler:has_spoiler});
    return r.fulfill({json:entry.id});
  });
  await page.route(api+'/rest/v1/rpc/community_action',r=>{
    const {operation,target_id,content}=r.request().postDataJSON();
    expect(operation).toBe('reply');
    rows.push({...entry,id:'13',parent:target_id,body:content,spoiler:false});
    return r.fulfill({json:'13'});
  });
  await page.goto('./profiles/?view=feed&from=app',{waitUntil:'domcontentloaded'});
  const text=page.locator('.club-compose textarea');
  await text.fill('Кто заметил отражение?');
  await page.locator('.club-attach').click();
  await page.locator('.club-picker input').fill('Звонок 1998');
  await page.locator('.club-result').filter({hasText:'1998'}).first().click();
  await expect(page.locator('.club-selection')).toContainText('Звонок');
  await page.locator('.club-compose input[type=checkbox]').check();
  await page.locator('.club-send').click();
  await expect(page.locator('.club-feedback')).toContainText('Не удалось');
  await expect(text).toHaveValue('Кто заметил отражение?');
  await page.locator('[data-language=en]').click();
  await expect(page.locator('.club-selection')).toContainText('Ringu');
  await page.locator('.club-send').click();
  const post=page.locator('[data-entry="12"]');
  await expect(post.locator('.club-body')).toBeHidden();
  await expect(post.locator('.club-film img')).toBeVisible();
  await expect(text).toHaveValue('');
  await post.locator('.club-film').click();
  await expect(page).toHaveURL(/view=feed&film=ringu&from=app/);
  await expect(page.locator('.club-room')).toHaveAttribute('href',/app\/#film\/ringu$/);
  await expect(page.locator('.club-attach')).toHaveCount(0);
  await expect(post.locator('.club-message')).toHaveAttribute('href',/messages=1&to=cinema&from=app$/);
  await post.locator('.club-tools a').first().click();
  await text.fill('Yes!');
  await page.locator('.club-send').click();
  await expect(page.locator('[data-entry="13"]')).toContainText('Yes!');
  await expect(post.locator('.club-film')).toHaveAttribute('href',/film=ringu&from=app/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
});

test('catalogue, editorial pages and Android use the same discussion and preserve the sign-in destination',async({page})=>{
  for (const [path,selector,app] of [
    ['catalogue/?film=onecut','.wc-detail-actions',false],
    ['reviews/one-cut-of-the-dead.html','body',false],
    ['app/#film/one-cut-of-the-dead','body',true],
  ]) {
    await page.goto('./'+path,{waitUntil:'domcontentloaded'});
    await page.locator(selector).getByRole('link',{name:'Обсудить фильм',exact:true}).click();
    await expect(page.locator('.club-room')).toHaveAttribute('href',app?/app\/#film\/onecut$/:/catalogue\/\?film=onecut$/);
    await expect(page.locator('.club-call')).toHaveAttribute('href',app?/return_feed=1&film=onecut&from=app$/:/return_feed=1&film=onecut$/);
    await expect(page.locator('.club-compose')).toBeHidden();
  }
});

test('incoming discussions wait for the reader and preserve unsent text',async({page})=>{
  await signIn(page);
  await page.clock.install();
  const rows=[entry];
  await page.route(api+'/rest/v1/rpc/community_feed',r=>r.fulfill({json:{items:rows,can_post:true,more:false}}));
  await page.goto('./profiles/?view=feed',{waitUntil:'domcontentloaded'});
  const text=page.locator('.club-compose textarea');
  await text.fill('Мой черновик');
  rows.unshift({...entry,id:'14',body:'Новый пост',spoiler:false});
  await page.clock.fastForward(46000);
  await expect(page.locator('.club-updates')).toBeVisible();
  await expect(page.locator('[data-entry="14"]')).toHaveCount(0);
  await page.locator('.club-updates').click();
  await expect(page.locator('[data-entry="14"]')).toContainText('Новый пост');
  await expect(text).toHaveValue('Мой черновик');
});

test('film rooms publish only for a known catalogue key and hide private messaging when disabled',async({page})=>{
  await signIn(page);
  const rows=[];
  await page.route(api+'/rest/v1/rpc/community_film_feed',r=>r.fulfill({json:{can_post:true,items:rows,more:false}}));
  await page.route(api+'/rest/v1/rpc/community_film_post',r=>{
    const {film_key,content}=r.request().postDataJSON();
    expect(film_key).toBe('juon');
    rows.push({...entry,film_id:film_key,body:content,spoiler:false,allow_messages:false});
    return r.fulfill({json:'12'});
  });
  await page.goto('./profiles/?view=feed&film=unknown-999-test',{waitUntil:'domcontentloaded'});
  await expect(page.locator('.pd-status')).toContainText('недоступно');
  await expect(page.locator('.club-compose')).toBeHidden();
  await page.goto('./account/?return_feed=1&film=juon&from=app',{waitUntil:'domcontentloaded'});
  await expect(page).toHaveURL(/profiles\/\?view=feed&from=app&film=juon/);
  await page.locator('.club-compose textarea').fill('Давайте обсудим!');
  await page.locator('.club-send').click();
  await expect(page.locator('.club-body')).toHaveText('Давайте обсудим!');
  await expect(page.locator('.club-message')).toHaveCount(0);
});
