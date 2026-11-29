// Exercise the actual router and shared PIN lock on the Firebase stand-in.
const assert = require('node:assert/strict');
const L = require('./lib');
const key = ['kitchens', L.PIN, 'config', 'main'].join('/');
const config = { ...L.seed()[key], kitSecs: [{ id: 'grill', name: 'Grill' }], nightCloseTime: '13:59' };
function pick() {
  localStorage.setItem(
    'lk.sec.ann',
    JSON.stringify({
      d: new Date(Date.now() + 36000000).toISOString().slice(0, 10),
      sec: 'grill',
      name: 'Grill',
      self: true,
      at: Date.now()
    })
  );
}
(async () => {
  const browser = await L.start();
  try {
    for (const width of [390, 768, 1280, 1920]) {
      const page = await L.open(browser, '#/', {
        width,
        who: 'ann',
        deviceMode: 'shared',
        profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
        init: pick,
        extra: { [key]: config }
      });
      const action = (k) => page.locator('[data-night-action="' + k + '"]').first();
      await L.waitFor(page, () => !!document.querySelector('#night-guide [data-night-step]'));
      assert.equal(await page.locator('[data-night-step]').count(), 5);
      assert.equal(await L.overflow(page), false);
      await page.locator('[data-night-step="3"]').click();
      await page.evaluate(() => {
        location.hash = '#/recipes';
      });
      await L.waitFor(page, () => location.hash === '#/night-close');
      await action('books').click();
      await page.locator('[data-night-action="book"][data-book="orders"]').click();
      await L.waitFor(page, () => location.hash === '#/orders' && !!document.querySelector('.nc-return'));
      await action('return').click();
      await L.waitFor(page, () => document.querySelector('[aria-current="step"]')?.dataset.nightStep === '3');
      await action('lock').click();
      assert.equal(await page.locator('#night-guide,.nc-return').count(), 0);
      assert.equal(await page.evaluate(() => LK_PREP.privateAccess()), false);
      await page.context().close();
    }
    const admin = await L.open(browser, '#/admin', {
      admin: true,
      who: '',
      adminPage: 'kitchen-home',
      extra: { [key]: config }
    });
    await admin.click('[data-p="k-row"][data-r="night"]');
    const time = admin.locator('[data-a="night-time"]');
    await time.fill('21:35');
    await time.press('Tab');
    await admin.click('[data-p="a-save"]:visible');
    await L.waitFor(admin, (path) => __fake.dump()[path].nightCloseTime === '21:35', key);
    await admin.context().close();
    const phone = await L.open(browser, '#/prep', {
      who: 'ann',
      deviceMode: 'personal',
      init: pick,
      extra: { [key]: config }
    });
    await L.waitFor(phone, () => !!document.querySelector('[data-night-action="later"]'));
    await phone.locator('[data-night-action="later"]').click();
    assert.equal(await phone.evaluate(() => location.hash), '#/prep');
    assert.equal(await phone.locator('[data-night-action="later"]').count(), 0);
    assert.equal(await phone.locator('#night-cue').count(), 0);
    await phone.click('.wtop-who');
    await phone.getByRole('button', { name: 'Night close' }).click();
    await L.waitFor(phone, () => !!document.querySelector('#night-guide [data-night-step]'));
    assert.equal(await phone.locator('.wm-wrap').count(), 0);
    await phone.click('.wtop-who');
    assert.equal(await phone.locator('.wm [data-night-action="start"]').count(), 0);
    await phone.keyboard.press('Escape');
    await phone.locator('[data-night-action="exit"]').click();
    await phone.waitForURL(/#\/prep$/);
    console.log('PASS shared close, book routing, private lock, four widths and quiet personal invitation');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
