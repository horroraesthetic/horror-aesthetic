const {test, expect} = require('@playwright/test');

test('winter snow scatters at the finger or cursor and follows a stroke without taking input', async ({page, baseURL, isMobile}) => {
  const origin = new URL(baseURL).origin;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.clock.setFixedTime(new Date(2026, 11, 26, 19));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(isMobile ? './app/#home' : './', {waitUntil:'domcontentloaded'});
  const sky = page.locator('body > canvas.ny-snowfall[width]');
  await expect(sky).toHaveCSS('pointer-events','none');

  // Measure only the transparent snow layer, independent of the artwork below.
  const result = await sky.evaluate(async (canvas, touch) => {
    const target = document.querySelector('.ny-logo');
    const scale = canvas.width / canvas.clientWidth;
    const x = Math.round(innerWidth / 2);
    const start = 195, end = Math.min(innerHeight - 140, 585);
    const patch = (y, r) => {
      const pixels = canvas.getContext('2d').getImageData((x-r)*scale, (y-r)*scale, 2*r*scale, 2*r*scale).data;
      let alpha = 0;
      for (let i=3; i<pixels.length; i+=4) alpha += pixels[i];
      return alpha/(255*scale*scale);
    };
    const next = () => new Promise(resolve => requestAnimationFrame(resolve));
    const send = (down, y) => {
      const point = {clientX:x, clientY:y};
      const init = {bubbles:true, cancelable:true};
      const event = touch
        ? new TouchEvent(down ? 'touchstart' : 'touchmove', {...init, touches:[new Touch({...point,target,identifier:1})]})
        : new PointerEvent(down ? 'pointerdown' : 'pointermove', {...init,...point,pointerType:'mouse',isPrimary:true});
      return target.dispatchEvent(event);
    };
    await next();
    const before = patch(start, 90);
    const down = send(true, start);
    const shards = document.querySelectorAll('.jx-p').length;
    for (let i=0; i<4; i++) await next();
    const burst = patch(start, 90);
    const baseline = patch(end, 65);
    let moves = true;
    for (let i=1; i<=9; i++) {
      moves = send(false, start + (end-start)*i/9) && moves;
      await next();
    }
    await next();
    const trail = patch(end, 65);
    if (touch) target.dispatchEvent(new TouchEvent('touchend', {bubbles:true}));
    return {down,moves,shards,before,burst,baseline,trail};
  }, isMobile);
  expect(result).toMatchObject({down:true, moves:true, shards:0});
  expect(result.burst).toBeGreaterThan(result.before + 90);
  expect(result.trail).toBeGreaterThan(result.baseline + 35);

  const motion = page.locator('.ny-motion');
  await motion.click();
  await expect(sky).toHaveCount(0);
  await motion.click();
  await expect(sky).toHaveCount(1);
  await page.locator('.ny-ride').click();
  await expect(page.locator('#stops button')).toHaveCount(14);
});
