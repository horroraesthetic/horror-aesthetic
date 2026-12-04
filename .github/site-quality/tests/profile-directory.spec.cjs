const {test, expect} = require('@playwright/test');

const project = 'https://mbuaeyogicywfvecwrxn.supabase.co';
const person = {
  handle:'night_viewer', display_name:'Алёна Ночь', bio:'Японский хоррор и старые кассеты.',
  allow_messages:true, profile_theme:'kairo', avatar:null, is_creator:false,
};

test.beforeEach(async ({page, baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort('blockedbyclient'));
  await page.route(project + '/rest/v1/rpc/search_public_profiles', route => {
    const {query_text:query} = route.request().postDataJSON();
    const search = query.toLowerCase();
    const matches = !search || person.display_name.toLowerCase().includes(search) || ('@' + person.handle).includes(search);
    return route.fulfill({json:matches ? [person] : []});
  });
  await page.route(project + '/rest/v1/rpc/read_public_profile', route => route.fulfill({json:{
    ...person, favorites:['ringu'], reviews:[], lists:[],
  }}));
});

test('the People section finds a display name and links to the profile and inbox', async ({page}) => {
  await page.goto('./', {waitUntil:'domcontentloaded'});
  await page.getByRole('button', {name:'Разделы', exact:true}).click();
  await page.getByRole('dialog', {name:'Разделы сайта'}).getByRole('link', {name:'Люди', exact:true}).click();
  await expect(page).toHaveURL(/\/profiles\/$/);
  await expect(page.getByRole('heading', {name:'Новые в каталоге'})).toBeVisible();
  const search = page.getByRole('searchbox', {name:'Имя или @ник'});
  await search.fill('Алёна');
  const link = page.getByRole('link', {name:/Алёна Ночь @night_viewer/});
  await expect(page.getByRole('heading', {name:'Результаты поиска'})).toBeVisible();
  await expect(link).toHaveAttribute('href', /\/account\/\?u=night_viewer$/);
  await expect(page.getByRole('link', {name:'Написать · Алёна Ночь'})).toHaveAttribute('href', /\/account\/\?messages=1&to=night_viewer$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  await search.fill('неттакогопрофиля');
  await expect(page.getByText('По этому запросу профили не найдены.')).toBeVisible();
  await expect(link).toHaveCount(0);
});

test('site finder and Quick Jump find a profile by @handle', async ({page}) => {
  await page.goto('./find/', {waitUntil:'domcontentloaded'});
  await page.locator('#hf-host input[type=search]').fill('@night');
  await expect(page.getByRole('button', {name:'Профили', exact:true})).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', {name:/Алёна Ночь @night_viewer/})).toBeVisible();
  await page.getByRole('button', {name:'Фильмы', exact:true}).click();
  await expect(page.locator('#hf-host input[type=search]')).toBeVisible();

  await page.goto('./', {waitUntil:'domcontentloaded'});
  await page.locator('#bigs').click();
  const quickSearch = page.locator('#ha-command-search');
  await quickSearch.fill('@night');
  await expect(page.locator('.ha-command-result').filter({hasText:'Алёна Ночь'})).toBeVisible();
  await quickSearch.press('Enter');
  await expect(page).toHaveURL(/\/account\/\?u=night_viewer$/);
  await expect(page.getByRole('heading', {name:'Алёна Ночь'})).toBeVisible();
});
