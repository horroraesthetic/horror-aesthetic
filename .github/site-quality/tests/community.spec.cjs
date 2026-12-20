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
