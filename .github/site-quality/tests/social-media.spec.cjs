const path = require('node:path');
const { test, expect } = require('@playwright/test');

const owner = '00000000-0000-0000-0000-000000000001';
const peer = '00000000-0000-0000-0000-000000000002';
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

test.beforeEach(async({page,baseURL})=>{
  await signedIn(page);
  await intercept(page,baseURL);
  await page.route('**/rpc/list_profile_notifications',r=>r.fulfill({json:{items:[],news_seen:[],unread:0}}));
});

async function choosePhoto(page,selector){
  const picker=page.waitForEvent('filechooser');
  await page.locator(selector).click();
  await (await picker).setFiles(sample);
}

test('stories, privacy toggle, photo spoilers and personalized feed work together',async({page})=>{
  let online=false,story,photo;
  const entry={id:'101',handle:'ha_viewer',display_name:'Зритель',mine:true,created_at:currentDate,
    body:'Кадр из фильма',photo:true,spoiler:true,likes:0,replies:0};
  await page.route('**/rpc/community_feed',r=>r.fulfill({json:{items:photo?[entry]:[],can_post:true,more:false}}));
  await page.route('**/rpc/social_media',r=>{
    const {op,args}=r.request().postDataJSON();
    if(op==='presence')online=args.enabled;
    if(op==='pulse'||op==='presence')return r.fulfill({json:{online:online?[entry.handle]:[],enabled:online}});
    if(op==='stories')return r.fulfill({json:story?[{...entry,can_delete:true,thumb:story.thumb,
      expires:new Date(Date.now()+86400000).toISOString()}]:[]});
    if(op==='get')return r.fulfill({json:args.kind==='story'?story:photo});
    if(op==='story')story=args;
    if(op==='remove_story')story=null;
    if(op==='photo')photo=args;
    return r.fulfill({json:true});
  });
  await page.goto('./profiles/?view=feed&from=app',{waitUntil:'domcontentloaded'});
  await expect(page.locator('.hs-online')).toHaveAttribute('aria-pressed','false');
  await page.locator('.hs-online').click();
  await expect(page.locator('.hs-online')).toHaveAttribute('aria-pressed','true');
  await page.locator('.hs-create').click();
  await choosePhoto(page,'.hs-compose button:first-of-type');
  await page.locator('.hs-compose textarea').fill('Ночной сеанс');
  await page.locator('.hs-publish').click();
  await page.locator('.hs-tile:not(.hs-create)').click();
  await expect(page.locator('.hs-modal p')).toHaveText('Ночной сеанс');
  await expect(page.locator('.hs-modal img')).toBeVisible();
  expect(story.mime).toBe('image/jpeg');
  expect(Buffer.from(story.thumb,'base64').length).toBeLessThanOrEqual(6144);
  page.once('dialog',d=>d.accept());
  await page.locator('.hs-actions button').last().click();
  await expect(page.locator('.hs-tile:not(.hs-create)')).toHaveCount(0);
  await choosePhoto(page,'.hs-pick');
  await expect(page.locator('.hs-preview img')).toBeVisible();
  await page.locator('.club-compose textarea').fill(entry.body);
  await page.locator('.club-compose input[type=checkbox]').check();
  await page.locator('.club-send').click();
  await expect(page.locator('.club-post')).toBeVisible();
  expect(photo).toMatchObject({mime:'image/jpeg',body:entry.body,spoiler:true});
  expect(Buffer.from(photo.data,'base64').length).toBeLessThanOrEqual(131072);
  await expect(page.locator('.hs-image')).toBeHidden();
  await page.locator('.club-spoiler summary').click();
  await page.locator('.hs-image img').click();
  await expect(page.locator('.hs-modal img')).toBeVisible();
  await page.locator('.hs-close').click();
  await page.locator('.club-tabs [href*="scope=picks"]').click();
  await expect(page).toHaveURL(/scope=picks&from=app/);
  await expect(page.locator('.hs-reason')).toBeVisible();
  await expect(page.locator('.club-compose')).toBeHidden();
});

test('recording is previewed, discarded or sent explicitly without losing the text draft',async({page})=>{
  await page.addInitScript(()=>{
    // Silent stream with a real browser encoder and no microphone permission.
    navigator.mediaDevices.getUserMedia=async()=>{
      const context=new AudioContext();
      const dest=context.createMediaStreamDestination();
      const silence=context.createConstantSource();
      silence.offset.value=0;
      silence.connect(dest);
      silence.start();
      await context.resume();
      window.recordedTrack=dest.stream.getAudioTracks()[0];
      return dest.stream;
    };
  });
  let recording;
  const thread={peer,handle:'friend',display_name:'Друг',last_body:'Hey',last_at:currentDate,unread:0};
  await page.route('**/rpc/list_profile_threads',r=>r.fulfill({json:[thread]}));
  await page.route('**/rpc/read_profile_thread',r=>r.fulfill({json:recording?
    [{id:8,sent_at:currentDate,body:'🎙 Voice',mine:true}]:[]}));
  await page.route('**/rpc/social_media',r=>{
    const {op,args}=r.request().postDataJSON();
    if(op==='voice')recording=args;
    return r.fulfill({json:op==='get'?recording:{peer,id:8}});
  });
  await page.goto('./account/?messages=1&to=friend',{waitUntil:'domcontentloaded'});
  await page.locator('#acc-message').fill('Черновик');
  await page.locator('.hs-mic').click();
  await page.locator('.hs-record button').filter({hasText:'Отмена'}).click();
  await expect(page.locator('.hs-mic')).toBeVisible();
  await page.locator('.hs-mic').click();
  await expect(page.locator('.hs-record small')).toContainText('0:01');
  await page.locator('.hs-stop').click();
  await expect(page.locator('.hs-record audio')).toBeVisible();
  expect(await page.evaluate(()=>window.recordedTrack.readyState)).toBe('ended');
  expect(recording).toBeUndefined();
  await page.locator('.hs-voice-send').click();
  await page.locator('.hs-audio button').click();
  await expect(page.locator('.hs-audio audio')).toBeVisible();
  expect(recording.peer).toBe(peer);
  await expect(page.locator('#acc-message')).toHaveValue('Черновик');
});
