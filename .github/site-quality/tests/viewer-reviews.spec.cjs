const {test, expect} = require('@playwright/test');

const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const owner = '00000000-0000-0000-0000-000000000001';

async function mockRequests(page, baseURL, signedIn) {
  await page.addInitScript(({signedIn,owner}) => {
    localStorage.setItem('ha-lang','ru');
    if (signedIn) localStorage.setItem('ha-account-auth-v1', JSON.stringify({
      access_token:'fixture-access', refresh_token:'fixture-refresh',
      expires_at:Math.floor(Date.now()/1000)+3600, token_type:'bearer',
      user:{id:owner,email:'viewer@example.test',aud:'authenticated'},
    }));
  }, {signedIn,owner});
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL).origin ?
    route.continue() : route.abort('blockedbyclient'));
  await page.route(project + '/rest/v1/account_sync**', route => route.fulfill({json:null}));
}

test('viewer reviews share a canonical film ID on the site and in the Android app', async ({page, baseURL}) => {
  await mockRequests(page, baseURL, true);
  let review;
  await page.route(project + '/rest/v1/rpc/read_viewer_film_reviews', route => {
    expect(route.request().postDataJSON().film_key).toBe('onecut');
    return route.fulfill({json:{items:review ? [review] : [],own_review:review || null}});
  });
  await page.route(project + '/rest/v1/rpc/save_viewer_film_review', route => {
    const input = route.request().postDataJSON();
    expect(input.film_key).toBe('onecut');
    expect(route.request().headers().authorization).toBe('Bearer fixture-access');
    review = {id:1,body:input.review_body,stars:input.review_stars,spoiler:input.has_spoiler,
      display_name:'Ночной зритель', handle:'night_viewer', mine:true, published_at:'2026-12-03T09:00:00Z'};
    return route.fulfill({status:204});
  });
  await page.route(project + '/rest/v1/rpc/remove_viewer_film_review', route => {
    expect(route.request().postDataJSON().film_key).toBe('onecut');
    review = null;
    return route.fulfill({status:204});
  });
  await page.goto('./reviews/one-cut-of-the-dead.html', {waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Написать рецензию',exact:true}).click();
  await page.getByLabel('Твоя рецензия').fill('<b>Как меняется смысл первого кадра</b>');
  await page.getByRole('combobox',{name:'Оценка',exact:true}).selectOption('9');
  await page.getByLabel('Есть спойлеры').check();
  await page.getByRole('button',{name:'Опубликовать',exact:true}).click();
  await expect(page.getByText('Рецензия опубликована.',{exact:true})).toBeVisible();
  const body = page.getByText('<b>Как меняется смысл первого кадра</b>',{exact:true});
  await expect(body).toBeHidden();
  await page.getByText('Показать рецензию со спойлерами',{exact:true}).click();
  await expect(body).toBeVisible();
  await expect(page.locator('.vr-body b')).toHaveCount(0);
  await page.goto('./app/#film/one-cut-of-the-dead',{waitUntil:'domcontentloaded'});
  const panel = page.locator('#film-viewer-reviews');
  await panel.getByRole('button',{name:'Редактировать свою рецензию',exact:true}).click();
  await expect(panel.getByRole('combobox',{name:'Оценка',exact:true})).toHaveValue('9');
  await panel.getByLabel('Твоя рецензия').fill('Изобретательный монтаж.');
  await panel.getByLabel('Есть спойлеры').uncheck();
  await panel.getByRole('button',{name:'Сохранить',exact:true}).click();
  await expect(panel.getByText('Изобретательный монтаж.',{exact:true})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  await page.goto('./film-reviews/?film=onecut&write=1',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Удалить рецензию',exact:true}).click();
  await page.getByRole('button',{name:'Подтвердить удаление',exact:true}).click();
  await expect(page.getByText('Рецензия удалена.',{exact:true})).toBeVisible();
});

test('guests can find and read reviews for a film in the catalogue', async ({page, baseURL}) => {
  await mockRequests(page, baseURL, false);
  await page.route(project + '/rest/v1/rpc/read_viewer_film_reviews', route => {
    expect(route.request().postDataJSON().film_key).toBe('visitorq');
    return route.fulfill({json:{items:[{id:1,body:'Запоминающийся фильм.',spoiler:false}],own_review:null}});
  });
  await page.goto('./?film=visitorq#catalog',{waitUntil:'domcontentloaded'});
  await page.locator('[data-card="visitorq"]').getByRole('link',{name:'Рецензии зрителей',exact:true}).click();
  await expect(page.getByText('Запоминающийся фильм.',{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Войти, чтобы написать рецензию',exact:true})).toHaveAttribute('href',/\/account\/\?return_film=visitorq$/);
  await expect(page.getByRole('button',{name:'Опубликовать',exact:true})).toHaveCount(0);
});
