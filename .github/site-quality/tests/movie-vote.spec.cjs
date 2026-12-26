const {test, expect}=require('@playwright/test');
const room='00000000-0000-4000-8000-000000000123';
const api='https://mbuaeyogicywfvecwrxn.supabase.co';

test.beforeEach(async({page,baseURL})=>{
  await page.addInitScript(()=>localStorage.setItem('ha-lang','ru'));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(baseURL).origin?r.continue():r.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
});

test('one phone picks from search and watchlist and keeps a secret ballot through refresh',async({page,isMobile})=>{
  if(isMobile)await page.setViewportSize({width:320,height:780});
  await page.addInitScript(()=>localStorage.setItem('ha-diary-v1',JSON.stringify({kairo:{wl:1}})));
  await page.goto('./',{waitUntil:'domcontentloaded'});
  await page.locator('.night-pass').click();
  await expect(page.locator('.tile')).toHaveCount(3);
  await page.locator('.watch').click();
  await page.locator('.add').first().click();
  await expect(page.locator('[data-id="kairo"]')).toBeVisible();
  await page.locator('.query').fill('Dark Water');
  await page.locator('.add').filter({hasText:'2002'}).first().click();
  await expect(page.locator('.tile')).toHaveCount(5);
  await expect(page.locator('.query')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(await page.evaluate(()=>innerWidth));
  await page.locator('.remove').last().click();
  await page.locator('#stage .primary').click();
  for(const [index,id] of ['kairo','ringu','kairo'].entries()){
    await expect(page.locator('#confirm')).toBeDisabled();
    await expect(page.locator('.bar')).toHaveCount(0);
    await page.locator('[data-id="'+id+'"]').click();
    await page.locator('#confirm').click();
    if(index===0)await page.reload({waitUntil:'domcontentloaded'});
  }
  await expect(page.locator('.winner h2')).toHaveText('Пульс');
  await expect(page.locator('.best b')).toHaveText('2');
  await page.locator('#language').click();
  await expect(page.locator('.winner h2')).toContainText('Pulse');
  await expect(page.locator('.winner a').first()).toHaveAttribute('href','../reviews/kairo.html');
  await expect(page.locator('.winner .return')).toHaveAttribute('href','../profiles/?view=feed&film=kairo');
});

test('guests keep their invitation through login and a private poll only shows final counts',async({page})=>{
  await page.goto('./vote/#'+room,{waitUntil:'domcontentloaded'});
  await expect(page.locator('#stage .primary')).toHaveAttribute('href','../account/?return_vote=1#'+room);
  await page.addInitScript(()=>localStorage.setItem('ha-account-auth-v1',JSON.stringify({
    access_token:'fixture-access',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,
    token_type:'bearer',user:{id:'00000000-0000-0000-0000-000000000001',aud:'authenticated',email:'vote@example.test'}
  })));
  await page.route(api+'/rest/v1/account_sync**',r=>r.fulfill({json:null}));
  await page.route('**/rpc/list_profile_notifications',r=>r.fulfill({json:{items:[],news_seen:[],unread:0}}));
  let state={id:room,host:false,films:['ringu','juon','shutter'],mine:null,total:0,
    expires:new Date(Date.now()+86400000).toISOString()};
  const calls=[];
  await page.route('**/rpc/movie_vote',r=>{
    const args=r.request().postDataJSON();
    calls.push(args);
    if(args.op==='cast') state={...state,mine:args.pick,total:1};
    if(args.op==='create') state={...state,films:args.choices,host:true,total:0,mine:null};
    if(args.op==='finish') state={...state,winner:state.mine,counts:{[state.mine]:1}};
    return r.fulfill({json:state});
  });
  await page.locator('#stage .primary').click();
  await expect(page).toHaveURL(new RegExp('/vote/#'+room+'$'));
  await page.locator('[data-id="juon"]').click();
  await page.locator('#confirm').click();
  await expect(page.locator('#confirm')).toHaveText('Изменить голос');
  await expect(page.getByText('Подвести итоги')).toHaveCount(0);
  await page.locator('#stage .subtle').click();
  await page.getByText('По ссылке',{exact:true}).click();
  await page.locator('#stage .primary').click();
  await expect(page.locator('.invite')).toHaveAttribute('data-ha-share','./#'+room);
  await page.locator('.invite').click();
  await expect(page.locator('.ha-share-url')).toHaveValue('https://horroraesthetic.github.io/horror-aesthetic/vote/#'+room);
  await page.keyboard.press('Escape');
  await page.locator('[data-id="shutter"]').click();
  await page.locator('#confirm').click();
  await expect(page.locator('.bar')).toHaveCount(0);
  await page.getByText('Подвести итоги').click();
  await page.getByText('Завершить сейчас').click();
  await expect(page.locator('.winner h2')).toHaveText('Затвор');
  expect(calls.filter(c=>c.op==='cast').map(c=>c.pick)).toEqual(['juon','shutter']);
  expect(calls.find(c=>c.op==='create').choices).toEqual(['ringu','shutter','juon']);
});
