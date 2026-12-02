const {test, expect} = require('@playwright/test');

const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const owner = '00000000-0000-0000-0000-000000000001';

test('Android profile exposes the site social pages and pairs with a scoped notification token', async ({page, baseURL}) => {
  await page.addInitScript(id => {
    localStorage.setItem('ha-lang', 'ru');
    localStorage.setItem('ha-account-auth-v1', JSON.stringify({
      access_token:'fixture-access', refresh_token:'fixture-refresh',
      expires_at:Math.floor(Date.now()/1000)+3600, token_type:'bearer',
      user:{id, email:'viewer@example.test', aud:'authenticated'},
    }));
    window.fixtureEvents = [];
    let paired = false;
    window.HASocial = {postMessage(value) {
      const message = JSON.parse(value);
      window.fixtureEvents.push(message);
      if (message.action === 'pair') paired = true;
      if (message.action === 'disable') paired = false;
      queueMicrotask(() => this.onmessage?.({data:JSON.stringify({
        action:message.action, ready:message.action === 'enable', allowed:true, paired,
      })}));
    }};
  }, owner);
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL).origin ?
    route.continue() : route.abort('blockedbyclient'));
  await page.route(project + '/rest/v1/account_sync**', route => route.fulfill({json:null}));
  let token;
  await page.route(project + '/rest/v1/rpc/register_android_notifications', route => {
    const request = route.request();
    token = request.postDataJSON().device_token;
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(request.headers().authorization).toBe('Bearer fixture-access');
    return route.fulfill({json:'2027-03-02T00:00:00Z'});
  });

  await page.goto('./app/#me', {waitUntil:'domcontentloaded'});
  const links = page.locator('.app-profile-links');
  for (const [label, href] of [
    ['Мой профиль','../account/?from=app'], ['Уведомления','../account/?notifications=1&from=app'],
    ['Сообщения','../account/?messages=1&from=app'], ['Люди','../profiles/?from=app'],
    ['Мои связи','../account/?connections=1&from=app'], ['Весь сайт','../'],
  ]) await expect(links.getByRole('link',{name:label,exact:true})).toHaveAttribute('href', href);
  await page.getByRole('button', {name:'Включить звуковые уведомления'}).click();
  await expect(page.getByText('Звуковые уведомления включены.')).toBeVisible();
  const commands = await page.evaluate(() => window.fixtureEvents);
  expect(commands).toContainEqual({action:'sync',owner,lang:'ru'});
  expect(commands).toContainEqual({action:'pair',owner,token});
  expect(JSON.stringify(commands)).not.toContain('fixture-access');
  await page.getByRole('button', {name:'Проверить звук'}).click();
  expect(await page.evaluate(() => window.fixtureEvents.some(message => message.action === 'test'))).toBe(true);
  await page.getByRole('button', {name:'Выключить',exact:true}).click();
  await expect(page.getByRole('button', {name:'Включить звуковые уведомления'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});
