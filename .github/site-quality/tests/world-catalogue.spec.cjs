const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
});

test('world catalogue filters source records and preserves the diary and filter links', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./catalogue/');
  await expect(page.locator('.wc-totals')).toHaveText(/\d{2}\s\d{3} фильм(?:ов|а)?/);
  await expect(page.locator('.wc-film')).toHaveCount(30);
  await page.getByRole('button', { name: 'Показать ещё' }).click();
  await expect(page.locator('.wc-film')).toHaveCount(60);
  await page.locator('.wc-toggle').click();
  await page.getByRole('combobox', { name: 'Страна', exact: true }).selectOption('Q30');
  await page.getByRole('combobox', { name: 'Десятилетие', exact: true }).selectOption('2000');
  await page.getByRole('combobox', { name: 'Поджанр', exact: true }).selectOption('Q10663882');
  await page.getByRole('searchbox').fill('Alien Raiders');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await page.locator('.wc-film').click();
  await expect(page.getByRole('heading', { name: 'Чужеродное вторжение' })).toBeVisible();
  await expect(page.locator('.wc-credits')).toContainText('2008 · США · Бен Рок');
  await expect(page.locator('.wc-detail img')).toHaveAttribute('src', /wd3208-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Читать рецензию' })).toHaveAttribute('href', /reviews\/wd3208\.html$/);
  await expect(page.getByRole('link', { name: 'Рецензии зрителей' })).toHaveAttribute('href', /film=wd3208$/);
  await page.getByRole('button', { name: 'Хочу посмотреть', exact:true }).click();
  await expect(page.getByRole('button', { name: 'Хочу посмотреть', exact:true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Хочу посмотреть', exact:true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Все фильмы' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('Alien Raiders');
  await expect(page.getByRole('combobox', { name: 'Страна', exact: true })).toHaveValue('Q30');
  await page.getByRole('combobox', { name: 'Мои отметки' }).selectOption('want');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await expect(page.locator('.wc-personal')).toHaveText('Хочу посмотреть');
  await page.getByRole('button', { name: 'Убрать фильтр «США»' }).click();
  await expect(page.getByRole('combobox', { name: 'Страна', exact: true })).toHaveValue('');
  if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the app can open an imported film, save it and return to the same catalogue', async ({ page }) => {
  await page.goto('./app/');
  await page.locator('.ha-tabs [data-v=films]').click();
  await expect(page).toHaveURL(/#films$/);
  await page.locator('.wc-toggle').click();
  await expect(page.locator('.ha-tabs [aria-current]')).toHaveText('Фильмы');
  await page.getByRole('combobox', { name: 'Страна', exact: true }).selectOption('Q252');
  await page.getByRole('searchbox').fill('Kuntilanak 2006');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await page.locator('.wc-film').click();
  await expect(page).toHaveURL(/#film\/wd6445089$/);
  await expect(page.getByRole('heading', { name: 'Кунтиланак', exact: true })).toBeVisible();
  await expect(page.locator('.fp img')).toHaveAttribute('src', /wd6445089-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Читать полную рецензию' })).toHaveAttribute('href', '#review/wd6445089');
  await page.getByRole('button', { name: 'Хочу', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Хочу', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const facets = page.getByRole('navigation', { name: 'Открыть в каталоге' });
  await facets.getByRole('link', { name: '2006', exact: true }).click();
  await expect(page).toHaveURL(/#catalogue\/year=2006$/);
  await expect(page.getByRole('combobox', { name: 'Год выпуска' })).toHaveValue('2006');
  await page.getByRole('combobox', { name: 'Мои отметки' }).selectOption('want');
  await expect(page.locator('.wc-film')).toHaveCount(1);
  await page.locator('.wc-film').click();
  await expect(page).toHaveURL(/#film\/wd6445089$/);
  await page.getByRole('link', { name: 'В мировой каталог' }).click();
  await expect(page.getByRole('combobox', { name: 'Мои отметки' })).toHaveValue('want');
  await page.goto('./app/#catalogue');
  await expect(page.getByRole('searchbox')).toHaveValue('Kuntilanak 2006');
  await expect(page.getByRole('combobox', { name: 'Страна', exact: true })).toHaveValue('Q252');
  await page.goto('./app/#lists/watchlist');
  await expect(page.locator('.grid a[href="#film/wd6445089"]')).toBeVisible();
});

test('a corrected release year keeps the existing catalogue and review links', async ({ page }) => {
  await page.goto('./catalogue/?film=wd5313244');
  await expect(page.getByRole('heading', { name: 'Дукун', exact: true })).toBeVisible();
  await expect(page.locator('.wc-credits')).toContainText('2018 · Малайзия');
  await expect(page.locator('.wc-detail img')).toHaveAttribute('src', /wd5313244-archive\.webp$/);
  await expect(page.getByRole('link', { name: 'Читать рецензию' }))
    .toHaveAttribute('href', /reviews\/wd5313244\.html$/);
  await page.getByRole('navigation', { name: 'Открыть в каталоге' })
    .getByRole('link', { name: '2018', exact: true }).click();
  await expect(page).toHaveURL(/\?year=2018$/);
  await expect(page.getByRole('combobox', { name: 'Год выпуска' })).toHaveValue('2018');
});

test('a new Letterboxd-linked film is available in both catalogues', async ({ page }) => {
  const search = 'A Terrible Night 1896';
  const letterboxd = 'https://letterboxd.com/film/a-terrible-night/';
  await page.goto('./catalogue/?source=letterboxd&q=' + encodeURIComponent(search));
  await expect(page.getByRole('combobox', { name: 'Кинобаза' })).toHaveValue('letterboxd');
  const result = page.locator('.wc-film');
  await expect(result).toHaveCount(1);
  await result.click();
  await expect(page.getByRole('heading', { name: 'Ужасная ночь', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'На Letterboxd' })).toHaveAttribute('href', letterboxd);
  await page.getByRole('link', { name: 'Все фильмы' }).click();
  await expect(page.getByRole('combobox', { name: 'Кинобаза' })).toHaveValue('letterboxd');

  await page.goto('./app/#catalogue/source=letterboxd&q=' + encodeURIComponent(search));
  await expect(result).toHaveCount(1);
  await result.click();
  await expect(page.getByRole('heading', { name: 'Ужасная ночь', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'На Letterboxd' })).toHaveAttribute('href', letterboxd);
});

test('catalogue AI only ranks films in the current filters and clears stale picks', async ({ page }) => {
  const guide = 'https://horror-guide.phenomenonevil.workers.dev/';
  let prompt;
  await page.route(guide, async route => {
    prompt = route.request().postDataJSON();
    await route.fulfill({json: {codes: ['F2', 'F99', 'F1', 'F1']}});
  });
  await page.goto('./catalogue/?country=Q17&year=2025');
  const panel = page.locator('.wc-ai');
  await panel.getByText('Подбор с ИИ', {exact:true}).click();
  await panel.getByRole('textbox').fill('Посоветуй фильмы на вечер');
  expect(prompt).toBeUndefined();
  await panel.getByRole('button', {name:'Подобрать', exact:true}).click();
  await expect(panel.getByRole('heading', {name:'Выбор ИИ'})).toBeVisible();
  const rows = prompt.ctx.split('\n');
  expect(prompt.mode).toBe('rank');
  expect(rows.length).toBeGreaterThanOrEqual(2);
  expect(rows.every(row => /\(2025\)/.test(row) && /J-Horror|Японский хоррор/.test(row))).toBe(true);
  await expect(panel.locator('.wc-film')).toHaveCount(2);
  await expect(panel.locator('.wc-film').first()).toHaveAttribute('href', /country=Q17&year=2025&film=/);
  await page.getByRole('combobox', {name:'Год выпуска'}).selectOption('2024');
  await expect(panel.locator('.wc-film')).toHaveCount(0);
  await expect(panel.getByRole('status')).toContainText('Фильтры изменились');
});

test('the Android catalogue-only film automatically shows real films if AI is unavailable', async ({ page }) => {
  const guide = 'https://horror-guide.phenomenonevil.workers.dev/';
  let prompt;
  await page.route(guide, async route => {
    prompt = route.request().postDataJSON();
    await route.fulfill({status: 503, json: {error:'unavailable'}});
  });
  await page.goto('./app/#film/wd136783450');
  const panel = page.locator('#app-related-films');
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toHaveAttribute('data-order','catalogue');
  expect(prompt.q).toContain('Pamali: Tumbal (2025)');
  expect(prompt.ctx).not.toMatch(/^F\d+ Pamali: Tumbal \(2025\)/m);
  expect(prompt.ctx).toContain('Indonesia');
  await expect(panel.locator('.ha-shelf-card').first()).toHaveAttribute('href', /^#film\//);
  await expect(panel.getByRole('textbox')).toHaveCount(0);
});

test('the editorial review fills a poster shelf at the bottom', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({width:320,height:800});
  const guide = 'https://horror-guide.phenomenonevil.workers.dev/';
  await page.route(guide, async route => {
    const prompt = route.request().postDataJSON();
    expect(prompt.automatic).toBe(true);
    expect(prompt.q).toContain('(2001)');
    await route.fulfill({json: {codes: ['F1', 'F3']}});
  });
  await page.goto('./reviews/kairo.html');
  const panel = page.locator('#review-related-films');
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toHaveAttribute('data-order','ai');
  await expect(panel.locator('.ha-shelf-card')).toHaveCount(6);
  await expect(panel.locator('.ha-shelf-art img')).toHaveCount(6);
  await expect(panel.locator('.ha-shelf-reason').first()).toBeVisible();
  await expect(page.getByRole('link', {name:'Подобрать с ИИ', exact:true})).toHaveCount(0);
  expect(await panel.evaluate(node => node.previousElementSibling.className)).toBe('rel');
  if (isMobile) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await panel.getByRole('button', {name:'Следующие фильмы'}).click();
    await expect.poll(() => panel.locator('.ha-shelf-track').evaluate(track => track.scrollLeft)).toBeGreaterThan(0);
  }
});

for (const app of [false, true]) {
  test('full records, reviewed films, automatic loading and return position on ' + (app ? 'Android' : 'web'), async ({page}) => {
    await page.goto(app ? './app/#films' : './catalogue/', {waitUntil:'domcontentloaded'});
    const cards = page.locator('.wc-results .wc-film');
    const records = page.locator('[data-coverage=records]');
    const total = async button => Number((await button.locator('strong').innerText()).replace(/\D/g,''));
    await expect(cards).toHaveCount(30);
    expect(await total(records)).toBeGreaterThan(13000);
    expect(await total(records)).toBeGreaterThan(await total(page.locator('[data-coverage=""]')));
    await records.click();
    await expect(records).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.wc-info')).toBeVisible();
    for (const count of [60,90,120,150]) {
      await page.locator('.wc-more').scrollIntoViewIfNeeded();
      await expect(cards).toHaveCount(count);
    }
    const target = cards.nth(135);
    await target.evaluate(card => card.scrollIntoView({block:'center'}));
    const selected = await target.getAttribute('id');
    await target.click();
    await page.locator(app ? '.app-parent' : '.wc-back').click();
    await expect(records).toHaveAttribute('aria-pressed','true');
    await expect(target).toHaveAttribute('id',selected);
    await expect(target).toBeInViewport();
    await page.locator('[data-coverage=editorial]').click();
    await expect(cards).toHaveCount(30);
    await expect(page.locator('.wc-results .wc-reviewed')).toHaveCount(30);
    await page.locator('.wc-archive').click();
    if (app) {
      await expect(page).toHaveURL(/#films\/reviews$/);
      await expect(page.locator('#film-count')).toContainText('Найдено');
      await page.getByRole('link',{name:'Весь мировой каталог'}).click();
      await expect(cards.first()).toBeVisible();
    } else await expect(page).toHaveURL(/\/reviews\/$/);
  });
}

test('recovered dates and undated records stay searchable without a year zero', async ({page}) => {
  await page.goto('./catalogue/?coverage=records&q=An+American+Werewolf+in+Paris+1997');
  await expect(page.locator('#record-x0 .wc-credits')).toContainText('1997');
  await page.getByRole('searchbox').clear();
  await page.locator('.wc-toggle').click();
  const year = page.locator('select[name=year]');
  await expect(year.locator('option[value="0"]')).toHaveCount(0);
  await expect(page.locator('select[name=decade] option[value="0"]')).toHaveCount(0);
  await year.selectOption('unknown');
  const first = page.locator('.wc-film').first();
  await expect(first.locator('.wc-credits')).toContainText('Год уточняется');
  await first.click();
  await expect(page.locator('.wc-detail .wc-credits')).toContainText('Год уточняется');
  await page.locator('.wc-back').click();
  await expect(year).toHaveValue('unknown');
  await page.locator('select[name=decade]').selectOption('1990');
  await expect(year).toHaveValue('');
  await expect(first.locator('.wc-credits')).toContainText(/199\d/);
});

for (const app of [false, true]) {
  test(`new arrivals can be searched and opened from Night Prints in the ${app ? 'app' : 'site'}`, async ({page}) => {
    await page.goto('./night-prints-32/' + (app ? '?from=app' : ''));
    await page.locator('header [data-arrivals]').click();
    await expect(page.locator('[data-coverage=arrivals]')).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('searchbox').fill('2LDK');
    const card = page.locator('.wc-results .wc-film');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Юкихико Цуцуми');
    await card.click();
    await expect(page.getByRole('heading', {name:'2LDK', exact:true})).toBeVisible();
    await (app ? page.getByRole("link", {name: "В мировой каталог"}) : page.locator(".wc-back")).click();
    await expect(page.getByRole('searchbox')).toHaveValue('2LDK');
    await expect(page.locator('[data-coverage=arrivals]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-coverage=editorial]').click();
    await expect(card).toHaveCount(0);
  });
}

for (const app of [false, true]) {
  test('world releases by format and batch in ' + (app ? 'app' : 'site'), async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(app ? './app/#catalogue/batch=2&format=short' : './catalogue/?batch=2&format=short');
    const format = page.locator('select[name=format]');
    const search = page.getByRole('searchbox');
    const result = page.locator('.wc-results .wc-film');
    await expect(format).toHaveValue('short');
    await expect(page.locator('select[name=batch]')).toHaveValue('2');
    await search.fill('Photographing a Ghost');
    await expect(result).toHaveCount(1);
    await expect(result).toContainText('1898');
    await search.clear();
    await format.selectOption('tv');
    await search.fill('Annihilator 1986');
    await expect(result).toHaveCount(1);
    await expect(result).toContainText('Телефильм');
    if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

for (const app of [false, true]) {
  test('Screamfest filters, source credits and diary in ' + (app ? 'app' : 'site'), async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
    const query = 'batch=4&festival=screamfest&format=short';
    await page.goto(app ? './app/#catalogue/' + query : './catalogue/?' + query);
    await expect(page.locator('select[name=festival]')).toHaveValue('screamfest');
    await expect(page.locator('select[name=batch]')).toHaveValue('4');
    const search = page.getByRole('searchbox');
    await search.fill('Black Gulch');
    const card = page.locator('.wc-results .wc-film');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Screamfest');
    await expect(card).toContainText('Michael Strode');
    await card.click();
    await expect(page).toHaveURL(/sf-tt0383218/);
    const credit = page.locator('.wc-facets a[href*="screamfestla.com"]');
    await expect(credit).toHaveAttribute('href', 'https://screamfestla.com/2003/film/black-gulch');
    const save = page.getByRole('button', { name: app ? 'Хочу' : 'Хочу посмотреть', exact: true });
    await save.click();
    await page.reload();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.locator('.wc-facets').getByRole('link', {name:'Screamfest', exact:true}).click();
    await expect(page.locator('select[name=festival]')).toHaveValue('screamfest');
    await expect(page.locator('select[name=batch]')).toHaveValue('');
  });
}

for (const app of [false, true]) {
  test('one diary identity across international festivals in ' + (app ? 'app' : 'site'), async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({width: 320, height: 800});
    const route = app ? './app/#catalogue/' : './catalogue/?';
    await page.goto(route + 'batch=5&festival=lovecraft&format=short');
    const festival = page.locator('select[name=festival]');
    await expect(festival).toHaveValue('lovecraft');
    await page.getByRole('searchbox').fill('Dead Enders 2023');
    const card = page.locator('.wc-results .wc-film');
    await expect(card).toHaveCount(1);
    for (const id of ['bifan', 'filmquest', 'all']) {
      await festival.selectOption(id);
      await expect(card).toHaveCount(1);
      await expect(card).toContainText('Dead Enders');
      await expect(card).toContainText('FilmQuest');
    }
    await card.click();
    await expect(page).toHaveURL(/fest-tt26222456/);
    const facets = page.locator('.wc-facets');
    await expect(facets.locator('a[href*="hplfilmfestival.com"]')).toHaveAttribute('href', /\/films\/dead-enders$/);
    await expect(facets.locator('a[href*="filmquestfest.com"]')).toHaveAttribute('href', /short-films-c-d-2023\/$/);
    await expect(facets.locator('a[href*="bifan.kr"]')).toHaveAttribute('href', /sc_year=2023&pk_seq=6533$/);
    const save = page.getByRole('button', {name: app ? 'Хочу' : 'Хочу посмотреть', exact: true});
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await facets.getByRole('link', {name: 'BIFAN', exact: true}).click();
    await expect(festival).toHaveValue('bifan');
    await page.locator('select[name=diary]').selectOption('want');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Dead Enders');
  });
}

for (const app of [false, true]) {
  test('feature films across batches and sources in ' + (app ? 'app' : 'site'), async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({width: 320, height: 800});
    const route = app ? './app/#catalogue/' : './catalogue/?';
    await page.goto(route + 'batch=6&format=feature');
    const format = page.locator('select[name=format]');
    const search = page.getByRole('searchbox');
    const result = page.locator('.wc-results .wc-film');
    await expect(format).toHaveValue('feature');
    await expect(page.locator('select[name=batch]')).toHaveValue('6');
    await search.fill('Beezel 2024');
    await expect(result).toHaveCount(1);
    await expect(result).toContainText('Aaron Fradkin');
    await expect(result).toContainText('Полный метр');
    await format.selectOption('short');
    await expect(result).toHaveCount(0);
    await format.selectOption('feature');
    await result.click();
    await expect(page).toHaveURL(/omdb-294487/);
    await expect(page.locator('a[href$="/movie/294487"]')).toBeVisible();
    if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.locator('.wc-facets').getByRole('link', {name: 'Полный метр', exact: true}).click();
    await expect(format).toHaveValue('feature');
    await expect(page.locator('select[name=batch]')).toHaveValue('');
    await search.fill('The Phantom Honeymoon 1919');
    await expect(result).toHaveCount(1);
    await result.click();
    await expect(page.locator('a[href$="/wiki/Q110465362"]')).toBeVisible();
  });
}

for (const app of [false, true]) {
  test('horror archive links share a film across sources in ' + (app ? 'app' : 'site'), async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({width: 320, height: 800});
    const route = app ? './app/#catalogue/' : './catalogue/?';
    await page.goto(route + 'batch=7&source=moviefone');
    const source = page.locator('select[name=source]');
    const card = page.locator('.wc-results .wc-film');
    await expect(source).toHaveValue('moviefone');
    await expect(page.locator('select[name=batch]')).toHaveValue('7');
    await page.getByRole('searchbox').fill('825 Forest Road');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Stephen Cognetti');
    await source.selectOption('pan');
    await expect(card).toHaveCount(1);
    await source.selectOption('uncorked');
    await expect(card).toHaveCount(0);
    await source.selectOption('moviefone');
    await card.click();
    await expect(page).toHaveURL(/ref-tt15173952/);
    const facets = page.locator('.wc-facets');
    await expect(facets.locator('a[href^="https://www.moviefone.com/movie/825-forest-road/"]')).toBeVisible();
    await expect(facets.locator('a[href^="https://pophorror.com/"]')).toHaveAttribute('href', /825-forest-road-2025-review/);
    const save = page.getByRole('button', {name:app ? 'Хочу' : 'Хочу посмотреть', exact:true});
    await save.click();
    await page.reload();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

for (const app of [false, true]) {
  test('world cinema arrivals filter by format and Russian title in ' + (app ? 'app' : 'site'), async ({page, isMobile}) => {
    if (isMobile) await page.setViewportSize({width:320, height:800});
    await page.goto((app ? './app/#catalogue/' : './catalogue/?') + 'batch=8');
    const count = page.locator('.wc-results-count');
    await expect(page.locator('select[name=batch]')).toHaveValue('8');
    await expect(count).toHaveText('Найдено фильмов: 100');
    const format = page.locator('select[name=format]');
    for (const [type, total] of [['feature', 51], ['tv', 12], ['short', 37]]) {
      await format.selectOption(type);
      await expect(count).toHaveText('Найдено фильмов: ' + total);
    }
    await page.getByRole('searchbox').fill('Костница');
    const result = page.locator('.wc-results .wc-film');
    await expect(result).toHaveCount(1);
    await expect(result).toContainText('The Ossuary');
    await result.click();
    await expect(page).toHaveURL(/wd112869500/);
    await expect(page.locator('a[href$="/wiki/Q112869500"]')).toBeVisible();
    if (isMobile) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
