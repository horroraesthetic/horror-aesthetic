const path = require('node:path');
const { test, expect } = require('@playwright/test');

const owner = '00000000-0000-0000-0000-000000000001';
const peer = '00000000-0000-0000-0000-000000000002';
const directory = '123456789012345678901234567890ab';
const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const sample = path.resolve(__dirname, '../../../favicon-48.png');
const currentDate = '2026-12-02T10:00:00Z';

async function signedIn(page) {
  await page.addInitScript(id => {
    localStorage.setItem('ha-lang', 'ru');
    localStorage.setItem('ha-account-auth-v1', JSON.stringify({
      access_token:'fixture-access', refresh_token:'fixture-refresh',
      expires_at:Math.floor(Date.now() / 1000) + 3600, token_type:'bearer',
      user:{id, email:'viewer@example.test', aud:'authenticated'},
    }));
  }, owner);
}

async function intercept(page, baseURL) {
  await page.route('**/*', route => {
    const destination = new URL(route.request().url());
    return destination.origin === new URL(baseURL).origin ? route.continue() : route.abort('blockedbyclient');
  });
  await page.route(project + '/rest/v1/account_sync**', route => route.fulfill({json:null}));
}

test('profile artwork uploads and the public profile shows its selected theme and bio', async ({page, baseURL}) => {
  await signedIn(page);
  await intercept(page, baseURL);
  let profile = {handle:'night_viewer', display_name:'Ночной зритель', is_public:true, bio:'',
    profile_theme:'crimson', favorites:['ringu'],
    reviews:[{film:'kairo', body:'Тишина страшнее помех.'}], lists:[], allow_messages:false};
  const files = new Set();
  await page.route(project + '/rest/v1/account_profiles**', async route => {
    if (route.request().method() === 'POST') {
      profile = route.request().postDataJSON();
      return route.fulfill({status:201});
    }
    return route.fulfill({json:[profile]});
  });
  await page.route(project + '/rest/v1/rpc/read_my_profile_art', route => route.fulfill({json:{directory}}));
  await page.route(project + '/rest/v1/rpc/read_public_profile', route => route.fulfill({json:{
    ...profile,
    allow_messages:false,
    art:Object.fromEntries([...files].map(kind => [kind, directory + '/' + kind])),
  }}));
  await page.route(project + '/storage/v1/object/**', async route => {
    const kind = route.request().url().split('/').at(-1);
    if (route.request().method() === 'POST') {
      expect(route.request().url()).toBe(project + '/storage/v1/object/profile-art/' + directory + '/' + kind);
      expect(route.request().postData()).toContain('image/webp');
      files.add(kind);
      return route.fulfill({json:{Key:kind}});
    }
    expect(files.has(kind)).toBe(true);
    return route.fulfill({path:sample, contentType:'image/png'});
  });

  await page.goto('./account/', {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading', {name:'Ночной зритель'})).toBeVisible();
  await expect(page.locator('#acc-profile')).toBeHidden();
  await page.getByRole('button', {name:'Отзывы', exact:true}).click();
  await expect(page.getByText('Тишина страшнее помех.')).toBeVisible();
  await expect(page.locator('[data-profile-section="favorites"]')).toBeHidden();
  await page.getByRole('button', {name:'Обзор', exact:true}).click();
  await expect(page.locator('[data-profile-section="favorites"]')).toBeVisible();
  await page.getByRole('link', {name:'Редактировать профиль'}).click();
  await expect(page).toHaveURL(/\?edit=1$/);
  await expect(page.locator('#acc-upload-avatar')).toBeVisible();
  await expect(page.locator('#acc-upload-avatar')).toBeEnabled();
  await page.locator('#acc-upload-avatar').setInputFiles(sample);
  await expect(page.locator('#acc-edit-avatar')).toBeVisible();
  await page.locator('#acc-upload-cover').setInputFiles(sample);
  await expect(page.locator('#acc-edit-cover')).toBeVisible();
  await page.locator('#acc-theme').selectOption('kairo');
  await page.getByLabel('О себе').fill('Смотрю японские хорроры по ночам.');
  const directoryChoice = page.locator('[name=show_in_directory]');
  await expect(directoryChoice).not.toBeChecked();
  await page.locator('[name=is_public]').uncheck();
  await expect(directoryChoice).toBeDisabled();
  await page.locator('[name=is_public]').check();
  await directoryChoice.check();
  await page.locator('[name=allow_messages]').check();
  await page.getByRole('button', {name:'Сохранить профиль'}).click();
  await expect(page.getByText('Профиль опубликован.')).toBeVisible();
  await page.getByRole('link', {name:'Открыть публичный профиль'}).click();
  await expect(page.getByRole('heading', {name:'Ночной зритель'})).toBeVisible();
  await expect(page.locator('#acc-heading')).toHaveAttribute('data-theme', 'kairo');
  await expect(page.getByText('Смотрю японские хорроры по ночам.')).toBeVisible();
  await expect(page.locator('#acc-avatar')).toBeVisible();
  await expect(page.locator('#acc-cover')).toBeVisible();
  expect(profile.allow_messages).toBe(true);
  expect(profile.show_in_directory).toBe(true);
  await expect(page.getByRole('link', {name:'Написать сообщение'})).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});

test('public profile opens a conversation and messages render as text with blocking controls', async ({page, baseURL}) => {
  await signedIn(page);
  await intercept(page, baseURL);
  const target = {handle:'other_viewer', display_name:'Другой зритель', allow_messages:true,
    favorites:[], reviews:[], lists:[]};
  const history = [];
  let blocked = false;
  await page.route(project + '/rest/v1/account_profiles**', route => route.fulfill({json:[{is_public:true}]}));
  await page.route(project + '/rest/v1/rpc/*', async route => {
    const input = route.request().postDataJSON();
    const operation = new URL(route.request().url()).pathname.split('/').at(-1);
    switch (operation) {
      case 'read_public_profile': return route.fulfill({json:target});
      case 'list_profile_threads':
        return route.fulfill({json:history.length ? [{
          peer, handle:target.handle, display_name:target.display_name, last_body:history[0].body,
          last_at:currentDate, unread:history.filter(message => !message.mine && !message.read).length, blocked,
        }] : []});
      case 'send_profile_message':
        expect(input.recipient_handle).toBe(target.handle);
        expect(input.request_nonce).toMatch(/^[a-f0-9-]{36}$/);
        history.push({id:1, mine:true, sent_at:currentDate, body:input.message_body, read:false});
        return route.fulfill({json:{peer,id:1}});
      case 'read_profile_thread': return route.fulfill({json:history});
      case 'mark_profile_thread_read':
        expect(input.conversation_peer).toBe(peer);
        for (const message of history) if (!message.mine && message.id <= input.through_id) message.read = true;
        return route.fulfill({status:204});
      case 'set_profile_message_block':
        blocked = input.block_peer;
        return route.fulfill({status:204});
      default: return route.fulfill({status:400});
    }
  });

  await page.goto('./account/?u=other_viewer', {waitUntil:'domcontentloaded'});
  await page.getByRole('link', {name:'Написать сообщение'}).click();
  await expect(page).toHaveURL(/\?messages=1&to=other_viewer$/);
  await page.locator('#acc-message').fill('<b>Как тебе Кайро?</b>');
  await page.getByRole('button', {name:'Отправить'}).click();
  await expect(page.locator('#acc-message-list')).toContainText('<b>Как тебе Кайро?</b>');
  await expect(page.locator('#acc-message-list b')).toHaveCount(0);
  history.unshift({id:2, mine:false, sent_at:currentDate, body:'Очень атмосферно.', read:false});
  await page.goto('./account/?messages=1', {waitUntil:'domcontentloaded'});
  const thread = page.getByRole('button', {name:/Другой зритель/});
  await expect(thread.locator('.acc-unread')).toHaveText('1');
  const search = page.locator('#acc-thread-query');
  await search.fill('никого');
  await expect(thread).toHaveCount(0);
  await expect(page.locator('#acc-thread-no-match')).toBeVisible();
  await search.fill('дРуГоЙ');
  await expect(thread).toBeVisible();
  await search.fill('@other_viewer');
  await expect(thread).toBeVisible();
  await expect(page.locator('#acc-nav-indicator')).toBeVisible();
  await page.getByRole('button', {name:'Непрочитанные', exact:true}).click();
  await expect(thread).toBeVisible();
  await thread.click();
  await expect(page.locator('#acc-message-list')).toContainText('Очень атмосферно.');
  await expect.poll(() => history[0].read).toBe(true);
  await expect(page.locator('#acc-nav-indicator')).toBeHidden();
  await expect(page.locator('#acc-peer-handle')).toHaveText('@other_viewer');
  await page.locator('#acc-chat-actions summary').click();
  await page.getByRole('button', {name:'Заблокировать'}).click();
  await expect(page.locator('#acc-message')).toBeHidden();
  await page.locator('#acc-chat-actions summary').click();
  await page.getByRole('button', {name:'Разблокировать'}).click();
  await expect(page.locator('#acc-message')).toBeVisible();
  if (await page.locator('#acc-inbox-back').isVisible()) await page.locator('#acc-inbox-back').click();
  await page.locator('#acc-find-handle').fill('@other_viewer');
  await page.getByRole('button', {name:'Новый диалог'}).click();
  await expect(page.locator('#acc-message-list')).toContainText('Очень атмосферно.');
  await expect(page).toHaveURL(/\?messages=1$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});
