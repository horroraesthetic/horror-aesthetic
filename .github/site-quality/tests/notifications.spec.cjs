const {test, expect} = require('@playwright/test');

const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const owner = '00000000-0000-0000-0000-000000000001';
const peer = '00000000-0000-0000-0000-000000000002';
const now = '2026-12-02T18:35:00Z';

async function mockAccount(page, baseURL) {
  await page.addInitScript(id => {
    localStorage.setItem('ha-lang','ru');
    localStorage.setItem('ha-account-auth-v1', JSON.stringify({
      access_token:'fixture-access', refresh_token:'fixture-refresh',
      expires_at:Math.floor(Date.now()/1000) + 3600, token_type:'bearer',
      user:{id, email:'viewer@example.test', aud:'authenticated'},
    }));
  }, owner);
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL).origin ?
    route.continue() : route.abort('blockedbyclient'));
  await page.route(project + '/rest/v1/account_sync**', route => route.fulfill({json:null}));
  await page.route('**/data/updates.json', route => route.fulfill({json:{news:[{
    d:'02.12.2026', ru_t:'Ночь японского хоррора', en_t:'Japanese Horror Night',
    ru_p:'Три новых рецензии уже в архиве.', en_p:'Three new reviews are in the archive.',
  }]}}));
}

test('notifications update the bell, sync read markers and open an existing private conversation', async ({page, baseURL}) => {
  await mockAccount(page, baseURL);
  const rows = ['message','friend_request','friend_accepted','follow','like'].map(kind => ({
    event_key:kind + ':' + peer, kind, event_at:now, unread:true,
    conversation:kind === 'message' ? peer : null,
    display_name:kind === 'message' ? null : 'Ночной зритель', handle:kind === 'message' ? null : 'night_viewer',
  }));
  const readNews = new Set();
  await page.route(project + '/rest/v1/rpc/*', route => {
    const operation = route.request().url().split('/').at(-1).split('?')[0];
    const input = route.request().postDataJSON();
    if (operation === 'list_profile_threads') return route.fulfill({json:[]});
    if (operation === 'read_profile_thread') {
      expect(input.conversation_peer).toBe(peer);
      return route.fulfill({json:[{id:1,mine:false,body:'Какие фильмы посоветуешь?',sent_at:now,read:false}]});
    }
    if (operation === 'list_profile_notifications') return route.fulfill({json:{
      checked_at:now, items:rows.filter(row => !input.only_unread || row.unread),
      unread:rows.filter(row => row.unread).length, news_seen:[...readNews],
    }});
    if (operation === 'mark_profile_notifications_seen') {
      if (input.seen_event) expect(input.seen_at).toBe(now);
      for (const row of rows) if (input.mark_all || input.seen_event === row.event_key) row.unread = false;
      for (const id of input.seen_news) {
        expect(id).toMatch(/^news:[a-f0-9]{24}$/);
        readNews.add(id);
      }
      return route.fulfill({status:204});
    }
    return route.fulfill({status:204});
  });

  await page.goto('./account/?notifications=1&from=app', {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading', {name:'Уведомления',exact:true})).toBeVisible();
  const count = page.locator('#acc-bell-count');
  await expect(count).toHaveText('6');
  await expect(page.getByRole('link', {name:/Заявка в друзья/})).toHaveAttribute('href', /tab=incoming$/);
  await expect(page.getByRole('link', {name:/Заявка принята/})).toHaveAttribute('href', /tab=friends$/);
  await expect(page.getByRole('link', {name:/Новый подписчик/})).toHaveAttribute('href', /u=night_viewer&from=app$/);
  await page.getByRole('button', {name:'Отметить прочитанным · Лайк профиля'}).click();
  await expect(count).toHaveText('5');
  await page.getByRole('button', {name:'Непрочитанные',exact:true}).click();
  await expect(page.getByText('Лайк профиля',{exact:true})).toHaveCount(0);
  await page.getByRole('button', {name:'Новости',exact:true}).click();
  await expect(page.getByText('Ночь японского хоррора',{exact:true})).toBeVisible();
  await expect(page.getByRole('link', {name:/Новое сообщение/})).toHaveCount(0);
  await page.getByRole('button', {name:'Прочитать все',exact:true}).click();
  await expect(count).toHaveText('4');
  await page.getByRole('button', {name:'Все',exact:true}).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  await page.getByRole('link', {name:/Новое сообщение/}).click();
  await expect(page).toHaveURL(/\?messages=1&from=app&peer=/);
  await expect(page.getByText('Какие фильмы посоветуешь?',{exact:true})).toBeVisible();
});

test('a fresh notification increases the bell and appears while a profile is open', async ({page, baseURL}) => {
  await page.clock.install({time:new Date(now)});
  await mockAccount(page, baseURL);
  let arrived = false;
  await page.route(project + '/rest/v1/rpc/read_public_profile', route => route.fulfill({json:{
    handle:'night_viewer', display_name:'Ночной зритель', favorites:[], reviews:[], lists:[],
  }}));
  await page.route(project + '/rest/v1/rpc/list_profile_notifications', route => route.fulfill({json:{
    checked_at:arrived ? '2026-12-02T18:35:20Z' : now, unread:Number(arrived), news_seen:[],
    items:arrived ? [{
      event_key:'follow:' + peer, kind:'follow', unread:true, event_at:'2026-12-02T18:35:10Z',
      display_name:'Ночной зритель', handle:'night_viewer',
    }] : [],
  }}));
  await page.goto('./account/?u=night_viewer', {waitUntil:'domcontentloaded'});
  const badge = page.locator('#acc-bell-count');
  await expect(badge).toHaveText('1');
  await expect(page.locator('#acc-notice-pop')).toBeHidden();
  arrived = true;
  await page.clock.fastForward(18000);
  await expect(badge).toHaveText('2');
  await expect(page.getByRole('link', {name:'Новые уведомления',exact:true})).toBeVisible();
});

test('the redesigned profile remains available while notifications are being enabled', async ({page, baseURL}) => {
  await mockAccount(page, baseURL);
  await page.route(project + '/rest/v1/rpc/read_public_profile', route => route.fulfill({json:{
    handle:'night_viewer', display_name:'Ночной зритель', favorites:[], reviews:[], lists:[],
  }}));
  await page.route(project + '/rest/v1/rpc/list_profile_notifications', route =>
    route.fulfill({status:404,json:{code:'PGRST202'}}));
  await page.goto('./account/?u=night_viewer', {waitUntil:'domcontentloaded'});
  await expect(page.locator('#acc-public-cover')).toBeVisible();
  await expect(page.locator('#acc-nav-notifications')).toBeHidden();
  await page.goto('./account/?notifications=1', {waitUntil:'domcontentloaded'});
  await expect(page.getByText('Центр уведомлений подключается.',{exact:true})).toBeVisible();
  await expect(page.getByRole('button', {name:'Прочитать все',exact:true})).toBeDisabled();
});
