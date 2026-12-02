const {test, expect} = require('@playwright/test');

const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const viewer = '00000000-0000-0000-0000-000000000001';
const peer = '12345678-9abc-4def-8123-456789abcdef';
const profile = {handle:'night_viewer', display_name:'Ночной зритель', favorites:[], reviews:[], lists:[]};

async function prepare(page, baseURL, signedIn) {
  await page.addInitScript(({viewer, signedIn}) => {
    localStorage.setItem('ha-lang', 'ru');
    if (signedIn) localStorage.setItem('ha-account-auth-v1', JSON.stringify({
      access_token:'fixture-access', refresh_token:'fixture-refresh',
      expires_at:Math.floor(Date.now() / 1000) + 3600, token_type:'bearer',
      user:{id:viewer, email:'viewer@example.test', aud:'authenticated'},
    }));
  }, {viewer, signedIn});
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === new URL(baseURL).origin ?
      route.continue() : route.abort('blockedbyclient'));
  await page.route(project + '/rest/v1/account_sync**', route => route.fulfill({json:null}));
  await page.route(project + '/rest/v1/rpc/read_public_profile', route => route.fulfill({json:profile}));
}

test('social profile registers a visit and updates followers, likes and the friend request', async ({page, baseURL}) => {
  await prepare(page, baseURL, true);
  const social = {followers:0, likes:0, friends:0, views:3, owner:false,
    can_interact:true, can_request:true, following:false, liked:false, friend_status:'none'};
  let visits = 0;
  await page.route(project + '/rest/v1/rpc/record_profile_view', route => {
    expect(route.request().postDataJSON()).toEqual({profile_handle:profile.handle});
    visits++;
    social.views++;
    return route.fulfill({status:204});
  });
  await page.route(project + '/rest/v1/rpc/read_profile_social', route => route.fulfill({json:social}));
  await page.route(project + '/rest/v1/rpc/update_profile_social', route => {
    const request = route.request().postDataJSON();
    expect(request.profile_handle).toBe(profile.handle);
    expect(request.social_peer).toBeNull();
    switch (request.action) {
      case 'follow': social.following = true; social.followers = 1; break;
      case 'like': social.liked = true; social.likes = 1; break;
      case 'unlike': social.liked = false; social.likes = 0; break;
      case 'request': social.friend_status = 'outgoing'; break;
      case 'cancel': social.friend_status = 'none'; break;
      default: throw new Error('Unexpected action ' + request.action);
    }
    return route.fulfill({json:social});
  });

  await page.goto('./account/?u=night_viewer', {waitUntil:'domcontentloaded'});
  const count = key => page.locator('[data-social-count="' + key + '"]');
  await expect(count('views')).toHaveText('4');
  await page.getByRole('button', {name:'Подписаться', exact:true}).click();
  await expect(count('followers')).toHaveText('1');
  await expect(page.getByRole('button', {name:'Отписаться'})).toBeFocused();
  const like = page.getByRole('button', {name:'Лайк', exact:true});
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await expect(count('likes')).toHaveText('1');
  await like.click();
  await expect(count('likes')).toHaveText('0');
  await page.getByRole('button', {name:'Добавить в друзья'}).click();
  await expect(page.getByText('Заявка отправлена')).toBeVisible();
  await page.getByRole('button', {name:'Отменить заявку'}).click();
  await expect(page.getByRole('button', {name:'Добавить в друзья'})).toBeVisible();
  expect(visits).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});

test('connections can accept a request and remove a friend', async ({page, baseURL}) => {
  await prepare(page, baseURL, true);
  let state = 'incoming';
  await page.route(project + '/rest/v1/rpc/list_profile_connections', route => {
    const request = route.request().postDataJSON();
    return route.fulfill({json:request.connection_kind === state ? [{
      peer, handle:profile.handle, display_name:profile.display_name, avatar:null, is_creator:false,
    }] : []});
  });
  await page.route(project + '/rest/v1/rpc/update_profile_social', route => {
    const request = route.request().postDataJSON();
    expect(request).toEqual({profile_handle:null, social_peer:peer, action:state === 'incoming' ? 'accept' : 'remove'});
    state = state === 'incoming' ? 'friends' : 'removed';
    return route.fulfill({json:null});
  });
  await page.goto('./account/?connections=1&tab=incoming&from=app', {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading', {name:'Связи', exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Принять · Ночной зритель'}).click();
  await expect(page.getByText('Нет входящих заявок.')).toBeVisible();
  await page.getByRole('button', {name:'Друзья', exact:true}).click();
  const link = page.getByRole('link', {name:/Ночной зритель/});
  await expect(link).toHaveAttribute('href', /\?u=night_viewer&from=app$/);
  await page.getByRole('button', {name:'Удалить из друзей · Ночной зритель'}).click();
  await expect(page.getByText('Пока нет друзей.')).toBeVisible();
});

test('guests see totals and a sign-in link that points back to the profile', async ({page, baseURL}) => {
  await prepare(page, baseURL, false);
  await page.route(project + '/rest/v1/rpc/read_profile_social', route =>
    route.fulfill({json:{followers:2, likes:1, friends:3, views:10, owner:false}}));
  await page.route(project + '/rest/v1/rpc/record_profile_view', () => {
    throw new Error('Guests cannot record a profile view');
  });
  await page.goto('./account/?creator=1&from=app', {waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-social-count="views"]')).toHaveText('10');
  const login = page.getByRole('link', {name:'Войти для общения'});
  await expect(login).toHaveAttribute('href', /\?return_profile=%40creator&from=app$/);
  await login.click();
  await expect(page.getByRole('heading', {name:'Войти в HORROR AESTHETIC'})).toBeVisible();
});
