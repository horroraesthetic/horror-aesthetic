const {test, expect} = require('@playwright/test');

const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const owner = '00000000-0000-0000-0000-000000000001';

test('Android profile shows a checkmark only for the signed-in verified creator', async ({page, baseURL}) => {
  await page.addInitScript(id => {
    localStorage.setItem('ha-lang', 'ru');
    localStorage.setItem('ha-account-auth-v1', JSON.stringify({
      access_token:'fixture-access', refresh_token:'fixture-refresh',
      expires_at:Math.floor(Date.now()/1000)+3600, token_type:'bearer',
      user:{id, email:'viewer@example.test', aud:'authenticated'},
    }));
  }, owner);
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL).origin ?
    route.continue() : route.abort('blockedbyclient'));
  await page.route(project + '/rest/v1/account_sync**', route => route.fulfill({json:null}));
  let handle = 'ordinary_profile';
  await page.route(project + '/rest/v1/account_profiles**', route => {
    expect(new URL(route.request().url()).searchParams.get('user_id')).toBe('eq.' + owner);
    expect(route.request().headers().authorization).toBe('Bearer fixture-access');
    return route.fulfill({json:[{handle,is_public:true}]});
  });
  await page.route(project + '/rest/v1/rpc/read_public_profile', route => {
    expect(route.request().postDataJSON().profile_handle).toBe(handle);
    return route.fulfill({json:{handle,display_name:'HORROR AESTHETIC',is_creator:handle === 'horroraesthetic'}});
  });
  const result = () => page.waitForResponse(response => response.url().endsWith('/rpc/read_public_profile') && response.ok());
  const regular = result();
  await page.goto('./app/#me', {waitUntil:'domcontentloaded'});
  await regular;
  await expect(page.locator('#app-verified-profile')).toBeHidden();
  handle = 'horroraesthetic';
  const official = result();
  await page.reload({waitUntil:'domcontentloaded'});
  await official;
  const verified = page.locator('#app-verified-profile');
  await expect(verified.getByText('HORROR AESTHETIC',{exact:true})).toBeVisible();
  await expect(verified.getByRole('img',{name:'Верифицированный пользователь',exact:true})).toBeVisible();
  await expect(verified).toHaveAttribute('href','../account/?from=app');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});
