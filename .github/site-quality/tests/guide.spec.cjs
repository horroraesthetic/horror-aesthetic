const { test, expect } = require('@playwright/test');

for (const app of [false, true]) {
  test(`lantern Guide opens the chat and leads to a film on the ${app ? 'app' : 'site'} home`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL).origin;
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === origin) return route.continue();
      if (url.hostname === 'horror-guide.phenomenonevil.workers.dev') {
        return route.fulfill({ json: { reply: 'Выбор фонаря' }, headers: { 'Access-Control-Allow-Origin': origin } });
      }
      return route.abort('blockedbyclient');
    });
    await page.addInitScript(() => localStorage.setItem('ha-lang', 'ru'));
    await page.goto(app ? './app/' : './', { waitUntil: 'domcontentloaded' });
    const invite = page.locator('ha-guide-card button');
    await expect(invite).toBeVisible();
    await expect(invite).toHaveAccessibleName('ИИ-проводник Помогу выбрать хоррор');
    const lamp = invite.locator('.lamp');
    await expect(lamp).toHaveCSS('animation-name', 'swing');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(lamp).toHaveCSS('animation-name', 'none');

    await invite.click();
    const chat = page.locator('dialog#ga-box');
    await expect(chat).toHaveAccessibleName('ИИ-проводник');
    await expect(chat.locator('input')).toBeFocused();
    await chat.getByRole('button', { name: 'Японский хоррор' }).click();
    await expect(chat.getByText('Выбор фонаря', { exact: false })).toBeVisible();
    const pick = chat.locator('a.ga-c').first();
    await expect(pick).toHaveAttribute('href', app ? /^#film\/.+/ : /^reviews\/.+\.html$/);
    await page.keyboard.press('Escape');
    await expect(chat).toBeHidden();
    await invite.click();
    const url = new URL(await pick.getAttribute('href'), page.url());
    await pick.click();
    await expect(page).toHaveURL(url.href);
    await expect(chat).toBeHidden();
    await expect(page.locator(app ? '.ft h1' : 'h1').first()).toBeVisible();
  });
}
