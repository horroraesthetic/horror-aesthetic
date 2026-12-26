const {test,expect}=require('@playwright/test');
const api='https://mbuaeyogicywfvecwrxn.supabase.co/rest/v1/';
const id='00000000-0000-0000-0000-000000000001';
const date='2026-12-25T13:00:00Z';

test.beforeEach(async({page,baseURL})=>{
  await page.addInitScript(()=>localStorage.setItem('ha-lang','ru'));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(baseURL).origin?r.continue():r.abort());
  await page.route('**/data/updates.json',r=>r.fulfill({json:{news:[]}}));
});

async function signedIn(page,rpc){
  await page.addInitScript(id=>localStorage.setItem('ha-account-auth-v1',JSON.stringify({
    access_token:'fixture-access',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,
    token_type:'bearer',user:{id,email:'person@example.test',aud:'authenticated'},
  })),id);
  await page.route(api+'account_sync**',r=>r.fulfill({json:null}));
  await page.route(api+'rpc/list_profile_notifications',r=>r.fulfill({json:{checked_at:date,news_seen:[],unread:0,items:[]}}));
  await page.route(api+'rpc/film_clubs',r=>r.fulfill({json:rpc(r.request().postDataJSON())}));
}

test('the app links to searchable club previews and preserves the room through sign-in',async({page})=>{
  await page.goto('./app/#me',{waitUntil:'domcontentloaded'});
  await page.locator('.app-route-grid a[href*="view=clubs"]').click();
  await expect(page.locator('.cc-card')).toHaveCount(6);
  await page.locator('.cc-query').fill('J-хоррор');
  await page.locator('.cc-card').click();
  await expect(page.locator('.cc-join a')).toHaveAttribute('href',/return_clubs=1&club=kaidan&from=app/);
  await expect(page.locator('.cc-thread')).toHaveCount(0);
  await page.locator('[data-language=en]').click();
  await expect(page.locator('.cc-banner h2')).toHaveText('J-Horror');
  await expect(page.locator('.cc-banner [data-ha-share]')).toHaveAttribute('data-ha-share',/view=clubs&club=kaidan/);
});

test('club directory filters joined rooms and creates a club with a chosen cover',async({page})=>{
  const room={id,cover:4,title:'Призраки',members:1,eligible:true,joined:true,messages:[]};
  let created;
  await signedIn(page,({op,payload})=>{
    if(op==='unread')return 2;
    if(op==='list')return {eligible:true,items:[{...room,unread:2},{id:'kaidan',cover:0,official:true}]};
    if(op==='create'){created=payload;return {id};}
    return room;
  });
  await page.goto('./profiles/?view=clubs');
  await expect(page.locator('.cc-card')).toHaveCount(2);
  await expect(page.locator('#pd-clubs .cc-badge')).toHaveText('2');
  await page.locator('.cc-bar button').filter({hasText:'Мои'}).click();
  await expect(page.locator('.cc-card')).toHaveCount(1);
  await page.locator('.cc-bar .cc-primary').click();
  await page.locator('.cc-dialog input').fill(room.title);
  await page.locator('.cc-options button').nth(4).click();
  await page.locator('.cc-dialog .cc-primary').click();
  await expect(page.locator('.cc-room h2')).toHaveText(room.title);
  expect(created).toMatchObject({title:room.title,cover:4});
  expect(created.nonce).toBeTruthy();
});

test('member chat keeps the draft on refresh, hides spoilers and supports reactions and film replies',async({page})=>{
  const post={id:'1',handle:'cinema',display_name:'Киноман',created_at:date,body:'Финал',spoiler:true,liked:false,likes:0};
  const room={id:'kaidan',cover:0,official:true,members:1,joined:false,eligible:true,messages:[]};
  let sent;
  await signedIn(page,({op,payload})=>{
    if(op==='unread')return 0;
    if(op==='seen'||op==='leave')return true;
    if(op==='list')return {items:[],eligible:true};
    if(op==='join')Object.assign(room,{joined:true,members:2,messages:[post]});
    if(op==='like')Object.assign(post,{liked:true,likes:1});
    if(op==='send'){
      sent=payload;
      room.messages.push({...post,...payload,id:'2',mine:true,can_delete:true});
    }
    if(op==='delete')room.messages=room.messages.filter(m=>m.id!==payload.id);
    return room;
  });
  await page.goto('./profiles/?view=clubs&club=kaidan&from=app');
  await page.locator('.cc-join button').click();
  await expect(page.locator('.cc-body')).toBeHidden();
  await page.locator('summary').filter({hasText:'Спойлер'}).click();
  await page.locator('.cc-like').click();
  await expect(page.locator('.cc-like')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.cc-body')).toBeVisible();
  const draft=page.locator('.cc-compose textarea');
  await draft.fill('Согласен!');
  await page.locator('.cc-bubble button').filter({hasText:'Ответить'}).click();
  post.likes=2;
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(page.locator('.cc-like')).toContainText('2');
  await expect(draft).toHaveValue('@cinema Согласен!');
  await page.locator('.club-attach').click();
  await page.locator('.club-picker input').fill('Звонок 1998');
  await page.locator('.club-result').filter({hasText:'1998'}).first().click();
  await page.locator('.cc-compose input[type=checkbox]').check();
  await page.locator('[data-language=en]').click();
  await expect(page.locator('.club-selection')).toContainText('Ringu');
  await page.locator('.cc-compose .cc-primary').click();
  await expect(page.locator('.mine .club-film')).toHaveAttribute('href',/view=feed&film=ringu&from=app/);
  expect(sent).toMatchObject({spoiler:true,film_id:'ringu',body:'@cinema Согласен!'});
  await expect(draft).toHaveValue('');
  page.on('dialog',d=>d.accept());
  await page.locator('.mine button').filter({hasText:'Delete'}).click();
  await expect(page.locator('.mine')).toHaveCount(0);
  await page.locator('.cc-banner button').filter({hasText:'Leave club'}).click();
  await expect(page.locator('.cc-query')).toBeVisible();
});
